const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
require('dotenv').config();

let io;
const agentSockets = new Map(); // userId -> socketId (Desktop Agents)

const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: "*", // TODO: Restrict in production
            methods: ["GET", "POST"]
        }
    });

    // MIDDLEWARE: Authenticate Socket Connections
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error("Authentication error: No token provided"));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id; // Correctly attach user ID from token
            next();
        } catch (err) {
            next(new Error("Authentication error: Invalid token"));
        }
    });

    io.on('connection', (socket) => {
        console.log(`User Connected: ${socket.userId} (Socket: ${socket.id})`);

        // 1. Web Portal joins their own room (Auto-join based on Token)
        socket.join(socket.userId);
        console.log(`Socket ${socket.id} joined room: ${socket.userId}`);

        // 2. Desktop Agent registers (Explicit check)
        socket.on('register_agent', () => {
            const userId = socket.userId;
            agentSockets.set(userId, socket.id);
            socket.join(`agent_${userId}`);
            console.log(`Desktop Agent Registered for User: ${userId}`);
        });

        // ==========================================
        //  WEB -> DESKTOP (Commands & Permissions)
        // ==========================================

        socket.on('terminal:input', (command) => {
            const userId = socket.userId;
            // Relay to Agent Room
            io.to(`agent_${userId}`).emit('agent:execute_command', {
                command,
                runId: Date.now().toString(),
                userId
            });
        });

        socket.on('permission:grant', ({ runId, userId }) => {
            io.to(`agent_${userId}`).emit('agent:permission_grant', { runId, approved: true });
        });

        socket.on('permission:deny', ({ runId, userId }) => {
            io.to(`agent_${userId}`).emit('agent:permission_grant', { runId, approved: false });
        });

        // ==========================================
        //  DESKTOP -> WEB (Output & Requests)
        // ==========================================

        socket.on('command:result', (data) => {
            const { userId, runId, output, error } = data;
            // io.to(userId).emit('agent:command_result', { runId, output, error });
            // Also emit as terminal data so it shows in the log
            if (output) io.to(userId).emit('terminal:data', output);
            if (error) io.to(userId).emit('terminal:data', `\nError: ${error}`);

            // UNBLOCK AGENT: Emit internal event so terminalTools.js can resolve its promise
            if (runId) {
                process.emit(`cmd_result_${runId}`, { output, error });
            }
        });

        // NEW: Stream live data
        socket.on('agent:terminal_data', ({ userId, data }) => {
            io.to(userId).emit('terminal:data', data);
        });

        // NEW: Permission Ask
        socket.on('agent:permission_ask', ({ userId, command, runId }) => {
            console.log(`[DEBUG] Received agent:permission_ask`, { userId, command, runId });

            // Check if user is in the room
            const roomSize = io.sockets.adapter.rooms.get(userId)?.size || 0;
            console.log(`[DEBUG] Emitting to room ${userId} (Size: ${roomSize})`);

            if (roomSize === 0) {
                console.warn(`[WARN] User ${userId} is NOT connected to their room! Permission request will fail.`);
            }

            io.to(userId).emit('permission:ask', { command, runId, userId });
        });

        socket.on('disconnect', () => {
            console.log(`User/Agent Disconnected: ${socket.id}`);
            // Cleanup map
            for (const [uid, sid] of agentSockets.entries()) {
                if (sid === socket.id) {
                    agentSockets.delete(uid);
                    break;
                }
            }
        });
    });

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

// Helper checks if agent is online
const isAgentOnline = (userId) => {
    return agentSockets.has(userId);
};

module.exports = {
    initSocket,
    getIO,
    isAgentOnline
};

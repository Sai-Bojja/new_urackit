const supabase = require('../config/supabaseclient');

// --- Tool Definitions ---
const TERMINAL_TOOLS_DEF = [
    {
        type: "function",
        function: {
            name: "run_remote_diagnostic",
            description: "Run a safe, diagnostic command on the user's local machine (requires user approval).",
            parameters: {
                type: "object",
                properties: {
                    command: {
                        type: "string",
                        enum: [
                            "ping 8.8.8.8", "ipconfig", "whoami", "systeminfo", "hostname", "Get-ComputerInfo",
                            "nslookup google.com", "tracert google.com", "curl http://google.com", "netstat", "tasklist"
                        ],
                        description: "The command to run. NOTE: You can run variations of these commands (e.g., different IPs) but the base command must be allowed."
                    }
                },
                required: ["command"]
            }
        }
    }
];

// --- Tool Implementations ---

async function runRemoteDiagnostic(args, context) {
    const { io, userId } = context;
    // Context must provide `io` instance and `userId` target

    if (!io) throw new Error("Socket.IO instance missing in context");

    const runId = `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    console.log(`[AI] Requesting remote command: ${args.command} on User: ${userId}`);

    // Send Request to Desktop Agent
    io.to(`agent_${userId}`).emit('agent:execute_command', {
        command: args.command,
        runId: runId,
        userId: userId
    });

    // Wait for Result (30s)
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error(`Timeout: Desktop Agent did not respond in 30s.`));
        }, 30000);

        const resultHandler = (data) => {
            clearTimeout(timeout);
            if (data.error) {
                resolve(`Command Failed: ${data.error}`);
            } else {
                resolve(`Command Output:\n\`\`\`\n${data.output}\n\`\`\``);
            }
        };

        // We listen on the global process for the result event from socketService/server
        // Ensure socketService emits this!
        process.once(`cmd_result_${runId}`, resultHandler);
    });
}

const TERMINAL_TOOLS_IMPL = {
    run_remote_diagnostic: runRemoteDiagnostic
};

module.exports = {
    TERMINAL_TOOLS_DEF,
    TERMINAL_TOOLS_IMPL
};

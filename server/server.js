require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const supabase = require('./config/supabaseclient');
const { initSocket } = require('./services/socketService'); // Fixed Path
const { securityHeaders, globalLimiter, authLimiter, uploadLimiter } = require('./middleware/securityMiddleware');

// Route Imports
const authroutes = require('./routes/authroutes');
const deviceroutes = require('./routes/deviceroutes');
const ticketroutes = require('./routes/ticketroutes');
const uploadroutes = require('./routes/uploadRoutes');
const twilioService = require('./services/twilioService');

// Initialize App
const app = express();
const server = http.createServer(app);

// Middleware
app.use(securityHeaders);
app.use(cors()); // TODO: Restrict in Prod
app.use(express.json({ limit: '10mb' }));

// Rate Limits
app.use('/api/', globalLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/upload', uploadLimiter);

// API Routes
app.use('/api/auth', authroutes);
app.use('/api/devices', deviceroutes);
app.use('/api/tickets', ticketroutes);
app.use('/api/upload', uploadroutes);

// Twilio Webhook (Must be POST)
app.post('/api/voice/incoming', express.urlencoded({ extended: true }), twilioService.handleIncomingCall);

// Initialize Socket.IO
const io = initSocket(server);
app.set('io', io);

// Health Check Endpoint
app.get('/api/health', async (req, res) => {
    try {
        const { error } = await supabase.from('devices').select('device_id').limit(1);
        if (error) throw error;
        res.json({ status: 'online', database: 'connected', timestamp: new Date() });
    } catch (err) {
        console.error("Health Check Failed:", err);
        res.status(503).json({ status: 'degraded', database: 'disconnected', error: err.message });
    }
});

// Production Static Files Serving (The Fix)
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../client/dist')));
    app.get('*', (req, res) => {
        if (!req.path.startsWith('/api')) {
            res.sendFile(path.join(__dirname, '../client/dist', 'index.html'));
        }
    });
} else {
    // Basic root route for Dev
    app.get('/', (req, res) => {
        res.send('URACKIT Server API Running (Dev Mode). Frontend is at port 5173');
    });
}

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
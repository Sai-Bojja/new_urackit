const supabase = require('./config/supabaseclient'); // Import Supabase Client

// ... imports

// Initialize App
const app = express();
// ... middleware

// ... routes

// Corrected Health Check Endpoint
app.get('/api/health', async (req, res) => {
    try {
        // Check DB connection
        const { error } = await supabase.from('devices').select('device_id').limit(1);
        if (error) throw error;

        res.json({
            status: 'online',
            database: 'connected',
            timestamp: new Date()
        });
    } catch (err) {
        console.error("Health Check Failed:", err);
        res.status(503).json({
            status: 'degraded',
            database: 'disconnected',
            error: err.message
        });
    }
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err.stack);
    res.status(500).json({
        error: 'Internal Server Error',
        message: err.message
    });
});

const deviceroutes = require('./routes/deviceroutes');
const ticketroutes = require('./routes/ticketroutes');

// Initialize App
const app = express();
const server = http.createServer(app);

const { securityHeaders, globalLimiter, authLimiter, uploadLimiter } = require('./middleware/securityMiddleware');

// Middleware
app.use(securityHeaders); // Secure Headers (Helmet)
app.use(cors()); // Allow frontend to connect (TODO: Restrict origin in PROD)
app.use(express.json({ limit: '10mb' })); // Parse JSON, limit body size

// Apply Rate Limits
app.use('/api/', globalLimiter); // General API limit
app.use('/api/auth', authLimiter); // Strict Auth limit
app.use('/api/upload', uploadLimiter); // Upload limit

// Routes
// any request to /api/auth/.. goes to authroutes
app.use('/api/auth', authroutes);

// any request to /api/devices/.. goes to deviceroutes
app.use('/api/devices', deviceroutes);

// any request to /api/tickets/.. goes to ticketroutes
// any request to /api/tickets/.. goes to ticketroutes
// Ticket Routes
app.use('/api/tickets', ticketroutes);
const uploadroutes = require('./routes/uploadRoutes');
app.use('/api/upload', uploadroutes);

// --- Voice Agent Routes ---
const twilioService = require('./services/twilioService');
// Twilio Webhook (Must be POST)
// Use express.urlencoded for Twilio Form Data if needed, but 'speech' usually comes in body.
// Twilio sends `application/x-www-form-urlencoded` by default.
// Express usually parses this with `express.urlencoded()`.
// Let's add that globally or specifically.
app.post('/api/voice/incoming', express.urlencoded({ extended: true }), twilioService.handleIncomingCall);


// Basic Health Check Route
app.get('/', (req, res) => {
    res.send('IT Support Portal API is running...');
});

// Initialize Socket.IO via Service
const io = initSocket(server);
app.set('io', io); // Make available to controllers

// Health Check Endpoint
app.get('/api/health', async (req, res) => {
    try {
        // Check DB connection
        const { error } = await supabase.from('devices').select('device_id').limit(1);
        if (error) throw error;

        res.json({
            status: 'online',
            database: 'connected',
            timestamp: new Date()
        });
    } catch (err) {
        console.error("Health Check Failed:", err);
        res.status(503).json({
            status: 'degraded',
            database: 'disconnected',
            error: err.message
        });
    }
});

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
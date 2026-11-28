require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { connectDB } = require('./config/database');
const { corsOptions } = require('./config/cors');
const { initSocket } = require('./services/socketService');
const { apiLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with production CORS configuration
const io = new Server(server, {
  cors: corsOptions
});
initSocket(io);

// Security & Parsing Middlewares
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Global API rate limiter
app.use('/api', apiLimiter);

// API Routes
app.use('/api', routes);

// Health check for Render & uptime monitoring
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    brand: 'The California Burger',
    environment: process.env.NODE_ENV || 'production',
    timestamp: new Date().toISOString()
  });
});

// Base route
app.get('/', (req, res) => {
  res.json({
    brand: 'The California Burger',
    tagline: 'Authentic California Burgers & Shakes - Kingdom of Saudi Arabia',
    version: '1.0.0',
    documentation: '/api/health'
  });
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connect to database and start server
async function startServer() {
  await connectDB();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[The California Burger] Backend listening on 0.0.0.0:${PORT}`);
    console.log(`[The California Burger] Real-time Socket.IO initialized`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = { app, server };

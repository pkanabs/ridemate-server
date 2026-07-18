require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET','POST'] }
});

// Middleware
app.use(helmet());
app.use(cors({ origin: '*', methods: ['GET','POST','PUT','PATCH','DELETE'], allowedHeaders: ['Content-Type','Authorization'] }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Pass io to routes
app.use((req, _res, next) => { req.io = io; next(); });

// Routes
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/users',    require('./routes/users'));
app.use('/api/rides',    require('./routes/rides'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/tracking', require('./routes/tracking'));
app.use('/api/ratings',  require('./routes/ratings'));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'RideMate API',
    version: '1.0.0',
    env: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    services: {
      pesapal: process.env.PESAPAL_KEY     ? '✅' : '❌',
      paypal:  process.env.PAYPAL_CLIENT_ID ? '✅' : '❌',
      email:   process.env.EMAIL_USER       ? '✅' : '❌',
      database:process.env.DATABASE_URL     ? '✅' : '❌',
    }
  });
});

// 404
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

// Error handler
app.use((err, _req, res, _next) => {
  console.error('❌', err.message);
  res.status(500).json({ error: 'Internal server error', detail: process.env.NODE_ENV !== 'production' ? err.message : undefined });
});

// Socket.io — Real-time
require('./services/socket')(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('');
  console.log('══════════════════════════════════════════');
  console.log('  🚗 RideMate API · Port ' + PORT);
  console.log('══════════════════════════════════════════');
  console.log('  Pesapal:  ' + (process.env.PESAPAL_KEY     ? '✅ Connected' : '❌ Missing'));
  console.log('  PayPal:   ' + (process.env.PAYPAL_CLIENT_ID ? '✅ Connected' : '❌ Missing'));
  console.log('  Email:    ' + (process.env.EMAIL_USER       ? '✅ Configured' : '❌ Missing'));
  console.log('  Database: ' + (process.env.DATABASE_URL     ? '✅ Configured' : '❌ Missing'));
  console.log('  Mode:     ' + (process.env.NODE_ENV || 'development'));
  console.log('══════════════════════════════════════════');
  console.log('');
});

module.exports = { app, server, io };

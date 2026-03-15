require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const path = require('path');
const fs = require('fs');

const routes = require('./routes/index');
const { generateChatbotResponse } = require('./services/aiService');
const { generateBusinessInsights } = require('./services/aiService');
const pool = require('./config/db');

// Ensure logs dir exists
if (!fs.existsSync('logs')) fs.mkdirSync('logs');

const app = express();
const server = http.createServer(app);

// ─── Socket.io Setup ───────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Terlalu banyak request. Coba lagi nanti.' }
});
const chatbotLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'Terlalu banyak pesan. Tunggu sebentar.' }
});
app.use('/api/', limiter);
app.use('/api/v1/chatbot', chatbotLimiter);

// ─── Widget Static Files (serve JS widget publicly) ───────────────────────────
const widgetPath = path.join(__dirname, '../../widget');
app.get('/widget/smartumkm-widget.js', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(widgetPath, 'smartumkm-widget.js'));
});
app.get('/widget/demo', (req, res) => {
  res.sendFile(path.join(widgetPath, 'demo.html'));
});

// ─── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/v1', routes);

// Chatbot public endpoint (rate-limited separately)
app.post('/api/v1/chatbot/message', chatbotLimiter, async (req, res) => {
  try {
    const { user_id, conversation_id, message } = req.body;
    if (!user_id || !conversation_id || !message) {
      return res.status(400).json({ success: false, message: 'Data tidak lengkap.' });
    }

    const response = await generateChatbotResponse(user_id, conversation_id, message);

    // Emit to admin via socket
    io.to(`user_${user_id}`).emit('new_customer_message', {
      conversation_id,
      message,
      response
    });

    res.json({ success: true, data: { message: response } });
  } catch (err) {
    console.error('Chatbot endpoint error:', err);
    res.status(500).json({ success: false, message: 'Chatbot error.' });
  }
});

// Health check
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

// ─── Socket.io Events ─────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // Admin joins their room
  socket.on('join_admin', ({ user_id }) => {
    socket.join(`user_${user_id}`);
    console.log(`👤 Admin joined room: user_${user_id}`);
  });

  // Admin joins a conversation room
  socket.on('join_conversation', ({ conversation_id }) => {
    socket.join(`conv_${conversation_id}`);
  });

  // Admin sends message via socket
  socket.on('admin_message', async ({ conversation_id, user_id, message }) => {
    try {
      const result = await pool.query(
        'INSERT INTO messages (conversation_id, sender_type, message) VALUES ($1,$2,$3) RETURNING *',
        [conversation_id, 'admin', message]
      );
      await pool.query('UPDATE conversations SET updated_at=NOW(), status=$1 WHERE id=$2', ['human', conversation_id]);
      io.to(`conv_${conversation_id}`).emit('new_message', result.rows[0]);
      io.to(`user_${user_id}`).emit('conversation_updated', { conversation_id });
    } catch (err) {
      console.error('Socket admin message error:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// ─── Cron Jobs ────────────────────────────────────────────────────────────────
// Generate AI insights every 24 hours at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('🤖 Running daily AI insights generation...');
  try {
    const usersRes = await pool.query('SELECT id FROM users');
    for (const user of usersRes.rows) {
      await generateBusinessInsights(user.id);
    }
    console.log(`✅ AI insights generated for ${usersRes.rows.length} users`);
  } catch (err) {
    console.error('Cron insights error:', err);
  }
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║   🚀 SmartUMKM Backend Running        ║
  ║   Port: ${PORT}                           ║
  ║   Mode: ${process.env.NODE_ENV || 'development'}                  ║
  ╚════════════════════════════════════════╝
  `);
});

module.exports = { app, io };

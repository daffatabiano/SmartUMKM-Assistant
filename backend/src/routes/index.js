const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');

// Controllers
const authCtrl = require('../controllers/authController');
const dashCtrl = require('../controllers/dashboardController');
const productCtrl = require('../controllers/productController');
const chatCtrl = require('../controllers/chatController');
const insightCtrl = require('../controllers/insightController');
const salesCtrl = require('../controllers/salesController');
const settingsCtrl = require('../controllers/settingsController');

// ===== AUTH ROUTES =====
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', auth, authCtrl.getMe);
router.put('/auth/profile', auth, authCtrl.updateProfile);

// ===== WIDGET CONFIG ENDPOINT =====
// Returns safe public config for the chatbot widget
router.get('/widget/config/:userId', async (req, res) => {
  const pool = require('../config/db');
  try {
    const result = await pool.query(
      'SELECT id, business_name, business_description FROM users WHERE id=$1',
      [req.params.userId]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Toko tidak ditemukan.' });
    const u = result.rows[0];
    res.json({
      success: true,
      data: {
        userId:      u.id,
        storeName:   u.business_name,
        description: u.business_description,
        apiUrl:      process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// ===== DASHBOARD ROUTES =====
router.get('/dashboard/summary', auth, dashCtrl.getSummary);
router.get('/dashboard/sales-chart', auth, dashCtrl.getSalesChart);
router.get('/dashboard/recent-chats', auth, dashCtrl.getRecentChats);

// ===== PRODUCT ROUTES =====
router.get('/products', auth, productCtrl.getProducts);
router.get('/products/:id', auth, productCtrl.getProduct);
router.post('/products', auth, productCtrl.createProduct);
router.put('/products/:id', auth, productCtrl.updateProduct);
router.delete('/products/:id', auth, productCtrl.deleteProduct);

// ===== CHAT ROUTES =====
router.get('/chat/conversations', auth, chatCtrl.getConversations);
router.get('/chat/messages/:conversation_id', auth, chatCtrl.getMessages);
router.post('/chat/send', auth, chatCtrl.sendMessage);
router.put('/chat/conversations/:id/status', auth, chatCtrl.updateConversationStatus);

// Public chatbot endpoint
router.post('/chat/start', chatCtrl.startCustomerChat);

// ===== AI INSIGHTS ROUTES =====
router.get('/insights', auth, insightCtrl.getInsights);
router.post('/insights/refresh', auth, insightCtrl.refreshInsights);
router.get('/insights/keywords', auth, insightCtrl.getTopProducts);
router.get('/insights/questions', auth, insightCtrl.getTopQuestions);
router.post('/insights/suggest-products', auth, insightCtrl.getSuggestionsForMessage);

// ===== SALES ROUTES =====
router.get('/sales', auth, salesCtrl.getSales);
router.get('/sales/summary', auth, salesCtrl.getSalesSummary);
router.post('/sales', auth, salesCtrl.createSale);

// ===== SETTINGS ROUTES =====
router.get('/settings/faq', auth, settingsCtrl.getFAQ);
router.post('/settings/faq', auth, settingsCtrl.addFAQ);
router.put('/settings/faq/:id', auth, settingsCtrl.updateFAQ);
router.delete('/settings/faq/:id', auth, settingsCtrl.deleteFAQ);

router.get('/widget/smartumkm-widget.js', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(__dirname, '../../../widget/smartumkm-widget.js'));
});

// Serve demo HTML
router.get('/widget/demo', (req, res) => {
  res.sendFile(path.join(__dirname, '../../../widget/demo.html'));
});

module.exports = router;

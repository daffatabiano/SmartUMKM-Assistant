const pool = require('../config/db');
const { generateBusinessInsights, getProductSuggestions } = require('../services/aiService');

const getInsights = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM ai_insights WHERE user_id=$1 ORDER BY priority ASC, created_at DESC LIMIT 10`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat insights.' });
  }
};

const refreshInsights = async (req, res) => {
  try {
    const insights = await generateBusinessInsights(req.user.id);
    res.json({ success: true, data: insights, message: 'Insights berhasil diperbarui!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal generate insights.' });
  }
};

const getTopProducts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT keyword, frequency FROM chat_analytics WHERE user_id=$1 ORDER BY frequency DESC LIMIT 10`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat analitik.' });
  }
};

const getTopQuestions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT m.message, m.created_at FROM messages m
       JOIN conversations c ON m.conversation_id=c.id
       WHERE c.user_id=$1 AND m.sender_type='customer'
       ORDER BY m.created_at DESC LIMIT 20`,
      [req.user.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat pertanyaan.' });
  }
};

const getSuggestionsForMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const suggestions = await getProductSuggestions(req.user.id, message);
    res.json({ success: true, data: suggestions });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mendapatkan saran produk.' });
  }
};

module.exports = { getInsights, refreshInsights, getTopProducts, getTopQuestions, getSuggestionsForMessage };

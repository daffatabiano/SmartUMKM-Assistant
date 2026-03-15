const pool = require('../config/db');

const getSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    // Total sales today
    const salesTodayRes = await pool.query(
      `SELECT COALESCE(SUM(total_price), 0) as total, COUNT(*) as count 
       FROM sales WHERE user_id=$1 AND status='paid' AND DATE(created_at) = CURRENT_DATE`,
      [userId]
    );

    // Total sales all time
    const salesTotalRes = await pool.query(
      `SELECT COALESCE(SUM(total_price), 0) as total FROM sales WHERE user_id=$1 AND status='paid'`,
      [userId]
    );

    // Chats today
    const chatsTodayRes = await pool.query(
      `SELECT COUNT(*) as count FROM conversations WHERE user_id=$1 AND DATE(created_at) = CURRENT_DATE`,
      [userId]
    );

    // Top product by sales
    const topProductRes = await pool.query(
      `SELECT p.name, SUM(si.quantity) as total_sold 
       FROM sale_items si JOIN products p ON si.product_id = p.id
       JOIN sales s ON si.sale_id = s.id
       WHERE s.user_id=$1 AND s.status='paid'
       GROUP BY p.id, p.name ORDER BY total_sold DESC LIMIT 1`,
      [userId]
    );

    // Top question keyword
    const topKeywordRes = await pool.query(
      `SELECT keyword, frequency FROM chat_analytics WHERE user_id=$1 ORDER BY frequency DESC LIMIT 1`,
      [userId]
    );

    // Active conversations
    const activeConvsRes = await pool.query(
      `SELECT COUNT(*) as count FROM conversations WHERE user_id=$1 AND status != 'closed'`,
      [userId]
    );

    // Products count
    const productsCountRes = await pool.query(
      `SELECT COUNT(*) as count FROM products WHERE user_id=$1 AND status='active'`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        total_sales_today: parseFloat(salesTodayRes.rows[0].total),
        total_sales: parseFloat(salesTotalRes.rows[0].total),
        sales_count_today: parseInt(salesTodayRes.rows[0].count),
        chats_today: parseInt(chatsTodayRes.rows[0].count),
        top_product: topProductRes.rows[0]?.name || 'Belum ada',
        top_question: topKeywordRes.rows[0]?.keyword || 'Belum ada',
        active_conversations: parseInt(activeConvsRes.rows[0].count),
        active_products: parseInt(productsCountRes.rows[0].count),
      }
    });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat dashboard.' });
  }
};

const getSalesChart = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      `SELECT DATE(created_at) as date, COALESCE(SUM(total_price), 0) as total, COUNT(*) as count
       FROM sales WHERE user_id=$1 AND status='paid' 
       AND created_at >= NOW() - INTERVAL '7 days'
       GROUP BY DATE(created_at) ORDER BY date ASC`,
      [userId]
    );

    // Fill missing days
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const found = result.rows.find(r => r.date.toISOString().split('T')[0] === dateStr);
      data.push({
        date: dateStr,
        total: found ? parseFloat(found.total) : 0,
        count: found ? parseInt(found.count) : 0
      });
    }

    res.json({ success: true, data });
  } catch (err) {
    console.error('Sales chart error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat chart.' });
  }
};

const getRecentChats = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      `SELECT c.id, cu.name as customer_name, cu.phone,
              (SELECT message FROM messages WHERE conversation_id=c.id ORDER BY created_at DESC LIMIT 1) as last_message,
              (SELECT created_at FROM messages WHERE conversation_id=c.id ORDER BY created_at DESC LIMIT 1) as last_time,
              c.status
       FROM conversations c JOIN customers cu ON c.customer_id=cu.id
       WHERE c.user_id=$1 ORDER BY c.updated_at DESC LIMIT 5`,
      [userId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Recent chats error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat chat.' });
  }
};

module.exports = { getSummary, getSalesChart, getRecentChats };

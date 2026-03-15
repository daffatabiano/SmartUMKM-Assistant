const pool = require('../config/db');

const getSales = async (req, res) => {
  try {
    const { from, to, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT s.*, cu.name as customer_name, cu.phone as customer_phone
      FROM sales s LEFT JOIN customers cu ON s.customer_id=cu.id
      WHERE s.user_id=$1
    `;
    const params = [req.user.id];

    if (from) { params.push(from); query += ` AND s.created_at >= $${params.length}`; }
    if (to) { params.push(to); query += ` AND s.created_at <= $${params.length}`; }
    if (status) { params.push(status); query += ` AND s.status=$${params.length}`; }

    query += ` ORDER BY s.created_at DESC LIMIT ${limit} OFFSET ${offset}`;

    const result = await pool.query(query, params);
    const countRes = await pool.query(`SELECT COUNT(*) FROM sales WHERE user_id=$1`, [req.user.id]);

    res.json({
      success: true,
      data: result.rows,
      pagination: { total: parseInt(countRes.rows[0].count), page: parseInt(page) }
    });
  } catch (err) {
    console.error('Get sales error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat penjualan.' });
  }
};

const getSalesSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    // Monthly revenue
    const monthlyRes = await pool.query(
      `SELECT TO_CHAR(created_at, 'YYYY-MM') as month, SUM(total_price) as revenue, COUNT(*) as transactions
       FROM sales WHERE user_id=$1 AND status='paid'
       AND created_at >= NOW() - INTERVAL '6 months'
       GROUP BY month ORDER BY month ASC`,
      [userId]
    );

    // Top products
    const topProductsRes = await pool.query(
      `SELECT p.name, SUM(si.quantity) as quantity, SUM(si.subtotal) as revenue
       FROM sale_items si JOIN products p ON si.product_id=p.id JOIN sales s ON si.sale_id=s.id
       WHERE s.user_id=$1 AND s.status='paid'
       GROUP BY p.name ORDER BY revenue DESC LIMIT 5`,
      [userId]
    );

    // Total stats
    const statsRes = await pool.query(
      `SELECT 
        COUNT(*) as total_transactions,
        COALESCE(SUM(total_price),0) as total_revenue,
        COALESCE(AVG(total_price),0) as avg_order
       FROM sales WHERE user_id=$1 AND status='paid'`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        monthly: monthlyRes.rows,
        top_products: topProductsRes.rows,
        stats: statsRes.rows[0]
      }
    });
  } catch (err) {
    console.error('Sales summary error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat ringkasan.' });
  }
};

const createSale = async (req, res) => {
  try {
    const { customer_id, items, payment_method, notes } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Item penjualan wajib ada.' });
    }

    let totalPrice = 0;
    for (const item of items) {
      totalPrice += item.price * item.quantity;
    }

    const saleRes = await pool.query(
      `INSERT INTO sales (user_id, customer_id, total_price, payment_method, status, notes)
       VALUES ($1,$2,$3,$4,'paid',$5) RETURNING *`,
      [req.user.id, customer_id || null, totalPrice, payment_method || 'cash', notes || null]
    );

    const saleId = saleRes.rows[0].id;
    for (const item of items) {
      await pool.query(
        `INSERT INTO sale_items (sale_id, product_id, quantity, price, subtotal)
         VALUES ($1,$2,$3,$4,$5)`,
        [saleId, item.product_id, item.quantity, item.price, item.price * item.quantity]
      );
      // Reduce stock
      await pool.query(
        `UPDATE products SET stock=stock-$1 WHERE id=$2 AND user_id=$3`,
        [item.quantity, item.product_id, req.user.id]
      );
    }

    res.status(201).json({ success: true, data: saleRes.rows[0], message: 'Penjualan berhasil dicatat!' });
  } catch (err) {
    console.error('Create sale error:', err);
    res.status(500).json({ success: false, message: 'Gagal mencatat penjualan.' });
  }
};

module.exports = { getSales, getSalesSummary, createSale };

const pool = require('../config/db');

const getProducts = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = `SELECT * FROM products WHERE user_id=$1`;
    const params = [req.user.id];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (name ILIKE $${params.length} OR description ILIKE $${params.length})`;
    }
    if (status) {
      params.push(status);
      query += ` AND status=$${params.length}`;
    }

    query += ` ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`;

    const result = await pool.query(query, params);
    const countRes = await pool.query(`SELECT COUNT(*) FROM products WHERE user_id=$1`, [req.user.id]);

    res.json({
      success: true,
      data: result.rows,
      pagination: { total: parseInt(countRes.rows[0].count), page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat produk.' });
  }
};

const getProduct = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat produk.' });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, image_url, status } = req.body;
    if (!name || !price) return res.status(400).json({ success: false, message: 'Nama dan harga wajib diisi.' });

    const result = await pool.query(
      `INSERT INTO products (user_id, name, description, price, stock, image_url, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.user.id, name, description || '', price, stock || 0, image_url || null, status || 'active']
    );
    res.status(201).json({ success: true, data: result.rows[0], message: 'Produk berhasil ditambahkan!' });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ success: false, message: 'Gagal menambahkan produk.' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { name, description, price, stock, image_url, status } = req.body;
    const result = await pool.query(
      `UPDATE products SET name=$1, description=$2, price=$3, stock=$4, image_url=$5, status=$6, updated_at=NOW()
       WHERE id=$7 AND user_id=$8 RETURNING *`,
      [name, description, price, stock, image_url, status, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0], message: 'Produk berhasil diperbarui!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui produk.' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM products WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus produk.' });
  }
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct };

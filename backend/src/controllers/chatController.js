const pool = require('../config/db');

const getConversations = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT c.id, c.status, c.created_at, c.updated_at,
             cu.name as customer_name, cu.phone as customer_phone,
             (SELECT message FROM messages WHERE conversation_id=c.id ORDER BY created_at DESC LIMIT 1) as last_message,
             (SELECT created_at FROM messages WHERE conversation_id=c.id ORDER BY created_at DESC LIMIT 1) as last_message_time,
             (SELECT COUNT(*) FROM messages WHERE conversation_id=c.id AND sender_type='customer' 
              AND created_at > COALESCE((SELECT MAX(created_at) FROM messages WHERE conversation_id=c.id AND sender_type='admin'), '1970-01-01')) as unread_count
      FROM conversations c
      JOIN customers cu ON c.customer_id=cu.id
      WHERE c.user_id=$1
    `;
    const params = [req.user.id];

    if (status) {
      params.push(status);
      query += ` AND c.status=$${params.length}`;
    }

    query += ` ORDER BY c.updated_at DESC`;
    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Get conversations error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat percakapan.' });
  }
};

const getMessages = async (req, res) => {
  try {
    const { conversation_id } = req.params;
    // Verify ownership
    const conv = await pool.query('SELECT id FROM conversations WHERE id=$1 AND user_id=$2', [conversation_id, req.user.id]);
    if (!conv.rows.length) return res.status(404).json({ success: false, message: 'Percakapan tidak ditemukan.' });

    const result = await pool.query(
      `SELECT * FROM messages WHERE conversation_id=$1 ORDER BY created_at ASC`,
      [conversation_id]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat pesan.' });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { conversation_id, message, sender_type } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Pesan tidak boleh kosong.' });

    // Verify ownership
    const conv = await pool.query('SELECT id FROM conversations WHERE id=$1 AND user_id=$2', [conversation_id, req.user.id]);
    if (!conv.rows.length) return res.status(404).json({ success: false, message: 'Percakapan tidak ditemukan.' });

    const result = await pool.query(
      `INSERT INTO messages (conversation_id, sender_type, message) VALUES ($1,$2,$3) RETURNING *`,
      [conversation_id, sender_type || 'admin', message]
    );

    // Update conversation updated_at
    await pool.query(`UPDATE conversations SET updated_at=NOW() WHERE id=$1`, [conversation_id]);

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengirim pesan.' });
  }
};

const updateConversationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const result = await pool.query(
      `UPDATE conversations SET status=$1, updated_at=NOW() WHERE id=$2 AND user_id=$3 RETURNING *`,
      [status, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Percakapan tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal update status.' });
  }
};

// Public endpoint: Customer starts chat
const startCustomerChat = async (req, res) => {
  try {
    const { user_id, customer_name, customer_phone, message } = req.body;
    if (!user_id || !customer_name || !message) {
      return res.status(400).json({ success: false, message: 'Data tidak lengkap.' });
    }

    // Find or create customer
    let customerRes = await pool.query('SELECT id FROM customers WHERE user_id=$1 AND phone=$2', [user_id, customer_phone]);
    let customerId;
    if (customerRes.rows.length > 0) {
      customerId = customerRes.rows[0].id;
    } else {
      const newCustomer = await pool.query(
        'INSERT INTO customers (user_id, name, phone) VALUES ($1,$2,$3) RETURNING id',
        [user_id, customer_name, customer_phone]
      );
      customerId = newCustomer.rows[0].id;
    }

    // Create conversation
    const convRes = await pool.query(
      'INSERT INTO conversations (user_id, customer_id, status) VALUES ($1,$2,$3) RETURNING id',
      [user_id, customerId, 'bot']
    );
    const conversationId = convRes.rows[0].id;

    // Save customer message
    await pool.query(
      'INSERT INTO messages (conversation_id, sender_type, message) VALUES ($1,$2,$3)',
      [conversationId, 'customer', message]
    );

    res.status(201).json({
      success: true,
      data: { conversation_id: conversationId, customer_id: customerId }
    });
  } catch (err) {
    console.error('Start chat error:', err);
    res.status(500).json({ success: false, message: 'Gagal memulai chat.' });
  }
};

module.exports = { getConversations, getMessages, sendMessage, updateConversationStatus, startCustomerChat };

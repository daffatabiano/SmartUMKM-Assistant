const pool = require('../config/db');

const getFAQ = async (req, res) => {
  const result = await pool.query('SELECT * FROM faq_data WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id]);
  res.json({ success: true, data: result.rows });
};

const addFAQ = async (req, res) => {
  try {
    const { question, answer } = req.body;
    if (!question || !answer) return res.status(400).json({ success: false, message: 'Pertanyaan dan jawaban wajib diisi.' });
    const result = await pool.query(
      'INSERT INTO faq_data (user_id, question, answer) VALUES ($1,$2,$3) RETURNING *',
      [req.user.id, question, answer]
    );
    res.status(201).json({ success: true, data: result.rows[0], message: 'FAQ berhasil ditambahkan!' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan FAQ.' });
  }
};

const updateFAQ = async (req, res) => {
  try {
    const { question, answer } = req.body;
    const result = await pool.query(
      'UPDATE faq_data SET question=$1, answer=$2 WHERE id=$3 AND user_id=$4 RETURNING *',
      [question, answer, req.params.id, req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'FAQ tidak ditemukan.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal update FAQ.' });
  }
};

const deleteFAQ = async (req, res) => {
  try {
    await pool.query('DELETE FROM faq_data WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    res.json({ success: true, message: 'FAQ berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus FAQ.' });
  }
};

module.exports = { getFAQ, addFAQ, updateFAQ, deleteFAQ };

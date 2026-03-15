/**
 * Tambahkan ini di backend/src/routes/index.js atau index.js utama
 * untuk serve file widget secara langsung dari backend
 */

const express = require('express');
const path    = require('path');
const router  = express.Router();

// Serve widget JS dengan CORS header terbuka (publik)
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

const { GoogleGenerativeAI } = require('@google/generative-ai');
const pool = require('../config/db');

let genAI;
const getGenAI = () => {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
};

/**
 * Generate chatbot response for customer messages
 */
const generateChatbotResponse = async (userId, conversationId, customerMessage) => {
  try {
    // Get business info
    const userRes = await pool.query(
      'SELECT business_name, business_description FROM users WHERE id=$1', [userId]
    );
    const business = userRes.rows[0];

    // Get products
    const productsRes = await pool.query(
      `SELECT name, description, price, stock, status FROM products WHERE user_id=$1 AND status='active' LIMIT 20`,
      [userId]
    );

    // Get FAQ
    const faqRes = await pool.query(
      'SELECT question, answer FROM faq_data WHERE user_id=$1 LIMIT 10', [userId]
    );

    // Get recent conversation history (last 5 messages)
    const historyRes = await pool.query(
      `SELECT sender_type, message FROM messages WHERE conversation_id=$1 ORDER BY created_at DESC LIMIT 5`,
      [conversationId]
    );
    const history = historyRes.rows.reverse();

    const productsText = productsRes.rows.map(p =>
      `- ${p.name}: Rp${Number(p.price).toLocaleString('id-ID')} (Stok: ${p.stock})`
    ).join('\n');

    const faqText = faqRes.rows.map(f => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n');

    const historyText = history
      .filter(h => h.sender_type !== 'bot' || history.indexOf(h) < history.length - 1)
      .map(h => `${h.sender_type === 'customer' ? 'Pelanggan' : 'Asisten'}: ${h.message}`)
      .join('\n');

    const prompt = `Kamu adalah asisten virtual ramah untuk toko "${business.business_name}".
${business.business_description ? `Deskripsi: ${business.business_description}` : ''}

DAFTAR PRODUK:
${productsText || 'Belum ada produk tersedia.'}

FAQ TOKO:
${faqText || 'Belum ada FAQ.'}

RIWAYAT PERCAKAPAN:
${historyText}

PESAN PELANGGAN: "${customerMessage}"

INSTRUKSI:
- Jawab dalam Bahasa Indonesia yang ramah dan singkat (maks 3 kalimat)
- Jika ditanya produk yang ada, sebutkan nama dan harga
- Jika stok 0 atau status inactive, sampaikan maaf tidak tersedia
- Jika pertanyaan tidak bisa dijawab, sarankan hubungi admin
- Jangan buat janji yang tidak ada di FAQ
- Gunakan emoji yang relevan secara wajar
- Akhiri dengan tawaran bantuan lebih lanjut

Jawaban:`;

    const model = getGenAI().getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const response = result.response.text();

    // Save bot message to DB
    await pool.query(
      'INSERT INTO messages (conversation_id, sender_type, message) VALUES ($1,$2,$3)',
      [conversationId, 'bot', response]
    );

    // Update conversation timestamp
    await pool.query('UPDATE conversations SET updated_at=NOW() WHERE id=$1', [conversationId]);

    // Analyze keywords for analytics
    await analyzeKeywords(userId, customerMessage);

    return response;
  } catch (err) {
    console.error('Gemini chatbot error:', err);
    return 'Maaf, saya sedang mengalami gangguan teknis. Silakan hubungi admin kami secara langsung. 🙏';
  }
};

/**
 * Generate business insights from chat data
 */
const generateBusinessInsights = async (userId) => {
  try {
    // Get analytics data
    const analyticsRes = await pool.query(
      `SELECT keyword, frequency FROM chat_analytics WHERE user_id=$1 ORDER BY frequency DESC LIMIT 10`,
      [userId]
    );

    const salesRes = await pool.query(
      `SELECT p.name, SUM(si.quantity) as sold FROM sale_items si
       JOIN products p ON si.product_id=p.id JOIN sales s ON si.sale_id=s.id
       WHERE s.user_id=$1 AND s.status='paid' AND s.created_at >= NOW() - INTERVAL '7 days'
       GROUP BY p.name ORDER BY sold DESC LIMIT 5`,
      [userId]
    );

    const recentMsgsRes = await pool.query(
      `SELECT m.message FROM messages m JOIN conversations c ON m.conversation_id=c.id
       WHERE c.user_id=$1 AND m.sender_type='customer' AND m.created_at >= NOW() - INTERVAL '7 days'
       LIMIT 50`,
      [userId]
    );

    const keywordsText = analyticsRes.rows.map(r => `${r.keyword}: ${r.frequency}x`).join(', ');
    const salesText = salesRes.rows.map(r => `${r.name}: ${r.sold} terjual`).join(', ');
    const messagesText = recentMsgsRes.rows.map(r => r.message).join(' | ');

    const prompt = `Kamu adalah analis bisnis untuk UMKM Indonesia. Analisis data berikut:

KEYWORD YANG SERING DITANYAKAN PELANGGAN: ${keywordsText || 'Belum ada data'}
PENJUALAN 7 HARI TERAKHIR: ${salesText || 'Belum ada penjualan'}
SAMPEL PESAN PELANGGAN: ${messagesText.substring(0, 500) || 'Belum ada pesan'}

Berikan 2 insight bisnis dalam format JSON array:
[
  {
    "insight_type": "product_trend|sales_recommendation|business_recommendation",
    "title": "Judul singkat insight (max 60 karakter)",
    "content": "Penjelasan lengkap insight dan rekomendasi aksi (max 200 karakter)",
    "priority": 1
  }
]

Fokus pada:
1. Produk yang paling sering ditanyakan
2. Saran untuk meningkatkan penjualan
Jawab HANYA dengan JSON array, tanpa teks lain.`;

    const model = getGenAI().getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Parse JSON safely
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const insights = JSON.parse(jsonMatch[0]);

    // Delete old insights and save new ones
    await pool.query('DELETE FROM ai_insights WHERE user_id=$1 AND created_at < NOW() - INTERVAL \'7 days\'', [userId]);

    for (const insight of insights) {
      await pool.query(
        `INSERT INTO ai_insights (user_id, insight_type, title, content, priority)
         VALUES ($1,$2,$3,$4,$5)`,
        [userId, insight.insight_type, insight.title, insight.content, insight.priority || 1]
      );
    }

    return insights;
  } catch (err) {
    console.error('Generate insights error:', err);
    return [];
  }
};

/**
 * Analyze customer message for keywords
 */
const analyzeKeywords = async (userId, message) => {
  const keywords = ['stok', 'harga', 'ukuran', 'warna', 'pengiriman', 'bisa', 'ada', 'promo', 'diskon', 'pesan', 'beli', 'bayar'];
  const lowerMsg = message.toLowerCase();

  for (const keyword of keywords) {
    if (lowerMsg.includes(keyword)) {
      await pool.query(
        `INSERT INTO chat_analytics (user_id, keyword, frequency)
         VALUES ($1, $2, 1)
         ON CONFLICT DO NOTHING`,
        [userId, keyword]
      );
      await pool.query(
        `UPDATE chat_analytics SET frequency=frequency+1, updated_at=NOW() WHERE user_id=$1 AND keyword=$2`,
        [userId, keyword]
      );
    }
  }
};

/**
 * Get product suggestions based on customer message
 */
const getProductSuggestions = async (userId, customerMessage) => {
  try {
    const productsRes = await pool.query(
      `SELECT id, name, description, price FROM products WHERE user_id=$1 AND status='active'`,
      [userId]
    );
    if (!productsRes.rows.length) return [];

    const productList = productsRes.rows.map(p => `${p.id}|${p.name}|${p.description}`).join('\n');
    const prompt = `Dari daftar produk berikut, pilih MAKS 3 produk yang paling relevan dengan pesan pelanggan.
    
PESAN PELANGGAN: "${customerMessage}"

DAFTAR PRODUK (id|nama|deskripsi):
${productList}

Balas HANYA dengan array ID produk yang relevan, contoh: ["id1","id2"]
Jika tidak ada yang relevan, balas: []`;

    const model = getGenAI().getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const ids = JSON.parse(text.match(/\[.*\]/s)?.[0] || '[]');

    return productsRes.rows.filter(p => ids.includes(p.id));
  } catch (err) {
    console.error('Product suggestions error:', err);
    return [];
  }
};

module.exports = { generateChatbotResponse, generateBusinessInsights, getProductSuggestions, analyzeKeywords };

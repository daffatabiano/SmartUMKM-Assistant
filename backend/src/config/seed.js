const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const seed = async () => {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding demo data...');

    // Demo user
    const passwordHash = await bcrypt.hash('demo123456', 12);
    const userResult = await client.query(`
      INSERT INTO users (name, email, password_hash, business_name, business_description, business_phone)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    `, ['Demo Owner', 'demo@smartumkm.com', passwordHash, 'Kopi Nusantara', 'Toko kopi premium dengan berbagai varian kopi nusantara', '081234567890']);
    
    const userId = userResult.rows[0].id;
    console.log('✅ Demo user created:', userId);

    // Demo products
    const products = [
      { name: 'Kopi Susu Gula Aren', description: 'Kopi susu dengan gula aren asli', price: 18000, stock: 50 },
      { name: 'Espresso Shot', description: 'Espresso single shot yang kuat', price: 15000, stock: 100 },
      { name: 'Matcha Latte', description: 'Matcha premium dari Jepang', price: 22000, stock: 30 },
      { name: 'Americano', description: 'Kopi hitam dengan air panas', price: 15000, stock: 80 },
      { name: 'Cappuccino', description: 'Espresso dengan foam susu', price: 20000, stock: 60 },
    ];

    for (const p of products) {
      await client.query(`
        INSERT INTO products (user_id, name, description, price, stock) VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT DO NOTHING
      `, [userId, p.name, p.description, p.price, p.stock]);
    }
    console.log('✅ Demo products created');

    // Demo FAQ
    const faqs = [
      { q: 'Jam buka toko?', a: 'Toko kami buka setiap hari pukul 08.00 - 22.00 WIB' },
      { q: 'Ada metode pembayaran apa saja?', a: 'Kami menerima tunai, transfer bank, QRIS, GoPay, OVO, Dana' },
      { q: 'Apakah ada layanan delivery?', a: 'Ya, kami melayani delivery via GoFood dan GrabFood' },
      { q: 'Di mana lokasi toko?', a: 'Kami berlokasi di Jl. Sudirman No. 123, Jakarta Pusat' },
      { q: 'Apakah bisa pre-order?', a: 'Ya, silakan hubungi kami minimal 1 hari sebelumnya' },
    ];

    for (const f of faqs) {
      await client.query(`
        INSERT INTO faq_data (user_id, question, answer) VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING
      `, [userId, f.q, f.a]);
    }
    console.log('✅ Demo FAQ created');

    // Demo customers
    const customers = [
      { name: 'Budi Santoso', phone: '081111111111' },
      { name: 'Sari Dewi', phone: '082222222222' },
      { name: 'Ahmad Fauzi', phone: '083333333333' },
    ];
    
    const customerIds = [];
    for (const c of customers) {
      const res = await client.query(`
        INSERT INTO customers (user_id, name, phone) VALUES ($1, $2, $3) RETURNING id
      `, [userId, c.name, c.phone]);
      customerIds.push(res.rows[0].id);
    }
    console.log('✅ Demo customers created');

    // Demo sales (last 7 days)
    const productsRes = await client.query('SELECT id, price FROM products WHERE user_id = $1', [userId]);
    const productList = productsRes.rows;

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const numSales = Math.floor(Math.random() * 5) + 3;
      
      for (let j = 0; j < numSales; j++) {
        const product = productList[Math.floor(Math.random() * productList.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        const total = product.price * qty;
        const customer = customerIds[Math.floor(Math.random() * customerIds.length)];
        
        const saleRes = await client.query(`
          INSERT INTO sales (user_id, customer_id, total_price, payment_method, status, created_at)
          VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
        `, [userId, customer, total, 'qris', 'paid', date.toISOString()]);
        
        await client.query(`
          INSERT INTO sale_items (sale_id, product_id, quantity, price, subtotal)
          VALUES ($1, $2, $3, $4, $5)
        `, [saleRes.rows[0].id, product.id, qty, product.price, total]);
      }
    }
    console.log('✅ Demo sales created');

    // Demo AI insights
    await client.query(`
      INSERT INTO ai_insights (user_id, insight_type, title, content, priority)
      VALUES ($1, $2, $3, $4, $5)
    `, [userId, 'product_trend', 'Produk Terpopuler Minggu Ini', 
       'Kopi Susu Gula Aren paling sering ditanyakan pelanggan (47 kali). Pertimbangkan membuat paket bundle atau promo spesial untuk meningkatkan konversi.', 1]);

    await client.query(`
      INSERT INTO ai_insights (user_id, insight_type, title, content, priority)
      VALUES ($1, $2, $3, $4, $5)
    `, [userId, 'sales_recommendation', 'Peluang Peningkatan Penjualan', 
       'Berdasarkan pola chat, banyak pelanggan bertanya tentang promo bundling. Coba tawarkan paket "2 Kopi + 1 Snack" dengan harga spesial.', 2]);

    console.log('✅ Demo AI insights created');

    console.log('\n🎉 Seeding completed!');
    console.log('\n📋 Demo Login:');
    console.log('   Email: demo@smartumkm.com');
    console.log('   Password: demo123456');

  } catch (err) {
    console.error('❌ Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

seed();

# SmartUMKM Solutions

> Platform AI chatbot untuk membantu UMKM Indonesia mengelola pelanggan, produk, dan bisnis — bertenaga Google Gemini AI.

```
Frontend (React + Vite)  ←→  Backend (Express + Socket.io)  ←→  PostgreSQL (Supabase)
                                          ↕
                                  Google Gemini AI
```

---

## Daftar Isi

1. [Gambaran Arsitektur](#1-gambaran-arsitektur)
2. [Prasyarat](#2-prasyarat)
3. [Struktur Folder](#3-struktur-folder)
4. [Setup Database — Supabase](#4-setup-database--supabase)
5. [Setup Gemini AI Key](#5-setup-gemini-ai-key)
6. [Setup Backend](#6-setup-backend)
7. [Setup Frontend](#7-setup-frontend)
8. [Jalankan Lokal](#8-jalankan-lokal)
9. [Verifikasi Sistem Berjalan](#9-verifikasi-sistem-berjalan)
10. [Akun Demo](#10-akun-demo)
11. [Semua Endpoint API](#11-semua-endpoint-api)
12. [Widget Chatbot Pelanggan](#12-widget-chatbot-pelanggan)
13. [Website Demo Toko Kopi](#13-website-demo-toko-kopi)
14. [Deploy ke Production](#14-deploy-ke-production)
15. [Troubleshooting Umum](#15-troubleshooting-umum)
16. [Variabel Environment — Referensi Lengkap](#16-variabel-environment--referensi-lengkap)

---

## 1. Gambaran Arsitektur

```
┌─────────────────────────────────────────────────────────────────┐
│                        SmartUMKM Solutions                       │
├──────────────────┬──────────────────────┬───────────────────────┤
│   Frontend       │   Backend            │   External Services    │
│   React + Vite   │   Node.js + Express  │   PostgreSQL (DB)      │
│   Tailwind CSS   │   Socket.io          │   Google Gemini AI     │
│   Recharts       │   node-cron          │   Supabase (hosting)   │
│   Port: 5173     │   Port: 5000         │                        │
├──────────────────┴──────────────────────┴───────────────────────┤
│                        Widget (Standalone JS)                    │
│   smartumkm-widget.js — di-embed di website toko pelanggan      │
│   Di-serve dari: http://localhost:5000/widget/smartumkm-widget.js│
└─────────────────────────────────────────────────────────────────┘
```

**Komunikasi antar layer:**
- Frontend → Backend: REST API (`/api/v1/...`) via Axios + Vite dev proxy
- Admin ↔ Backend: WebSocket via Socket.io (notifikasi chat realtime)
- Backend → Gemini: `@google/generative-ai` SDK (chatbot + AI insights)
- Backend → DB: `pg` (node-postgres) connection pool ke Supabase

---

## 2. Prasyarat

Pastikan semua tools berikut sudah terinstall sebelum mulai.

### Tools Wajib

| Tool | Versi Minimum | Cara Cek | Download |
|------|--------------|----------|---------|
| **Node.js** | v18.0.0+ | `node --version` | [nodejs.org](https://nodejs.org) |
| **npm** | v9.0.0+ | `npm --version` | Bundled dengan Node.js |
| **Git** | v2.30+ | `git --version` | [git-scm.com](https://git-scm.com) |

```bash
# Verifikasi di terminal:
node --version   # → v18.x.x atau lebih baru
npm --version    # → 9.x.x atau lebih baru
git --version    # → git version 2.x.x
```

> Jika Node.js belum ada atau versinya lama, download versi **LTS** dari [nodejs.org/en/download](https://nodejs.org/en/download).

### Akun Online yang Dibutuhkan (Semua Gratis)

| Service | Untuk Apa | Daftar di |
|---------|-----------|-----------|
| **Supabase** | Database PostgreSQL cloud gratis | [supabase.com](https://supabase.com) |
| **Google AI Studio** | Gemini API Key gratis | [aistudio.google.com](https://aistudio.google.com) |

> PostgreSQL **tidak** perlu diinstall di mesin lokal. Kita gunakan Supabase (cloud).
> Ingin PostgreSQL lokal? Lihat [Opsional: PostgreSQL Lokal](#opsional-postgresql-lokal) di akhir dokumen.

---

## 3. Struktur Folder

```
smartumkm/
│
├── backend/                         ← Server Node.js + Express
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                ← Koneksi PostgreSQL pool
│   │   │   ├── migrate.js           ← Script buat semua tabel DB
│   │   │   └── seed.js              ← Script isi data demo
│   │   ├── controllers/
│   │   │   ├── authController.js    ← Register, Login, Profile
│   │   │   ├── dashboardController.js
│   │   │   ├── productController.js ← CRUD Produk
│   │   │   ├── chatController.js    ← Conversations & Messages
│   │   │   ├── insightController.js ← AI Insights
│   │   │   ├── salesController.js   ← Laporan Penjualan
│   │   │   └── settingsController.js← FAQ Management
│   │   ├── middlewares/
│   │   │   └── auth.js              ← JWT verification middleware
│   │   ├── routes/
│   │   │   └── index.js             ← Semua route API terdaftar di sini
│   │   ├── services/
│   │   │   └── aiService.js         ← Integrasi Google Gemini AI
│   │   ├── utils/
│   │   │   └── logger.js            ← Winston logger
│   │   └── index.js                 ← Entry point: Express + Socket.io
│   ├── .env                         ← ⚠️ BUAT FILE INI (lihat Langkah 6.3)
│   ├── .env.example                 ← Template .env — salin dari sini
│   ├── .gitignore
│   └── package.json
│
├── frontend/                        ← React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/              ← Sidebar, Topbar, DashboardLayout
│   │   │   └── ui/                  ← StatCard, Modal, Spinner, EmptyState
│   │   ├── context/
│   │   │   └── AuthContext.jsx      ← State autentikasi global (React Context)
│   │   ├── lib/
│   │   │   └── api.js               ← Axios instance + auto-token interceptor
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx      ← Halaman marketing
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx    ← AI Insight + Stats + Chart
│   │   │   ├── ChatPage.jsx         ← Chat center admin
│   │   │   ├── ProductsPage.jsx     ← CRUD produk
│   │   │   ├── InsightsPage.jsx     ← AI analytics
│   │   │   ├── SalesPage.jsx        ← Laporan penjualan
│   │   │   └── SettingsPage.jsx     ← Profil + FAQ + Widget embed
│   │   ├── App.jsx                  ← React Router setup
│   │   ├── main.jsx                 ← Entry point React
│   │   └── index.css                ← Global styles + Tailwind directives
│   ├── .env                         ← ⚠️ BUAT FILE INI (lihat Langkah 7.3)
│   ├── index.html
│   ├── vite.config.js               ← Dev proxy ke backend port 5000
│   ├── tailwind.config.js
│   └── package.json
│
├── widget/                          ← Chatbot embed untuk website toko
│   ├── smartumkm-widget.js          ← JS widget standalone (di-serve backend)
│   ├── demo.html                    ← Halaman demo widget interaktif
│   ├── kopi-nusantara.html          ← Website demo toko kopi (pure HTML+CSS)
│   └── README.md
│
└── package.json                     ← Root convenience scripts
```

---

## 4. Setup Database — Supabase

### Langkah 4.1 — Buat Project Supabase

1. Buka [supabase.com](https://supabase.com) → klik **"Start for free"**
2. Login dengan **GitHub** (direkomendasikan) atau Google
3. Di dashboard, klik **"New project"**
4. Isi form pembuatan project:

   | Field | Nilai yang diisi |
   |-------|-----------------|
   | **Organization** | Pilih yang ada, atau buat baru |
   | **Project name** | `smartumkm-db` |
   | **Database Password** | Buat password kuat — **simpan, akan dipakai nanti** |
   | **Region** | `Southeast Asia (Singapore)` |

5. Klik **"Create new project"**
6. Tunggu **2–3 menit** hingga status berubah dari *"Setting up project..."* menjadi hijau/aktif

### Langkah 4.2 — Ambil Connection String

1. Di sidebar Supabase → klik ⚙️ **Settings** (bawah) → **Database**
2. Scroll ke bagian **"Connection string"**
3. Pilih tab **"URI"**
4. Klik tombol copy — hasilnya seperti ini:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxxxxxxxx.supabase.co:5432/postgres
   ```
5. **Ganti `[YOUR-PASSWORD]`** dengan password database yang kamu buat di langkah 4.1
6. Simpan string ini — akan dipakai di file `.env` backend

**Contoh connection string yang sudah diisi:**
```
postgresql://postgres:mySecurePass123@db.abcdefghijkl.supabase.co:5432/postgres
```

> ⚠️ Jika password mengandung karakter `@`, `#`, `!`, atau `%`, mereka harus di-URL-encode:
> `@` → `%40` | `#` → `%23` | `!` → `%21` | `%` → `%25`

---

## 5. Setup Gemini AI Key

### Langkah 5.1 — Dapatkan API Key

1. Buka [aistudio.google.com](https://aistudio.google.com)
2. Login dengan akun Google
3. Klik **"Get API key"** di panel kiri atas
4. Klik **"Create API key"**
5. Pilih project Google Cloud, atau klik **"Create API key in new project"**
6. **Copy API key** yang muncul — formatnya dimulai dengan `AIzaSy...`
7. Simpan di tempat aman

**Batas gratis Gemini:**
- 15 requests/menit
- 1 juta token/hari
- Cukup untuk development dan operasional UMKM kecil

> ⚠️ **Jangan pernah commit API key ke Git.** File `.env` sudah ada di `.gitignore` untuk mencegah ini.

---

## 6. Setup Backend

### Langkah 6.1 — Masuk ke Folder Backend

```bash
cd smartumkm/backend
```

### Langkah 6.2 — Install Dependencies

```bash
npm install
```

Output sukses yang diharapkan:
```
added 312 packages, and audited 313 packages in 45s
```

Jika ada error `EACCES permission denied` di macOS/Linux:
```bash
sudo chown -R $(whoami) ~/.npm
npm install
```

### Langkah 6.3 — Buat File .env

```bash
# macOS / Linux
cp .env.example .env

# Windows (Command Prompt)
copy .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

### Langkah 6.4 — Isi File .env Backend

Buka file `backend/.env` dengan editor teks dan isi semua nilai:

```env
# ─── Server ────────────────────────────────────────────────────
PORT=5000
NODE_ENV=development

# ─── Database ──────────────────────────────────────────────────
# Salin dari Supabase → Settings → Database → Connection String (URI)
# Ganti [YOUR-PASSWORD] dengan password database-mu
DATABASE_URL=postgresql://postgres:PASSWORD_KAMU@db.XXXXXXXXXXXX.supabase.co:5432/postgres

# ─── JWT Secret ────────────────────────────────────────────────
# String random minimal 32 karakter. Generate dengan:
#   macOS/Linux: openssl rand -base64 32
#   Online:      https://randomkeygen.com (pakai "256-bit WEP Keys")
JWT_SECRET=ganti_dengan_string_random_minimal_32_karakter_ini
JWT_EXPIRES_IN=7d

# ─── Google Gemini AI ──────────────────────────────────────────
# Dari: https://aistudio.google.com → Get API Key
GEMINI_API_KEY=AIzaSy_KEY_GEMINI_KAMU_DISINI

# ─── CORS & URLs ───────────────────────────────────────────────
FRONTEND_URL=http://localhost:5173
BACKEND_PUBLIC_URL=http://localhost:5000
```

**Generate JWT_SECRET di terminal:**
```bash
# macOS / Linux:
openssl rand -base64 32
# Contoh output: K8mP2xR9vL4nQ7wJ3bF6hD1eA5tY0uIc3ZqXs==

# Node.js (semua platform):
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Langkah 6.5 — Jalankan Migrasi Database

Perintah ini akan membuat **10 tabel** di database Supabase secara otomatis:

```bash
npm run migrate
```

Output sukses yang diharapkan:
```
🚀 Running migrations...
✅ users table
✅ products table
✅ customers table
✅ conversations table
✅ messages table
✅ sales table
✅ sale_items table
✅ ai_insights table
✅ faq_data table
✅ chat_analytics table
✅ indexes created

🎉 All migrations completed successfully!
```

> Jika error `password authentication failed` → periksa `DATABASE_URL` di `.env`.
> Jika error `SSL connection required` → pastikan baris SSL di `src/config/db.js` sudah benar (sudah ada secara default).

### Langkah 6.6 — Isi Data Demo (Seed)

```bash
npm run seed
```

Output sukses yang diharapkan:
```
🌱 Seeding demo data...
✅ Demo user created: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
✅ Demo products created
✅ Demo FAQ created
✅ Demo customers created
✅ Demo sales created
✅ Demo AI insights created

🎉 Seeding completed!

📋 Demo Login:
   Email: demo@smartumkm.com
   Password: demo123456
```

> **Catat UUID** di baris `Demo user created: ...` — dipakai untuk konfigurasi widget chatbot.

### Langkah 6.7 — Jalankan Server Backend

```bash
npm run dev
```

Output sukses yang diharapkan:
```
  ╔════════════════════════════════════════╗
  ║   🚀 SmartUMKM Backend Running        ║
  ║   Port: 5000                          ║
  ║   Mode: development                   ║
  ╚════════════════════════════════════════╝
```

**Biarkan terminal ini tetap terbuka.** Backend berjalan di `http://localhost:5000`.

---

## 7. Setup Frontend

**Buka terminal BARU** — jangan tutup terminal backend yang sedang berjalan.

### Langkah 7.1 — Masuk ke Folder Frontend

```bash
cd smartumkm/frontend
```

### Langkah 7.2 — Install Dependencies

```bash
npm install
```

Output sukses yang diharapkan:
```
added 498 packages, and audited 499 packages in 35s
```

### Langkah 7.3 — Buat File .env Frontend

```bash
# macOS / Linux
touch .env

# Windows (Command Prompt)
echo. > .env

# Windows (PowerShell)
New-Item .env -ItemType File
```

Buka file `frontend/.env` dan isi:

```env
# URL API backend
# Di mode development, Vite proxy (vite.config.js) otomatis forward
# request /api/* ke localhost:5000 — jadi nilai ini hanya untuk referensi
VITE_API_URL=http://localhost:5000/api/v1
```

### Langkah 7.4 — Jalankan Frontend

```bash
npm run dev
```

Output sukses yang diharapkan:
```
  VITE v5.3.1  ready in 342 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

Buka browser dan akses: **[http://localhost:5173](http://localhost:5173)**

---

## 8. Jalankan Lokal

Setelah setup pertama selesai, untuk menjalankan project setiap hari cukup:

### Terminal 1 — Backend

```bash
cd smartumkm/backend
npm run dev
```

### Terminal 2 — Frontend

```bash
cd smartumkm/frontend
npm run dev
```

### URL Akses

| URL | Keterangan |
|-----|------------|
| `http://localhost:5173` | Dashboard Admin SmartUMKM |
| `http://localhost:5173/login` | Halaman login |
| `http://localhost:5173/register` | Halaman registrasi |
| `http://localhost:5000/health` | Health check backend + koneksi DB |
| `http://localhost:5000/widget/demo` | Demo widget chatbot pelanggan |
| `http://localhost:5000/api/v1/auth/login` | Contoh API endpoint |

---

## 9. Verifikasi Sistem Berjalan

Lakukan semua pengecekan ini setelah backend dan frontend berjalan.

### ✅ Cek 1 — Health Check Backend

```bash
curl http://localhost:5000/health
```

Atau buka langsung di browser: `http://localhost:5000/health`

Respons yang diharapkan:
```json
{
  "status": "ok",
  "db": "connected",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

Jika `"db": "disconnected"` → periksa `DATABASE_URL` di `backend/.env`.

### ✅ Cek 2 — Test Login API

```bash
curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@smartumkm.com","password":"demo123456"}' | \
  python3 -m json.tool
```

Respons yang diharapkan:
```json
{
  "success": true,
  "message": "Login berhasil!",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
    "name": "Demo Owner",
    "email": "demo@smartumkm.com",
    "business_name": "Kopi Nusantara"
  }
}
```

### ✅ Cek 3 — Login di Dashboard

1. Buka `http://localhost:5173`
2. Klik **"🎯 Coba Demo Gratis"** di halaman login
3. Harus masuk otomatis ke dashboard dengan data Kopi Nusantara

### ✅ Cek 4 — Test Endpoint dengan Token

```bash
# Simpan token dari login
TOKEN=$(curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@smartumkm.com","password":"demo123456"}' | \
  node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).token))")

# Test dashboard summary
curl -s http://localhost:5000/api/v1/dashboard/summary \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

---

## 10. Akun Demo

Setelah `npm run seed` berhasil:

| Role | Email | Password |
|------|-------|----------|
| Pemilik UMKM | `demo@smartumkm.com` | `demo123456` |

**Data demo yang sudah tersedia:**

| Data | Jumlah | Detail |
|------|--------|--------|
| Produk | 5 | Kopi Susu Gula Aren, Espresso, Matcha Latte, Americano, Cappuccino |
| FAQ | 5 | Jam buka, pembayaran, delivery, lokasi, pre-order |
| Pelanggan | 3 | Budi Santoso, Sari Dewi, Ahmad Fauzi |
| Penjualan | ~35 transaksi | 7 hari terakhir, 3–7 transaksi/hari |
| AI Insights | 2 | Tren produk + rekomendasi penjualan |

---

## 11. Semua Endpoint API

**Base URL lokal:** `http://localhost:5000/api/v1`

> Semua endpoint yang bertanda **Auth ✓** membutuhkan header:
> `Authorization: Bearer <token>`
> Token didapat dari respons `/auth/login` atau `/auth/register`.

### Autentikasi

| Method | Endpoint | Auth | Body / Query | Respons |
|--------|----------|------|-------------|---------|
| `POST` | `/auth/register` | ✗ | `name, email, password, business_name` | `token, user` |
| `POST` | `/auth/login` | ✗ | `email, password` | `token, user` |
| `GET` | `/auth/me` | ✓ | — | `user` |
| `PUT` | `/auth/profile` | ✓ | `name, business_name, business_description, business_phone` | `user` |

### Dashboard

| Method | Endpoint | Auth | Keterangan |
|--------|----------|------|------------|
| `GET` | `/dashboard/summary` | ✓ | Total penjualan, chat hari ini, produk aktif, top keyword |
| `GET` | `/dashboard/sales-chart` | ✓ | Array data penjualan 7 hari terakhir |
| `GET` | `/dashboard/recent-chats` | ✓ | 5 percakapan pelanggan terbaru |

### Produk

| Method | Endpoint | Auth | Query / Body |
|--------|----------|------|-------------|
| `GET` | `/products` | ✓ | Query: `?search=kata&status=active` |
| `GET` | `/products/:id` | ✓ | — |
| `POST` | `/products` | ✓ | `name*, price*, description, stock, image_url, status` |
| `PUT` | `/products/:id` | ✓ | Field yang ingin diubah |
| `DELETE` | `/products/:id` | ✓ | — |

### Chat

| Method | Endpoint | Auth | Keterangan |
|--------|----------|------|------------|
| `GET` | `/chat/conversations` | ✓ | Query: `?status=bot\|human\|closed` |
| `GET` | `/chat/messages/:conversation_id` | ✓ | Semua pesan dalam satu sesi |
| `POST` | `/chat/send` | ✓ | Body: `conversation_id, message, sender_type` |
| `PUT` | `/chat/conversations/:id/status` | ✓ | Body: `status` (bot/human/closed) |
| `POST` | `/chat/start` | ✗ | **Publik** — Body: `user_id, customer_name, customer_phone, message` |

### Chatbot AI

| Method | Endpoint | Auth | Keterangan |
|--------|----------|------|------------|
| `POST` | `/chatbot/message` | ✗ | **Publik** — Body: `user_id, conversation_id, message` |

### AI Insights

| Method | Endpoint | Auth | Keterangan |
|--------|----------|------|------------|
| `GET` | `/insights` | ✓ | List semua insight AI tersimpan |
| `POST` | `/insights/refresh` | ✓ | Trigger generate insight baru dari Gemini |
| `GET` | `/insights/keywords` | ✓ | Kata kunci paling sering di chat |
| `GET` | `/insights/questions` | ✓ | 20 pertanyaan pelanggan terbaru |
| `POST` | `/insights/suggest-products` | ✓ | Body: `message` → saran produk relevan |

### Penjualan

| Method | Endpoint | Auth | Keterangan |
|--------|----------|------|------------|
| `GET` | `/sales` | ✓ | Query: `?from=&to=&status=&page=&limit=` |
| `GET` | `/sales/summary` | ✓ | Revenue bulanan + top 5 produk + statistik |
| `POST` | `/sales` | ✓ | Body: `customer_id, items[], payment_method, notes` |

### Pengaturan (FAQ)

| Method | Endpoint | Auth | Body |
|--------|----------|------|------|
| `GET` | `/settings/faq` | ✓ | — |
| `POST` | `/settings/faq` | ✓ | `question*, answer*` |
| `PUT` | `/settings/faq/:id` | ✓ | `question, answer` |
| `DELETE` | `/settings/faq/:id` | ✓ | — |

### Widget & Publik

| Method | Endpoint | Auth | Keterangan |
|--------|----------|------|------------|
| `GET` | `/widget/config/:userId` | ✗ | Config publik toko untuk widget |
| `GET` | `/widget/smartumkm-widget.js` | ✗ | File JS widget chatbot |
| `GET` | `/widget/demo` | ✗ | Halaman demo widget |
| `GET` | `/health` | ✗ | Health check server + DB |

---

## 12. Widget Chatbot Pelanggan

### Cara Kerja

```
Website Toko (HTML apapun)
        │  <script> 2 baris kode
        ▼
http://localhost:5000/widget/smartumkm-widget.js
        │
        ├── POST /api/v1/chat/start     ← Buat sesi chat baru
        └── POST /api/v1/chatbot/message ← Kirim pesan → bot balas
                    │
                    ▼
             Google Gemini AI
             (baca: produk toko + FAQ + riwayat chat)
                    │
                    ▼
             Jawaban otomatis bahasa Indonesia
                    │
             Socket.io emit ──────────────────────────────────────────┐
                                                                       │
                                                                       ▼
                                                             Dashboard Admin
                                                             (notifikasi realtime)
```

### Langkah 12.1 — Dapatkan User ID untuk Widget

Setelah seed, ambil UUID demo user dengan salah satu cara berikut:

**Cara A — Via API:**
```bash
curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@smartumkm.com","password":"demo123456"}' | \
  node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log('User ID:', JSON.parse(d).user.id))"
```

**Cara B — Via Dashboard:**
Login di `http://localhost:5173` → Pengaturan → tab **"Pasang Widget"** → User ID ditampilkan di sana.

### Langkah 12.2 — Test Widget

1. Buka file `widget/demo.html` dengan editor teks
2. Cari bagian `window.SmartUMKMConfig` dan ganti `userId`:
   ```js
   window.SmartUMKMConfig = {
     userId: 'UUID_DARI_LANGKAH_12_1',  // ← Ganti ini
     apiUrl: 'http://localhost:5000',
     storeName: 'Kopi Nusantara',
     greeting: 'Halo! Selamat datang ☕',
     color: '#22c55e',
     position: 'right',
   };
   ```
3. Buka browser: `http://localhost:5000/widget/demo`
4. Klik tombol chat hijau → isi nama + pertanyaan → klik "Mulai Chat"
5. Bot Gemini akan membalas dalam 1–3 detik

### Langkah 12.3 — Pasang di Website Sendiri

Tambahkan **2 baris ini sebelum `</body>`** di HTML website tokomu:

```html
<!-- SmartUMKM Chatbot Widget -->
<script>
  window.SmartUMKMConfig = {
    userId:    'UUID_TOKO_DARI_DASHBOARD',
    apiUrl:    'http://localhost:5000',      // ganti URL production saat deploy
    storeName: 'Nama Toko Kamu',
    greeting:  'Halo! Ada yang bisa kami bantu? 👋',
    color:     '#22c55e',   // warna brand-mu (kode hex)
    position:  'right',     // 'right' atau 'left'
  };
</script>
<script src="http://localhost:5000/widget/smartumkm-widget.js"></script>
```

### Opsi Konfigurasi Widget

| Key | Tipe | Default | Keterangan |
|-----|------|---------|------------|
| `userId` | string | **wajib** | UUID dari dashboard Pengaturan |
| `apiUrl` | string | **wajib** | URL backend SmartUMKM |
| `storeName` | string | `'SmartUMKM'` | Nama di header chatbot |
| `greeting` | string | (otomatis) | Pesan sapaan pertama |
| `color` | string | `'#22c55e'` | Warna tombol + header (hex) |
| `position` | string | `'right'` | `'right'` atau `'left'` |

---

## 13. Website Demo Toko Kopi

File `widget/kopi-nusantara.html` adalah website toko kopi demo lengkap — **pure HTML + CSS**, tanpa framework, siap deploy.

**Isi website:**
- Navbar sticky dengan efek blur on scroll
- Hero section dengan ilustrasi CSS cangkir kopi animasi
- Marquee strip bergerak
- Tentang kami + stats
- 4 asal kopi (Gayo, Toraja, Kintamani, Flores)
- Menu 6 produk (dari data seeder)
- Proses brewing 4 langkah
- Testimonial 3 pelanggan (dari data seeder)
- Peta lokasi CSS
- Newsletter CTA
- Footer lengkap

### Cara Membuka

```bash
# Via backend (direkomendasikan — widget bisa langsung dicoba):
# Pastikan backend berjalan, lalu buka:
http://localhost:5000/widget/demo

# Atau buka langsung di browser:
# macOS:
open widget/kopi-nusantara.html

# Windows:
start widget/kopi-nusantara.html

# Linux:
xdg-open widget/kopi-nusantara.html
```

### Cara Pasang Widget di kopi-nusantara.html

Buka file, cari komentar di bagian paling bawah:
```html
<!-- === PASANG WIDGET CHATBOT DI SINI === -->
```

Hapus komentar pada konfigurasi dan isi userId, lalu tambahkan script tag:
```html
<script>
  window.SmartUMKMConfig = {
    userId:    'UUID_TOKO_KAMU',
    apiUrl:    'http://localhost:5000',
    storeName: 'Kopi Nusantara',
    greeting:  'Halo! Selamat datang di Kopi Nusantara ☕',
    color:     '#c07830',     // warna amber sesuai tema web
    position:  'right',
  };
</script>
<script src="http://localhost:5000/widget/smartumkm-widget.js"></script>
```

---

## 14. Deploy ke Production

### Stack Production (Total Biaya: Rp 0)

| Service | Platform | Tier Gratis |
|---------|----------|-------------|
| Frontend | **Vercel** | Free — 100GB bandwidth/bln |
| Backend | **Render.com** | Free — 750 jam/bln |
| Database | **Supabase** | Free — 500MB, 2GB bandwidth |
| AI | **Google Gemini** | Free — 15 RPM, 1M token/hari |

### Deploy Backend ke Render.com

**1. Push ke GitHub:**
```bash
cd smartumkm/backend
git init
git add .
git commit -m "SmartUMKM Backend v1.0"
# Buat repo di GitHub lalu:
git remote add origin https://github.com/USERNAME/smartumkm-backend.git
git push -u origin main
```

**2. Buat Web Service di Render:**
- Buka [render.com](https://render.com) → **"New +"** → **"Web Service"**
- Connect repo `smartumkm-backend`
- Isi settings:
  - **Name**: `smartumkm-backend`
  - **Runtime**: `Node`
  - **Build Command**: `npm install`
  - **Start Command**: `npm start`
  - **Instance Type**: `Free`

**3. Tambah Environment Variables di Render:**
```
NODE_ENV           = production
DATABASE_URL       = postgresql://postgres:PASS@db.XXX.supabase.co:5432/postgres
JWT_SECRET         = string_random_kamu_minimal_32_karakter
GEMINI_API_KEY     = AIzaSy...kamu
FRONTEND_URL       = https://smartumkm-NAMA.vercel.app
BACKEND_PUBLIC_URL = https://smartumkm-backend.onrender.com
```

**4. Klik "Create Web Service"** → tunggu ~3 menit

**5. Jalankan migrasi di Render Shell:**
```bash
# Di Render dashboard → tab "Shell"
npm run migrate
npm run seed
```

**6. Catat URL backend:** `https://smartumkm-backend.onrender.com`

---

### Deploy Frontend ke Vercel

**1. Push ke GitHub:**
```bash
cd smartumkm/frontend
git init
git add .
git commit -m "SmartUMKM Frontend v1.0"
git remote add origin https://github.com/USERNAME/smartumkm-frontend.git
git push -u origin main
```

**2. Import di Vercel:**
- Buka [vercel.com](https://vercel.com) → **"New Project"**
- Import repo `smartumkm-frontend`
- Settings:
  - **Framework Preset**: `Vite`
  - **Build Command**: `npm run build`
  - **Output Directory**: `dist`

**3. Tambah Environment Variable:**
```
VITE_API_URL = https://smartumkm-backend.onrender.com/api/v1
```

**4. Klik "Deploy"** → URL: `https://smartumkm-NAMA.vercel.app`

**5. Update CORS di Render:**
Perbarui `FRONTEND_URL` di environment Render dengan URL Vercel yang baru → **"Manual Deploy"** untuk apply perubahan.

---

### Cegah Backend Tidur (Penting untuk Render Free Tier)

Render free tier tidur setelah **15 menit idle**. Pasang UptimeRobot gratis:

1. Daftar di [uptimerobot.com](https://uptimerobot.com) (gratis)
2. **"Add New Monitor"**:
   - Monitor Type: `HTTP(s)`
   - Friendly Name: `SmartUMKM Backend`
   - URL: `https://smartumkm-backend.onrender.com/health`
   - Monitoring Interval: `14 minutes`
3. **"Create Monitor"**

Backend akan di-ping setiap 14 menit dan tidak akan pernah tidur.

---

## 15. Troubleshooting Umum

### ❌ Error: `password authentication failed for user "postgres"`

**Penyebab:** `DATABASE_URL` salah atau password mengandung karakter khusus.

**Solusi:**
```bash
# Cek koneksi database secara manual
node -e "
const {Pool} = require('pg');
require('dotenv').config();
const p = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});
p.query('SELECT NOW()').then(r => {
  console.log('✅ DB OK:', r.rows[0].now);
  p.end();
}).catch(e => {
  console.error('❌ DB Error:', e.message);
  p.end();
});
"
```

Jika error, encode karakter khusus dalam password:
- `@` → `%40`
- `#` → `%23`
- `!` → `%21`
- `%` → `%25`

---

### ❌ Error: `EADDRINUSE: address already in use :::5000`

**Penyebab:** Port 5000 sudah dipakai oleh proses lain.

**Solusi:**
```bash
# macOS / Linux — kill proses di port 5000
lsof -ti:5000 | xargs kill -9

# Windows (Command Prompt)
netstat -ano | findstr :5000
# Lihat PID di kolom terakhir, lalu:
taskkill /PID <PID_YANG_MUNCUL> /F

# Atau ganti port — edit backend/.env:
PORT=5001
# Lalu update frontend/vite.config.js:
proxy: { '/api': { target: 'http://localhost:5001' } }
```

---

### ❌ Error: `Cannot find module 'express'` (atau module lain)

**Penyebab:** `node_modules` belum ada atau corrupt.

**Solusi:**
```bash
# Pastikan kamu di folder yang benar
pwd
# Harus: .../smartumkm/backend  (untuk backend)
# Harus: .../smartumkm/frontend (untuk frontend)

# Hapus dan install ulang
rm -rf node_modules package-lock.json   # macOS/Linux
# rd /s /q node_modules && del package-lock.json  # Windows

npm install
```

---

### ❌ Error CORS di Browser Console

**Gejala:**
```
Access to XMLHttpRequest at 'http://localhost:5000/api/v1/...' blocked by CORS
```

**Solusi:**
1. Pastikan backend berjalan di port 5000
2. Cek `backend/.env`:
   ```env
   FRONTEND_URL=http://localhost:5173
   ```
3. Restart backend setelah mengubah `.env`
4. Pastikan `vite.config.js` proxy sudah benar:
   ```js
   proxy: {
     '/api': { target: 'http://localhost:5000', changeOrigin: true },
     '/socket.io': { target: 'http://localhost:5000', ws: true }
   }
   ```

---

### ❌ Error: Bot tidak merespons / timeout

**Penyebab:** `GEMINI_API_KEY` tidak valid atau quota habis.

**Solusi:**
1. Cek key di `backend/.env` — tidak ada spasi, tidak ada baris baru
2. Test API key secara manual:
   ```bash
   curl -s "https://generativelanguage.googleapis.com/v1beta/models?key=API_KEY_KAMU" | \
     node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const r=JSON.parse(d);console.log(r.error?'❌ '+r.error.message:'✅ Key valid, models:', r.models?.length)})"
   ```
3. Cek quota di [console.cloud.google.com](https://console.cloud.google.com) → APIs → Generative Language API

---

### ❌ Dashboard kosong setelah seed

**Penyebab:** Token JWT kadaluarsa atau sedang login dengan user yang salah.

**Solusi:**
1. Logout dan login ulang dengan `demo@smartumkm.com` / `demo123456`
2. Buka DevTools (F12) → Application → Local Storage → hapus `token` dan `user`
3. Refresh halaman dan login ulang
4. Jika masih kosong, cek apakah seed berhasil:
   ```bash
   curl -s http://localhost:5000/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"demo@smartumkm.com","password":"demo123456"}' | \
     node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).success?'✅ Seed OK':'❌ User tidak ada'))"
   ```

---

### ❌ Widget chatbot: "Maaf, terjadi kesalahan koneksi"

**Checklist:**
1. Backend sedang berjalan? → cek `http://localhost:5000/health`
2. `userId` di konfigurasi widget valid? → bukan string `'DEMO_USER_ID_GANTI_INI'`
3. Buka browser DevTools → Network → cari request ke `/api/v1/chat/start`
4. Lihat response body untuk pesan error spesifik
5. Cek log backend di terminal untuk stack trace lebih lengkap

---

### ❌ `npm run migrate` error: `relation already exists`

**Ini BUKAN error** — script migration menggunakan `CREATE TABLE IF NOT EXISTS`.
Pesan ini muncul jika migrasi sebelumnya sudah berhasil. Aman diabaikan.

Jika ingin reset total database:
```bash
# Hapus semua tabel di Supabase:
# Supabase Dashboard → Table Editor → klik setiap tabel → Delete

# Atau via SQL Editor di Supabase:
# DROP TABLE IF EXISTS ... CASCADE;

# Lalu jalankan ulang:
npm run migrate
npm run seed
```

---

## 16. Variabel Environment — Referensi Lengkap

### `backend/.env`

| Variable | Contoh | Wajib | Default | Keterangan |
|----------|--------|-------|---------|------------|
| `PORT` | `5000` | ✗ | `5000` | Port HTTP server |
| `NODE_ENV` | `development` | ✗ | `development` | `development` atau `production` |
| `DATABASE_URL` | `postgresql://...` | ✅ | — | Connection string PostgreSQL |
| `JWT_SECRET` | `abc123...` | ✅ | — | Secret JWT, min 32 karakter |
| `JWT_EXPIRES_IN` | `7d` | ✗ | `7d` | Durasi token: `7d`, `24h`, `60m` |
| `GEMINI_API_KEY` | `AIzaSy...` | ✅ | — | Google AI Studio API key |
| `FRONTEND_URL` | `http://localhost:5173` | ✅ | — | URL frontend untuk CORS |
| `BACKEND_PUBLIC_URL` | `http://localhost:5000` | ✗ | auto | URL publik backend untuk widget config |

### `frontend/.env`

| Variable | Contoh | Wajib | Keterangan |
|----------|--------|-------|------------|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | ✗ | Di dev, Vite proxy menangani otomatis. Dipakai di Settings page untuk widget embed instructions |

---

## Opsional: PostgreSQL Lokal

Jika lebih suka tidak menggunakan Supabase dan ingin database di mesin lokal:

### Install PostgreSQL

```bash
# macOS (Homebrew)
brew install postgresql@16
brew services start postgresql@16

# Ubuntu / Debian
sudo apt update && sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql && sudo systemctl enable postgresql

# Windows
# Download installer: https://www.postgresql.org/download/windows/
# Jalankan installer, ikuti wizard
```

### Buat Database

```bash
# macOS / Linux — masuk ke psql
sudo -u postgres psql

# Windows — buka "SQL Shell (psql)" dari Start Menu

# Di dalam psql, jalankan:
CREATE DATABASE smartumkm;
CREATE USER smartumkm_user WITH ENCRYPTED PASSWORD 'password_aman_kamu';
GRANT ALL PRIVILEGES ON DATABASE smartumkm TO smartumkm_user;
\q
```

### Update .env Backend

```env
DATABASE_URL=postgresql://smartumkm_user:password_aman_kamu@localhost:5432/smartumkm
```

> Untuk koneksi lokal, SSL tidak diperlukan. Opsi `ssl: false` sudah terset secara default di `src/config/db.js` ketika `NODE_ENV=development`.

---

## Ringkasan Perintah

```bash
# ═══════════════════════════════════════
# SETUP AWAL (sekali saja)
# ═══════════════════════════════════════

# 1. Install semua dependencies
cd smartumkm/backend  && npm install
cd smartumkm/frontend && npm install

# 2. Buat dan isi file .env
cp backend/.env.example backend/.env
# → Edit backend/.env dengan DATABASE_URL, JWT_SECRET, GEMINI_API_KEY

# 3. Buat database
cd smartumkm/backend
npm run migrate   # buat 10 tabel
npm run seed      # isi data demo

# ═══════════════════════════════════════
# JALANKAN SETIAP HARI
# ═══════════════════════════════════════

# Terminal 1 — Backend
cd smartumkm/backend && npm run dev

# Terminal 2 — Frontend
cd smartumkm/frontend && npm run dev

# ═══════════════════════════════════════
# URL AKSES
# ═══════════════════════════════════════

# Dashboard Admin:  http://localhost:5173
# API Backend:      http://localhost:5000/api/v1
# Health Check:     http://localhost:5000/health
# Widget Demo:      http://localhost:5000/widget/demo

# ═══════════════════════════════════════
# PRODUCTION BUILD
# ═══════════════════════════════════════

cd smartumkm/frontend && npm run build
# Output: frontend/dist/ — upload ke Vercel
```

---

*SmartUMKM Solutions v1.0 · Node.js 18+ · React 18 · PostgreSQL · Google Gemini AI*
*100% gratis untuk dijalankan dan di-deploy*

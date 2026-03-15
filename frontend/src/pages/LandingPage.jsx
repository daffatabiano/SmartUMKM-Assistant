import { Link } from 'react-router-dom'
import { useState } from 'react'
import {
  Zap, MessageSquare, BarChart3, Sparkles,
  CheckCircle, ArrowRight, Star, Menu, X,
  Bot, TrendingUp, Clock, Shield
} from 'lucide-react'

const FEATURES = [
  {
    icon: MessageSquare,
    color: 'text-blue-500 bg-blue-50',
    title: 'Chatbot Pelanggan',
    desc: 'Menjawab pertanyaan pelanggan otomatis 24 jam nonstop. Tidak ada pelanggan yang terlewat.'
  },
  {
    icon: BarChart3,
    color: 'text-purple-500 bg-purple-50',
    title: 'Analisis Bisnis',
    desc: 'Lihat produk yang paling sering ditanyakan, tren penjualan, dan performa toko secara real-time.'
  },
  {
    icon: Sparkles,
    color: 'text-orange-500 bg-orange-50',
    title: 'Rekomendasi AI',
    desc: 'AI memberikan saran personal untuk meningkatkan penjualan berdasarkan data bisnis Anda.'
  }
]

const BENEFITS = [
  'Hemat waktu balas chat pelanggan hingga 80%',
  'Dashboard lengkap untuk monitor bisnis',
  'Rekomendasi AI yang terus belajar dari data',
  'Gratis selamanya untuk UMKM kecil',
  'Setup mudah dalam 5 menit',
  'Tidak butuh keahlian teknis apapun',
]

const TESTIMONIALS = [
  { name: 'Sari Dewi', biz: 'Kue Rumahan Sari', text: 'Sejak pakai SmartUMKM, omzet naik 40%! Chatbot-nya pintar banget jawab pertanyaan pelanggan.', rating: 5 },
  { name: 'Budi Santoso', biz: 'Warung Kopi Mas Budi', text: 'Akhirnya bisa fokus bikin kopi yang enak tanpa khawatir chat pelanggan tidak terbalas.', rating: 5 },
  { name: 'Rina Maharani', biz: 'Fashion Rina Collection', text: 'Insight AI-nya keren! Saya tahu produk mana yang harus dipromosikan tanpa harus tebak-tebakan.', rating: 5 },
]

const DEMO_CHAT = [
  { from: 'customer', msg: 'Halo, ada kopi susu gula aren?' },
  { from: 'bot', msg: 'Halo kak! Ada dong 😊 Kopi Susu Gula Aren kami tersedia dengan harga Rp18.000. Stok masih banyak nih! Mau pesan berapa?' },
  { from: 'customer', msg: 'Bisa COD?' },
  { from: 'bot', msg: 'Untuk saat ini kami melayani pengambilan di toko atau via GrabFood & GoFood ya kak. Ada yang ingin ditanyakan lagi? 🙏' },
]

export default function LandingPage() {
  const [navOpen, setNav] = useState(false)

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100 h-[72px] flex items-center px-4">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-primary-500 rounded-xl flex items-center justify-center">
              <Zap size={18} className="text-white" fill="white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">SmartUMKM<span className="text-primary-500">.</span></span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {['Fitur', 'Cara Kerja', 'Demo'].map(item => (
              <a key={item} href={`#${item.toLowerCase().replace(' ', '-')}`}
                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">{item}</a>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login" className="btn-secondary text-sm py-2">Masuk</Link>
            <Link to="/register" className="btn-primary text-sm py-2">Daftar Gratis</Link>
          </div>

          {/* Mobile */}
          <button className="md:hidden p-2 text-gray-600" onClick={() => setNav(n => !n)}>
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {navOpen && (
        <div className="md:hidden bg-white border-b border-gray-100 px-4 py-4 space-y-3 animate-fade-up">
          <Link to="/login" className="btn-secondary w-full text-center block">Masuk</Link>
          <Link to="/register" className="btn-primary w-full text-center block">Daftar Gratis</Link>
        </div>
      )}

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-20 md:py-28">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-primary-50 text-primary-700 px-3 py-1.5 rounded-full text-sm font-semibold mb-6">
              <Sparkles size={14} /> AI Gratis untuk UMKM Indonesia
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-5">
              Asisten AI untuk<br />
              <span className="text-primary-500">Mengelola UMKM</span><br />
              dan Pelanggan
            </h1>
            <p className="text-lg text-gray-500 mb-8 leading-relaxed">
              Chatbot pintar yang menjawab pelanggan, menganalisis bisnis, dan memberi saran penjualan — semua otomatis 24 jam.
            </p>
            <div className="flex flex-wrap gap-3 mb-8">
              <Link to="/register" className="btn-primary flex items-center gap-2 py-3 px-6 text-base">
                Coba Gratis Sekarang <ArrowRight size={18} />
              </Link>
              <a href="#demo" className="btn-secondary flex items-center gap-2 py-3 px-6 text-base">
                Lihat Demo
              </a>
            </div>
            <div className="flex flex-wrap gap-4">
              {['Setup 5 menit', 'Gratis selamanya', 'Tanpa kartu kredit'].map(t => (
                <div key={t} className="flex items-center gap-1.5 text-sm text-gray-500">
                  <CheckCircle size={16} className="text-primary-500" />{t}
                </div>
              ))}
            </div>
          </div>

          {/* Demo Chat Mockup */}
          <div id="demo" className="relative">
            <div className="absolute -inset-4 bg-gradient-to-br from-primary-100 to-blue-100 rounded-3xl -z-10" />
            <div className="card overflow-hidden shadow-2xl">
              {/* Chat header */}
              <div className="bg-primary-500 px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Bot size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">SmartBot</p>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-primary-100 text-xs">Online 24 jam</span>
                  </div>
                </div>
              </div>
              {/* Messages */}
              <div className="bg-gray-50 p-4 space-y-3 min-h-[280px]">
                {DEMO_CHAT.map((m, i) => (
                  <div key={i} className={`flex ${m.from === 'customer' ? 'justify-end' : 'justify-start'}`}>
                    {m.from === 'bot' && (
                      <div className="w-7 h-7 bg-primary-500 rounded-full flex items-center justify-center mr-2 flex-shrink-0 mt-1">
                        <Bot size={13} className="text-white" />
                      </div>
                    )}
                    <div className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-sm ${
                      m.from === 'customer'
                        ? 'bg-primary-500 text-white rounded-tr-sm'
                        : 'bg-white text-gray-800 shadow-sm rounded-tl-sm'
                    }`}>
                      {m.msg}
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot size={13} className="text-white" />
                  </div>
                  <div className="bg-white shadow-sm rounded-2xl rounded-tl-sm px-3.5 py-2.5">
                    <TypingDots />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-900 py-12">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { val: '5.000+', label: 'UMKM Aktif' },
            { val: '80%', label: 'Hemat Waktu' },
            { val: '24 Jam', label: 'Chatbot Aktif' },
            { val: 'Gratis', label: 'Selamanya' },
          ].map(s => (
            <div key={s.val}>
              <p className="text-3xl font-extrabold text-primary-400">{s.val}</p>
              <p className="text-gray-400 text-sm mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Semua yang Dibutuhkan UMKM</h2>
          <p className="text-gray-500 max-w-xl mx-auto">Platform lengkap dari chatbot pelanggan, analisis bisnis, hingga rekomendasi AI — dalam satu dashboard sederhana.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon
            return (
              <div key={i} className="card p-6 hover:shadow-cardHover transition-all duration-300 hover:-translate-y-1">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${f.color} mb-4`}>
                  <Icon size={24} />
                </div>
                <h3 className="font-bold text-gray-900 text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="bg-gray-50 py-20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Mulai dalam 3 Langkah</h2>
            <p className="text-gray-500">Tidak butuh keahlian teknis. Setup selesai dalam 5 menit.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 relative">
            {[
              { num: '01', icon: Shield, title: 'Daftar Gratis', desc: 'Buat akun dengan email Anda. Tidak perlu kartu kredit.' },
              { num: '02', icon: Bot, title: 'Setup Toko & Produk', desc: 'Tambahkan produk dan FAQ toko. Chatbot siap dalam hitungan menit.' },
              { num: '03', icon: TrendingUp, title: 'Pantau & Kelola', desc: 'Monitor chat, penjualan, dan dapatkan insight AI setiap hari.' },
            ].map((step, i) => {
              const Icon = step.icon
              return (
                <div key={i} className="text-center relative">
                  <div className="w-16 h-16 bg-primary-500 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl font-bold shadow-lg">
                    {step.num}
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-500 text-sm">{step.desc}</p>
                  {i < 2 && <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-0.5 bg-primary-200 -z-10" />}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-4">Mengapa Pilih SmartUMKM?</h2>
            <p className="text-gray-500 mb-8">Dirancang khusus untuk pemilik UMKM Indonesia yang ingin tumbuh lebih cepat dengan bantuan AI.</p>
            <div className="space-y-3">
              {BENEFITS.map((b, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle size={20} className="text-primary-500 flex-shrink-0" />
                  <span className="text-gray-700">{b}</span>
                </div>
              ))}
            </div>
          </div>
          {/* Testimonials */}
          <div className="space-y-4">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="card p-5">
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} size={14} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-600 text-sm mb-3 italic">"{t.text}"</p>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-sm">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.biz}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-br from-primary-500 to-primary-600 py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-extrabold text-white mb-3">Siap Tingkatkan Bisnis Anda?</h2>
          <p className="text-primary-100 mb-8">Bergabung dengan ribuan UMKM Indonesia yang sudah menggunakan SmartUMKM. Gratis selamanya.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-white text-primary-600 font-bold px-8 py-4 rounded-xl hover:bg-gray-50 transition-colors text-lg shadow-xl">
            Mulai Gratis Sekarang <ArrowRight size={20} />
          </Link>
          <p className="text-primary-200 text-sm mt-4">Tidak perlu kartu kredit • Setup 5 menit • Gratis selamanya</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-primary-500 rounded-lg flex items-center justify-center">
              <Zap size={14} className="text-white" fill="white" />
            </div>
            <span className="font-bold text-white">SmartUMKM Solutions</span>
          </div>
          <p className="text-sm">© 2024 SmartUMKM. Dibuat dengan ❤️ untuk UMKM Indonesia.</p>
          <div className="flex gap-4 text-sm">
            <Link to="/login" className="hover:text-white transition-colors">Masuk</Link>
            <Link to="/register" className="hover:text-white transition-colors">Daftar</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1">
      <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
    </div>
  )
}

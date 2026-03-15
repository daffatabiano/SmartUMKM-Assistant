import { useState, useEffect } from 'react'
import { User, MessageSquare, Plus, Trash2, Edit2, Save, Code2, Copy, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/ui/Modal'
import { PageLoader } from '../components/ui/Spinner'

export default function SettingsPage() {
  const { user, updateUser } = useAuth()
  const [tab, setTab]         = useState('profile')
  const [profile, setProfile] = useState({ name: '', business_name: '', business_description: '', business_phone: '' })
  const [saving, setSaving]   = useState(false)
  const [faqs, setFaqs]       = useState([])
  const [faqLoading, setFaqLoading] = useState(false)
  const [faqModal, setFaqModal]     = useState(false)
  const [faqForm, setFaqForm]       = useState({ question: '', answer: '' })
  const [editFaq, setEditFaq]       = useState(null)

  useEffect(() => {
    if (user) setProfile({ name: user.name || '', business_name: user.business_name || '', business_description: user.business_description || '', business_phone: user.business_phone || '' })
  }, [user])

  useEffect(() => { if (tab === 'faq') loadFAQ() }, [tab])

  const loadFAQ = async () => {
    setFaqLoading(true)
    try {
      const { data } = await api.get('/settings/faq')
      setFaqs(data.data)
    } catch { toast.error('Gagal memuat FAQ') }
    finally { setFaqLoading(false) }
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.put('/auth/profile', profile)
      updateUser(data.user)
      toast.success('Profil berhasil disimpan! ✅')
    } catch { toast.error('Gagal menyimpan profil') }
    finally { setSaving(false) }
  }

  const openAddFAQ = () => { setEditFaq(null); setFaqForm({ question: '', answer: '' }); setFaqModal(true) }
  const openEditFAQ = f => { setEditFaq(f); setFaqForm({ question: f.question, answer: f.answer }); setFaqModal(true) }

  const saveFAQ = async (e) => {
    e.preventDefault()
    try {
      if (editFaq) {
        await api.put(`/settings/faq/${editFaq.id}`, faqForm)
        toast.success('FAQ diperbarui!')
      } else {
        await api.post('/settings/faq', faqForm)
        toast.success('FAQ ditambahkan!')
      }
      setFaqModal(false)
      loadFAQ()
    } catch { toast.error('Gagal menyimpan FAQ') }
  }

  const deleteFAQ = async (id) => {
    if (!confirm('Hapus FAQ ini?')) return
    try { await api.delete(`/settings/faq/${id}`); toast.success('FAQ dihapus'); loadFAQ() }
    catch { toast.error('Gagal menghapus FAQ') }
  }

  const TABS = [
    { key: 'profile', label: 'Profil Toko',    icon: User },
    { key: 'faq',     label: 'Chatbot FAQ',     icon: MessageSquare },
    { key: 'widget',  label: 'Pasang Widget',   icon: Code2 },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Pengaturan</h1>
        <p className="text-sm text-gray-500 mt-0.5">Kelola profil toko dan chatbot Anda</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}>
              <Icon size={15} />{t.label}
            </button>
          )
        })}
      </div>

      {/* Profile Tab */}
      {tab === 'profile' && (
        <div className="card p-6">
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
            <div className="w-16 h-16 bg-primary-500 rounded-2xl flex items-center justify-center text-white font-bold text-2xl">
              {user?.business_name?.[0]?.toUpperCase()}
            </div>
            <div>
              <h2 className="font-bold text-gray-900 text-lg">{user?.business_name}</h2>
              <p className="text-sm text-gray-400">{user?.email}</p>
            </div>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Pemilik</label>
                <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                  className="input" placeholder="Nama lengkap" required />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Toko</label>
                <input value={profile.business_name} onChange={e => setProfile(p => ({ ...p, business_name: e.target.value }))}
                  className="input" placeholder="Nama bisnis" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nomor Telepon</label>
              <input value={profile.business_phone} onChange={e => setProfile(p => ({ ...p, business_phone: e.target.value }))}
                className="input" placeholder="08xxxxxxxxxx" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Deskripsi Toko</label>
              <textarea value={profile.business_description} onChange={e => setProfile(p => ({ ...p, business_description: e.target.value }))}
                className="input h-24 resize-none" placeholder="Ceritakan tentang bisnis Anda..." rows={3} />
              <p className="text-xs text-gray-400 mt-1">Deskripsi ini akan digunakan chatbot untuk memperkenalkan toko Anda.</p>
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
              <Save size={16} />{saving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </form>
        </div>
      )}

      {/* FAQ Tab */}
      {tab === 'faq' && (
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-bold text-gray-900">FAQ Chatbot</h2>
                <p className="text-xs text-gray-400 mt-0.5">Tambahkan pertanyaan & jawaban yang sering ditanyakan pelanggan. Chatbot akan menggunakannya untuk menjawab secara otomatis.</p>
              </div>
              <button onClick={openAddFAQ} className="btn-primary flex items-center gap-2 text-sm flex-shrink-0">
                <Plus size={16} /> Tambah FAQ
              </button>
            </div>

            {/* Example FAQs */}
            <div className="grid grid-cols-2 gap-2 mt-4">
              {['Jam buka toko', 'Metode pembayaran', 'Area pengiriman', 'Cara order'].map(ex => (
                <div key={ex} className="text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg">💡 {ex}</div>
              ))}
            </div>
          </div>

          {faqLoading ? <PageLoader /> : (
            <div className="space-y-3">
              {faqs.length === 0 && (
                <div className="card p-8 text-center">
                  <MessageSquare size={32} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Belum ada FAQ</p>
                  <p className="text-sm text-gray-400 mb-4">Tambahkan FAQ untuk melatih chatbot Anda</p>
                  <button onClick={openAddFAQ} className="btn-primary mx-auto flex items-center gap-2 w-fit">
                    <Plus size={16} /> Tambah FAQ Pertama
                  </button>
                </div>
              )}
              {faqs.map((f, i) => (
                <div key={f.id} className="card p-4 animate-fade-up" style={{ animationDelay: `${i * 0.05}s` }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 mb-1.5">
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded flex-shrink-0">Q</span>
                        <p className="text-sm font-semibold text-gray-800">{f.question}</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded flex-shrink-0">A</span>
                        <p className="text-sm text-gray-600">{f.answer}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button onClick={() => openEditFAQ(f)} className="p-1.5 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => deleteFAQ(f.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Widget Tab */}
      {tab === 'widget' && <WidgetTab userId={user?.id} />}

      {/* FAQ Modal */}
      <Modal open={faqModal} onClose={() => setFaqModal(false)} title={editFaq ? 'Edit FAQ' : 'Tambah FAQ'}>
        <form onSubmit={saveFAQ} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Pertanyaan</label>
            <input value={faqForm.question} onChange={e => setFaqForm(f => ({ ...f, question: e.target.value }))}
              className="input" placeholder="Contoh: Jam buka toko?" required />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Jawaban</label>
            <textarea value={faqForm.answer} onChange={e => setFaqForm(f => ({ ...f, answer: e.target.value }))}
              className="input h-24 resize-none" placeholder="Contoh: Kami buka setiap hari pukul 08.00 - 22.00 WIB" required />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setFaqModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">{editFaq ? 'Simpan' : 'Tambah FAQ'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

// ─── Widget Tab Component ──────────────────────────────────────────────────────
function WidgetTab({ userId }) {
  const [copied, setCopied] = useState('')
  const API_URL = (import.meta.env.VITE_API_URL || 'https://smartumkm-backend.onrender.com').replace('/api/v1', '')

  const scriptCode = `<script>
  window.SmartUMKMConfig = {
    userId:    '${userId}',
    apiUrl:    '${API_URL}',
    storeName: 'Nama Toko Kamu',
    greeting:  'Halo! Ada yang bisa kami bantu? 👋',
    color:     '#22c55e',
    position:  'right',
  };
<\/script>
<script src="${API_URL}/widget/smartumkm-widget.js"><\/script>`

  const copy = (text, key) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(''), 2000)
  }

  const PLATFORMS = [
    { name: 'WordPress',  icon: '🔷', step: 'Appearance → Theme Editor → footer.php → paste sebelum </body>' },
    { name: 'Shopify',    icon: '🛒', step: 'Online Store → Themes → Edit Code → theme.liquid → sebelum </body>' },
    { name: 'Wix',        icon: '🌐', step: 'Settings → Custom Code → Add Code → Body, Before </body>' },
    { name: 'HTML Biasa', icon: '📄', step: 'Buka file index.html → paste 2 script sebelum </body>' },
    { name: 'Blogger',    icon: '✏️', step: 'Theme → Edit HTML → cari </body> → paste di atasnya' },
  ]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 p-5 text-white">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Code2 size={20} className="text-white" />
          </div>
          <div>
            <h2 className="font-bold text-lg">Pasang Chatbot di Website Toko</h2>
            <p className="text-primary-100 text-sm mt-0.5">
              Salin 2 baris kode di bawah, tempel di website tokomu — chatbot langsung aktif.
            </p>
          </div>
        </div>
      </div>

      {/* User ID */}
      <div className="card p-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">User ID Tokomu (dipakai di script)</p>
        <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-3 border border-gray-200">
          <code className="flex-1 text-sm font-mono text-gray-800 break-all select-all">
            {userId || 'Login untuk melihat ID'}
          </code>
          <button onClick={() => copy(userId, 'uid')}
            className="flex-shrink-0 p-2 hover:bg-gray-200 rounded-lg transition-colors text-gray-500">
            {copied === 'uid'
              ? <CheckCircle size={16} className="text-primary-500" />
              : <Copy size={16} />}
          </button>
        </div>
      </div>

      {/* Code block */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-gray-900">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 bg-red-400 rounded-full" />
            <div className="w-2.5 h-2.5 bg-yellow-400 rounded-full" />
            <div className="w-2.5 h-2.5 bg-green-400 rounded-full" />
            <span className="text-gray-400 text-xs ml-2 font-mono">index.html — sebelum &lt;/body&gt;</span>
          </div>
          <button onClick={() => copy(scriptCode, 'code')}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 transition-colors">
            {copied === 'code'
              ? <><CheckCircle size={12} className="text-primary-400" /> Tersalin!</>
              : <><Copy size={12} /> Salin Kode</>}
          </button>
        </div>
        <div className="bg-gray-950 p-5 overflow-x-auto">
          <pre className="text-xs leading-relaxed font-mono">
            <span className="text-gray-500">{`<!-- SmartUMKM Chatbot Widget -->`}</span>{'\n'}
            <span className="text-orange-300">{`<script>`}</span>{'\n'}
            {'  '}<span className="text-purple-300">window</span><span className="text-white">.</span><span className="text-blue-300">SmartUMKMConfig</span><span className="text-white"> = {'{'}</span>{'\n'}
            {'    '}<span className="text-blue-200">userId</span><span className="text-white">:    </span><span className="text-green-300">'<span className="text-yellow-300">{userId || 'YOUR_USER_ID'}</span>'</span><span className="text-white">,</span>{'\n'}
            {'    '}<span className="text-blue-200">apiUrl</span><span className="text-white">:    </span><span className="text-green-300">'{`${API_URL}`}'</span><span className="text-white">,</span>{'\n'}
            {'    '}<span className="text-blue-200">storeName</span><span className="text-white">: </span><span className="text-green-300">'Nama Toko Kamu'</span><span className="text-white">,</span>{'\n'}
            {'    '}<span className="text-blue-200">greeting</span><span className="text-white">:  </span><span className="text-green-300">'Halo! Ada yang bisa kami bantu? 👋'</span><span className="text-white">,</span>{'\n'}
            {'    '}<span className="text-blue-200">color</span><span className="text-white">:     </span><span className="text-green-300">'#22c55e'</span><span className="text-white">,</span><span className="text-gray-500">    {`// warna brand-mu`}</span>{'\n'}
            {'    '}<span className="text-blue-200">position</span><span className="text-white">:  </span><span className="text-green-300">'right'</span><span className="text-white">,</span><span className="text-gray-500">      {`// 'right' atau 'left'`}</span>{'\n'}
            {'  '}<span className="text-white">{'};'}</span>{'\n'}
            <span className="text-orange-300">{`</script>`}</span>{'\n'}
            <span className="text-orange-300">{`<script `}</span><span className="text-blue-200">src</span><span className="text-white">=</span><span className="text-green-300">"{`${API_URL}/widget/smartumkm-widget.js`}"</span><span className="text-orange-300">{`></script>`}</span>
          </pre>
        </div>
      </div>

      {/* Platform guides */}
      <div className="card p-5">
        <h3 className="font-bold text-gray-900 mb-4">Cara Pasang per Platform</h3>
        <div className="space-y-2.5">
          {PLATFORMS.map(p => (
            <div key={p.name} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
              <span className="text-lg flex-shrink-0 mt-0.5">{p.icon}</span>
              <div>
                <p className="text-sm font-semibold text-gray-800">{p.name}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{p.step}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Demo link */}
      <div className="card p-4 border-l-4 border-primary-400 bg-primary-50">
        <p className="text-sm font-semibold text-primary-800 mb-1">Test widget sebelum dipasang</p>
        <p className="text-xs text-primary-600 mb-3">
          Buka halaman demo untuk melihat tampilan chatbot-mu secara langsung di browser.
        </p>
        <a href={`${API_URL}/widget/demo`} target="_blank" rel="noopener noreferrer"
          className="btn-primary text-sm inline-flex items-center gap-2 py-2">
          Buka Halaman Demo →
        </a>
      </div>

      {/* Customization tips */}
      <div className="card p-5">
        <h3 className="font-bold text-gray-900 mb-3">Kustomisasi Widget</h3>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          {[
            { label: 'Ubah warna',    val: 'color: \'#3b82f6\'',          desc: 'Ganti ke warna brand-mu' },
            { label: 'Posisi kiri',   val: 'position: \'left\'',           desc: 'Pindah ke pojok kiri bawah' },
            { label: 'Greeting kustom', val: 'greeting: \'Hai kak!\'',     desc: 'Sapaan pertama saat dibuka' },
            { label: 'Nama toko',     val: 'storeName: \'Toko ABC\'',      desc: 'Tampil di header chatbot' },
          ].map(c => (
            <div key={c.label} className="bg-gray-50 rounded-xl p-3">
              <p className="font-semibold text-gray-700 text-xs mb-1">{c.label}</p>
              <code className="text-xs text-primary-600 font-mono block mb-1">{c.val}</code>
              <p className="text-xs text-gray-400">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

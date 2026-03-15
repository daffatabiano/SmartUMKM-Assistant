import { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Package, ChevronDown, Image } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'

const statusOpts = [
  { val: 'active',       label: 'Aktif',      cls: 'badge-green' },
  { val: 'inactive',     label: 'Nonaktif',   cls: 'badge-gray' },
  { val: 'out_of_stock', label: 'Habis',      cls: 'badge-red' },
]

const fmtRp = v => `Rp${Number(v || 0).toLocaleString('id-ID')}`
const badgeCls = s => statusOpts.find(o => o.val === s)?.cls || 'badge-gray'
const badgeLbl = s => statusOpts.find(o => o.val === s)?.label || s

const EMPTY = { name: '', description: '', price: '', stock: '', image_url: '', status: 'active' }

export default function ProductsPage() {
  const [products, setProducts]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [statusFilter, setStatus] = useState('')
  const [modalOpen, setModal]     = useState(false)
  const [delModal, setDelModal]   = useState(false)
  const [form, setForm]           = useState(EMPTY)
  const [editing, setEditing]     = useState(null)
  const [saving, setSaving]       = useState(false)
  const [delTarget, setDelTarget] = useState(null)

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const params = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      const { data } = await api.get('/products', { params })
      setProducts(data.data)
    } catch { toast.error('Gagal memuat produk') }
    finally { setLoading(false) }
  }

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [search, statusFilter])

  const openAdd = () => { setEditing(null); setForm(EMPTY); setModal(true) }
  const openEdit = p => { setEditing(p); setForm({ ...p, price: p.price, stock: p.stock }); setModal(true) }

  const save = async (e) => {
    e.preventDefault()
    if (!form.name || !form.price) return toast.error('Nama dan harga wajib diisi')
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/products/${editing.id}`, form)
        toast.success('Produk berhasil diperbarui!')
      } else {
        await api.post('/products', form)
        toast.success('Produk berhasil ditambahkan!')
      }
      setModal(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan produk')
    } finally { setSaving(false) }
  }

  const confirmDelete = async () => {
    try {
      await api.delete(`/products/${delTarget.id}`)
      toast.success('Produk berhasil dihapus')
      setDelModal(false)
      setDelTarget(null)
      load()
    } catch { toast.error('Gagal menghapus produk') }
  }

  if (loading) return <PageLoader />

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Manajemen Produk</h1>
          <p className="text-sm text-gray-500 mt-0.5">{products.length} produk terdaftar</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Tambah Produk
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Cari produk..." className="input pl-9 py-2.5 text-sm" />
        </div>
        <div className="relative">
          <select value={statusFilter} onChange={e => setStatus(e.target.value)}
            className="input pr-8 py-2.5 text-sm appearance-none min-w-[140px]">
            <option value="">Semua Status</option>
            {statusOpts.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {products.length === 0 ? (
          <EmptyState icon={Package} title="Belum ada produk"
            subtitle="Tambahkan produk pertama Anda untuk mulai berjualan"
            action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus size={16} />Tambah Produk</button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Produk', 'Harga', 'Stok', 'Status', 'Aksi'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((p, i) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors animate-fade-up" style={{ animationDelay: `${i * 0.04}s` }}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-gray-100" />
                        ) : (
                          <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Image size={16} className="text-gray-400" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-900">{p.name}</p>
                          {p.description && <p className="text-xs text-gray-400 truncate max-w-[200px]">{p.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-800">{fmtRp(p.price)}</td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${p.stock === 0 ? 'text-red-500' : p.stock < 10 ? 'text-yellow-500' : 'text-gray-800'}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={badgeCls(p.status)}>{badgeLbl(p.status)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(p)}
                          className="p-2 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => { setDelTarget(p); setDelModal(true) }}
                          className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModal(false)} title={editing ? 'Edit Produk' : 'Tambah Produk'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Produk *</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Contoh: Kopi Susu Gula Aren" className="input" required />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Deskripsi</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Deskripsi singkat produk..." className="input h-24 resize-none" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Harga (Rp) *</label>
              <input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                placeholder="15000" className="input" required min={0} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Stok</label>
              <input type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))}
                placeholder="0" className="input" min={0} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">URL Gambar</label>
            <input value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
              placeholder="https://example.com/gambar.jpg" className="input" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Status</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="input">
              {statusOpts.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Produk'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal open={delModal} onClose={() => setDelModal(false)} title="Hapus Produk" size="sm">
        <p className="text-gray-600 mb-5">
          Apakah kamu yakin ingin menghapus <strong>"{delTarget?.name}"</strong>? Tindakan ini tidak dapat dibatalkan.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setDelModal(false)} className="btn-secondary flex-1">Batal</button>
          <button onClick={confirmDelete} className="btn-danger flex-1">Hapus</button>
        </div>
      </Modal>
    </div>
  )
}

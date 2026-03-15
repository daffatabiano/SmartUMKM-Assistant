import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm]   = useState({ name: '', email: '', password: '', business_name: '', business_phone: '' })
  const [show, setShow]   = useState(false)
  const [loading, setLoad] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) return toast.error('Password minimal 8 karakter')
    setLoad(true)
    try {
      await register(form)
      toast.success('Akun berhasil dibuat! Selamat datang 🎉')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registrasi gagal.')
    } finally { setLoad(false) }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
              <Zap size={20} className="text-white" fill="white" />
            </div>
            <div className="text-left">
              <p className="font-bold text-gray-900 text-lg leading-none">SmartUMKM</p>
              <p className="text-xs text-gray-400">Solutions</p>
            </div>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Daftar Gratis</h1>
          <p className="text-sm text-gray-500 mt-1">Mulai kelola UMKM dengan AI hari ini</p>
        </div>

        <div className="card p-6">
          <form onSubmit={submit} className="space-y-3.5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Lengkap *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Nama Anda" className="input" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Toko / Bisnis *</label>
              <input value={form.business_name} onChange={e => set('business_name', e.target.value)}
                placeholder="Contoh: Kopi Nusantara" className="input" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">No. WhatsApp</label>
              <input value={form.business_phone} onChange={e => set('business_phone', e.target.value)}
                placeholder="08xxxxxxxxxx" className="input" type="tel" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email *</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="nama@email.com" className="input" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password *</label>
              <div className="relative">
                <input type={show ? 'text' : 'password'} value={form.password}
                  onChange={e => set('password', e.target.value)}
                  placeholder="Minimal 8 karakter" className="input pr-11" required minLength={8} />
                <button type="button" onClick={() => setShow(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-1">
              {loading ? 'Membuat akun...' : 'Daftar Sekarang — Gratis!'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-primary-600 font-semibold hover:underline">Masuk sekarang</Link>
        </p>
      </div>
    </div>
  )
}

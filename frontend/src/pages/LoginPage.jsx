import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [form, setForm]     = useState({ email: '', password: '' })
  const [show, setShow]     = useState(false)
  const [loading, setLoad]  = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoad(true)
    try {
      await login(form.email, form.password)
      toast.success('Berhasil masuk! Selamat datang 👋')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login gagal. Cek email & password.')
    } finally { setLoad(false) }
  }

  const demoLogin = async () => {
    setForm({ email: 'demo@smartumkm.com', password: 'demo123456' })
    setLoad(true)
    try {
      await login('demo@smartumkm.com', 'demo123456')
      toast.success('Masuk sebagai Demo User 🎉')
      navigate('/dashboard')
    } catch { toast.error('Demo login gagal') }
    finally { setLoad(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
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
          <h1 className="text-2xl font-bold text-gray-900">Masuk ke Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola bisnis UMKM Anda dengan AI</p>
        </div>

        {/* Card */}
        <div className="card p-6">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="nama@email.com" className="input" required autoComplete="email" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input type={show ? 'text' : 'password'} value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Minimal 8 karakter" className="input pr-11" required autoComplete="current-password" />
                <button type="button" onClick={() => setShow(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
              {loading ? 'Masuk...' : 'Masuk Sekarang'}
            </button>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100" /></div>
            <div className="relative text-center"><span className="bg-white px-3 text-xs text-gray-400">atau</span></div>
          </div>

          <button onClick={demoLogin} disabled={loading}
            className="w-full btn-secondary py-2.5 text-sm flex items-center justify-center gap-2">
            🎯 Coba Demo Gratis
          </button>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Belum punya akun?{' '}
          <Link to="/register" className="text-primary-600 font-semibold hover:underline">Daftar gratis</Link>
        </p>
      </div>
    </div>
  )
}

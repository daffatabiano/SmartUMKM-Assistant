import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from 'recharts'
import { BarChart3, TrendingUp, ShoppingBag, DollarSign } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import StatCard from '../components/ui/StatCard'
import { PageLoader } from '../components/ui/Spinner'

const fmtRp = v => `Rp${Number(v || 0).toLocaleString('id-ID')}`
const shortRp = v => { const n = Number(v || 0); return n >= 1e6 ? `${(n/1e6).toFixed(1)}jt` : n >= 1e3 ? `${(n/1e3).toFixed(0)}rb` : n }

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-card px-4 py-3 text-sm">
      <p className="text-gray-500 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="font-bold" style={{ color: p.color }}>
          {p.name === 'revenue' ? fmtRp(p.value) : `${p.value} transaksi`}
        </p>
      ))}
    </div>
  )
}

export default function SalesPage() {
  const [summary, setSummary] = useState(null)
  const [sales, setSales]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const [s, sl] = await Promise.all([
        api.get('/sales/summary'),
        api.get('/sales', { params: { limit: 10 } })
      ])
      setSummary(s.data.data)
      setSales(sl.data.data)
    } catch { toast.error('Gagal memuat laporan') }
    finally { setLoading(false) }
  }

  if (loading) return <PageLoader />

  const monthly = summary?.monthly || []
  const topProducts = summary?.top_products || []
  const stats = summary?.stats || {}

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Laporan Penjualan</h1>
        <p className="text-sm text-gray-500 mt-0.5">Ringkasan performa bisnis Anda</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Total Pendapatan" value={parseFloat(stats.total_revenue || 0)} prefix="Rp" icon={DollarSign} iconColor="text-green-500" iconBg="bg-green-50" />
        <StatCard title="Total Transaksi" value={parseInt(stats.total_transactions || 0)} icon={ShoppingBag} iconColor="text-blue-500" iconBg="bg-blue-50" suffix=" transaksi" />
        <StatCard title="Rata-rata Order" value={parseFloat(stats.avg_order || 0)} prefix="Rp" icon={TrendingUp} iconColor="text-purple-500" iconBg="bg-purple-50" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Revenue Chart */}
        <div className="card p-5">
          <h2 className="font-bold text-gray-900 mb-1">Pendapatan Bulanan</h2>
          <p className="text-xs text-gray-400 mb-4">6 bulan terakhir</p>
          {monthly.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Belum ada data penjualan</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthly} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={shortRp} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" name="revenue" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Products */}
        <div className="card p-5">
          <h2 className="font-bold text-gray-900 mb-4">Produk Terlaris</h2>
          {topProducts.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Belum ada data penjualan</div>
          ) : (
            <div className="space-y-4">
              {topProducts.map((p, i) => {
                const maxRev = topProducts[0]?.revenue || 1
                const pct = Math.round((p.revenue / maxRev) * 100)
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                        <span className="text-sm font-semibold text-gray-800 truncate">{p.name}</span>
                      </div>
                      <span className="text-sm font-bold text-primary-600 ml-2 flex-shrink-0">{fmtRp(p.revenue)}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full">
                      <div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all duration-700"
                        style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{p.quantity} unit terjual</p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Transaksi Terbaru</h2>
        </div>
        {sales.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-sm">Belum ada transaksi</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {['Pelanggan', 'Total', 'Pembayaran', 'Status', 'Tanggal'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {sales.map((s, i) => (
                  <tr key={s.id} className="hover:bg-gray-50 animate-fade-up" style={{ animationDelay: `${i * 0.04}s` }}>
                    <td className="px-4 py-3 font-medium text-gray-800">{s.customer_name || 'Walk-in'}</td>
                    <td className="px-4 py-3 font-bold text-gray-900">{fmtRp(s.total_price)}</td>
                    <td className="px-4 py-3 capitalize text-gray-600">{s.payment_method}</td>
                    <td className="px-4 py-3">
                      <span className={{ paid: 'badge-green', pending: 'badge-yellow', cancelled: 'badge-red' }[s.status] || 'badge-gray'}>
                        {{ paid: 'Lunas', pending: 'Pending', cancelled: 'Batal' }[s.status] || s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {new Date(s.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

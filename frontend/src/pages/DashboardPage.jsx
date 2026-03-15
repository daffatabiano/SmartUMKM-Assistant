import { useState, useEffect } from 'react'
import { ShoppingBag, MessageSquare, Package, HelpCircle, Sparkles, RefreshCw, ArrowRight } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import StatCard from '../components/ui/StatCard'
import { PageLoader } from '../components/ui/Spinner'

const formatRp = v => `Rp${Number(v || 0).toLocaleString('id-ID')}`
const formatDate = d => new Date(d).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })
const timeAgo = d => {
  const diff = Math.floor((Date.now() - new Date(d)) / 60000)
  if (diff < 1) return 'Baru saja'
  if (diff < 60) return `${diff} mnt lalu`
  if (diff < 1440) return `${Math.floor(diff / 60)} jam lalu`
  return `${Math.floor(diff / 1440)} hari lalu`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-card px-4 py-3">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-sm font-bold text-gray-900">{formatRp(payload[0].value)}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [summary, setSummary]     = useState(null)
  const [chart, setChart]         = useState([])
  const [chats, setChats]         = useState([])
  const [insights, setInsights]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = async () => {
    try {
      const [s, c, rc, ins] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/dashboard/sales-chart'),
        api.get('/dashboard/recent-chats'),
        api.get('/insights'),
      ])
      setSummary(s.data.data)
      setChart(c.data.data)
      setChats(rc.data.data)
      setInsights(ins.data.data)
    } catch {
      toast.error('Gagal memuat dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const refreshInsights = async () => {
    setRefreshing(true)
    try {
      await api.post('/insights/refresh')
      const ins = await api.get('/insights')
      setInsights(ins.data.data)
      toast.success('Insight AI berhasil diperbarui!')
    } catch {
      toast.error('Gagal refresh insight')
    } finally {
      setRefreshing(false)
    }
  }

  if (loading) return <PageLoader />

  const primaryInsight = insights[0]

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Selamat datang, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button onClick={refreshInsights} disabled={refreshing}
          className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          Refresh Insight
        </button>
      </div>

      {/* AI Insight Card */}
      {primaryInsight && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 p-5 text-white animate-fade-up">
          <div className="absolute -top-6 -right-6 w-32 h-32 bg-white/10 rounded-full" />
          <div className="absolute -bottom-8 -right-12 w-40 h-40 bg-white/5 rounded-full" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={18} className="text-yellow-300" />
              <span className="text-sm font-semibold text-primary-100">💡 Saran AI Hari Ini</span>
            </div>
            <h3 className="font-bold text-white text-lg mb-1">{primaryInsight.title}</h3>
            <p className="text-primary-100 text-sm leading-relaxed">{primaryInsight.content}</p>
            <Link to="/insights"
              className="inline-flex items-center gap-1.5 mt-3 bg-white/20 hover:bg-white/30 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all">
              Lihat Semua Insight <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Penjualan Hari Ini"
          value={summary?.total_sales_today || 0}
          prefix="Rp"
          icon={ShoppingBag}
          iconColor="text-primary-500"
          iconBg="bg-primary-50"
        />
        <StatCard
          title="Chat Hari Ini"
          value={summary?.chats_today || 0}
          icon={MessageSquare}
          iconColor="text-blue-500"
          iconBg="bg-blue-50"
          suffix=" chat"
        />
        <StatCard
          title="Produk Aktif"
          value={summary?.active_products || 0}
          icon={Package}
          iconColor="text-purple-500"
          iconBg="bg-purple-50"
          suffix=" produk"
        />
        <StatCard
          title="Pertanyaan Terbanyak"
          value={summary?.top_question || '-'}
          icon={HelpCircle}
          iconColor="text-orange-500"
          iconBg="bg-orange-50"
        />
      </div>

      {/* Chart + Recent Chats */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Sales Chart */}
        <div className="card p-5 lg:col-span-2 animate-fade-up">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-gray-900">Grafik Penjualan</h2>
              <p className="text-xs text-gray-400">7 hari terakhir</p>
            </div>
            <span className="badge-green">
              Total: {formatRp(chart.reduce((s, d) => s + d.total, 0))}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chart} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="total" stroke="#22c55e" strokeWidth={2.5}
                dot={{ fill: '#22c55e', r: 4, strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 6, fill: '#22c55e' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Chats */}
        <div className="card p-5 animate-fade-up">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Chat Terbaru</h2>
            <Link to="/chat" className="text-xs text-primary-600 font-semibold hover:underline">Lihat semua</Link>
          </div>
          <div className="space-y-3">
            {chats.length === 0 && (
              <p className="text-center text-sm text-gray-400 py-8">Belum ada chat</p>
            )}
            {chats.map(c => (
              <Link to="/chat" key={c.id}
                className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {c.customer_name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-800 truncate">{c.customer_name}</p>
                    <span className="text-xs text-gray-400 ml-2 flex-shrink-0">{timeAgo(c.last_time)}</span>
                  </div>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{c.last_message || 'Memulai percakapan'}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* All Insights */}
      {insights.length > 1 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-primary-500" />
              <h2 className="font-bold text-gray-900">Semua Insight AI</h2>
            </div>
            <Link to="/insights" className="text-xs text-primary-600 font-semibold hover:underline">Selengkapnya</Link>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {insights.slice(1).map(ins => (
              <div key={ins.id} className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-primary-600 font-semibold mb-1 uppercase tracking-wider">
                  {ins.insight_type?.replace('_', ' ')}
                </p>
                <p className="text-sm font-semibold text-gray-800 mb-1">{ins.title}</p>
                <p className="text-xs text-gray-500 leading-relaxed">{ins.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

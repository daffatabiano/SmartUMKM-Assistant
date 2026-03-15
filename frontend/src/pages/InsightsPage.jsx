import { useState, useEffect } from 'react'
import { Sparkles, TrendingUp, HelpCircle, RefreshCw, MessageSquare, BarChart2 } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { PageLoader } from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

const typeIcon = t => ({ product_trend: TrendingUp, customer_question: HelpCircle, sales_recommendation: BarChart2, business_recommendation: Sparkles }[t] || Sparkles)
const typeColor = t => ({ product_trend: 'text-orange-500 bg-orange-50', customer_question: 'text-blue-500 bg-blue-50', sales_recommendation: 'text-green-500 bg-green-50', business_recommendation: 'text-purple-500 bg-purple-50' }[t] || 'text-gray-500 bg-gray-50')
const typeLabel = t => ({ product_trend: 'Tren Produk', customer_question: 'Pertanyaan Pelanggan', sales_recommendation: 'Rekomendasi Penjualan', business_recommendation: 'Rekomendasi Bisnis' }[t] || t)

export default function InsightsPage() {
  const [insights, setInsights]     = useState([])
  const [keywords, setKeywords]     = useState([])
  const [questions, setQuestions]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [tab, setTab]               = useState('insights')

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const [ins, kw, q] = await Promise.all([
        api.get('/insights'),
        api.get('/insights/keywords'),
        api.get('/insights/questions'),
      ])
      setInsights(ins.data.data)
      setKeywords(kw.data.data)
      setQuestions(q.data.data)
    } catch { toast.error('Gagal memuat insights') }
    finally { setLoading(false) }
  }

  const refresh = async () => {
    setRefreshing(true)
    try {
      await api.post('/insights/refresh')
      await load()
      toast.success('Insight AI berhasil diperbarui! 🚀')
    } catch { toast.error('Gagal generate insight') }
    finally { setRefreshing(false) }
  }

  const maxFreq = keywords.length ? Math.max(...keywords.map(k => k.frequency)) : 1

  if (loading) return <PageLoader />

  const TABS = [
    { key: 'insights', label: 'Rekomendasi AI', icon: Sparkles },
    { key: 'keywords', label: 'Kata Kunci', icon: TrendingUp },
    { key: 'questions', label: 'Pertanyaan', icon: MessageSquare },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Insight AI</h1>
          <p className="text-sm text-gray-500 mt-0.5">Analisis bisnis cerdas bertenaga AI</p>
        </div>
        <button onClick={refresh} disabled={refreshing}
          className="btn-primary flex items-center gap-2">
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Menganalisis...' : 'Perbarui Insight'}
        </button>
      </div>

      {/* AI banner */}
      <div className="rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 p-5 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Sparkles size={24} className="text-yellow-300" />
          </div>
          <div>
            <h2 className="font-bold text-lg">SmartUMKM AI Analyst</h2>
            <p className="text-purple-200 text-sm">Menganalisis data chat, penjualan, dan pertanyaan pelanggan secara otomatis setiap hari</p>
          </div>
        </div>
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

      {/* Insights Tab */}
      {tab === 'insights' && (
        <div className="space-y-4">
          {insights.length === 0 ? (
            <div className="card">
              <EmptyState icon={Sparkles} title="Belum ada insight"
                subtitle="Klik 'Perbarui Insight' untuk menganalisis data bisnis Anda"
                action={<button onClick={refresh} className="btn-primary">Generate Insight Sekarang</button>}
              />
            </div>
          ) : insights.map((ins, i) => {
            const Icon = typeIcon(ins.insight_type)
            const colors = typeColor(ins.insight_type)
            return (
              <div key={ins.id} className="card p-5 animate-fade-up" style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${colors}`}>
                    <Icon size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${colors}`}>
                        {typeLabel(ins.insight_type)}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(ins.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-900 mb-1.5">{ins.title}</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">{ins.content}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Keywords Tab */}
      {tab === 'keywords' && (
        <div className="card p-5 space-y-4">
          <h2 className="font-bold text-gray-900">Kata Kunci Terpopuler dari Chat</h2>
          {keywords.length === 0 ? (
            <EmptyState icon={TrendingUp} title="Belum ada data" subtitle="Data akan muncul setelah ada chat dari pelanggan" />
          ) : keywords.map((k, i) => (
            <div key={i} className="animate-fade-up" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-semibold text-gray-800 capitalize">"{k.keyword}"</span>
                <span className="text-sm font-bold text-primary-600">{k.frequency}x</span>
              </div>
              <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full transition-all duration-700"
                  style={{ width: `${Math.round((k.frequency / maxFreq) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Questions Tab */}
      {tab === 'questions' && (
        <div className="card p-5">
          <h2 className="font-bold text-gray-900 mb-4">Pertanyaan Terbaru Pelanggan</h2>
          {questions.length === 0 ? (
            <EmptyState icon={MessageSquare} title="Belum ada pertanyaan" subtitle="Pertanyaan dari pelanggan akan muncul di sini" />
          ) : (
            <div className="space-y-2">
              {questions.map((q, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl animate-fade-up" style={{ animationDelay: `${i * 0.04}s` }}>
                  <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                    <HelpCircle size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800">{q.message}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(q.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

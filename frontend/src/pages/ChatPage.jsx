import { useState, useEffect, useRef } from 'react'
import { Send, Search, Bot, User, Shield, RefreshCw, MessageSquare, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import EmptyState from '../components/ui/EmptyState'
import { PageLoader } from '../components/ui/Spinner'

const timeAgo = d => {
  if (!d) return ''
  const diff = Math.floor((Date.now() - new Date(d)) / 60000)
  if (diff < 1) return 'Baru saja'
  if (diff < 60) return `${diff} mnt lalu`
  if (diff < 1440) return `${Math.floor(diff / 60)} jam lalu`
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

const formatTime = d => d ? new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''

const statusColor = s => ({ bot: 'badge-blue', human: 'badge-green', closed: 'badge-gray' }[s] || 'badge-gray')
const statusLabel = s => ({ bot: '🤖 Bot', human: '👤 Admin', closed: '✅ Selesai' }[s] || s)

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
    </div>
  )
}

export default function ChatPage() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [selected, setSelected]           = useState(null)
  const [messages, setMessages]           = useState([])
  const [text, setText]                   = useState('')
  const [search, setSearch]               = useState('')
  const [loading, setLoading]             = useState(true)
  const [sending, setSending]             = useState(false)
  const [suggestions, setSuggestions]     = useState([])
  const bottomRef = useRef(null)

  useEffect(() => { loadConversations() }, [])
  useEffect(() => { if (selected) loadMessages(selected.id) }, [selected])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const loadConversations = async () => {
    try {
      const { data } = await api.get('/chat/conversations')
      setConversations(data.data)
    } catch { toast.error('Gagal memuat chat') }
    finally { setLoading(false) }
  }

  const loadMessages = async (id) => {
    try {
      const { data } = await api.get(`/chat/messages/${id}`)
      setMessages(data.data)
      if (data.data.length > 0) {
        const lastMsg = data.data[data.data.length - 1]
        if (lastMsg.sender_type === 'customer') loadSuggestions(lastMsg.message)
      }
    } catch { toast.error('Gagal memuat pesan') }
  }

  const loadSuggestions = async (message) => {
    try {
      const { data } = await api.post('/insights/suggest-products', { message })
      setSuggestions(data.data || [])
    } catch { setSuggestions([]) }
  }

  const sendMessage = async (e) => {
    e?.preventDefault()
    if (!text.trim() || !selected || sending) return
    setSending(true)
    const optimistic = { id: Date.now(), sender_type: 'admin', message: text, created_at: new Date().toISOString() }
    setMessages(m => [...m, optimistic])
    const msgText = text
    setText('')
    try {
      await api.post('/chat/send', { conversation_id: selected.id, message: msgText, sender_type: 'admin' })
      await api.put(`/chat/conversations/${selected.id}/status`, { status: 'human' })
      await loadConversations()
    } catch { toast.error('Gagal mengirim pesan') }
    finally { setSending(false) }
  }

  const setStatus = async (status) => {
    try {
      await api.put(`/chat/conversations/${selected.id}/status`, { status })
      setSelected(s => ({ ...s, status }))
      await loadConversations()
      toast.success(`Status diubah ke ${statusLabel(status)}`)
    } catch { toast.error('Gagal update status') }
  }

  const filtered = conversations.filter(c =>
    c.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.last_message?.toLowerCase().includes(search.toLowerCase())
  )

  const senderIcon = type => ({
    customer: <User size={14} className="text-gray-500" />,
    bot:      <Bot size={14} className="text-primary-600" />,
    admin:    <Shield size={14} className="text-blue-600" />
  }[type])

  const bubbleClass = type => ({
    customer: 'bubble-customer self-start',
    bot:      'bubble-bot self-start',
    admin:    'bubble-admin self-end'
  }[type] || 'bubble-customer self-start')

  if (loading) return <PageLoader />

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4 max-w-7xl mx-auto">
      {/* Conversation List */}
      <div className="w-72 flex-shrink-0 card flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900 mb-3">Chat Pelanggan</h2>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Cari pelanggan..." className="input pl-9 py-2 text-sm" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {filtered.length === 0 && (
            <EmptyState icon={MessageSquare} title="Belum ada chat" subtitle="Chat pelanggan akan muncul di sini" />
          )}
          {filtered.map(c => (
            <button key={c.id} onClick={() => { setSelected(c); setSuggestions([]) }}
              className={`w-full text-left p-3.5 hover:bg-gray-50 transition-colors
                ${selected?.id === c.id ? 'bg-primary-50 border-r-2 border-primary-500' : ''}`}>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {c.customer_name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="text-sm font-semibold text-gray-800 truncate">{c.customer_name}</p>
                    <span className="text-xs text-gray-400 ml-1 flex-shrink-0">{timeAgo(c.last_message_time)}</span>
                  </div>
                  <p className="text-xs text-gray-400 truncate mb-1">{c.last_message || '...'}</p>
                  <span className={statusColor(c.status) + ' text-xs'}>{statusLabel(c.status)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="p-3 border-t border-gray-100">
          <button onClick={loadConversations} className="w-full btn-secondary text-sm flex items-center justify-center gap-2 py-2">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Chat Window */}
      {!selected ? (
        <div className="flex-1 card flex items-center justify-center">
          <EmptyState icon={MessageSquare} title="Pilih percakapan"
            subtitle="Klik salah satu chat di sebelah kiri untuk mulai membalas" />
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          {/* Chat Header */}
          <div className="card px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center font-bold">
                {selected.customer_name?.[0]?.toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-gray-900 text-sm">{selected.customer_name}</p>
                <p className="text-xs text-gray-400">{selected.customer_phone || 'Pelanggan'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={statusColor(selected.status)}>{statusLabel(selected.status)}</span>
              {selected.status !== 'closed' && (
                <button onClick={() => setStatus('closed')}
                  className="text-xs btn-secondary py-1 px-3">Tutup Chat</button>
              )}
              {selected.status === 'bot' && (
                <button onClick={() => setStatus('human')}
                  className="text-xs btn-primary py-1 px-3">Ambil Alih</button>
              )}
            </div>
          </div>

          <div className="flex gap-3 flex-1 min-h-0">
            {/* Messages */}
            <div className="card flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map(m => (
                  <div key={m.id} className={`flex flex-col max-w-[78%] ${m.sender_type === 'admin' ? 'ml-auto items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1 mb-1">
                      {senderIcon(m.sender_type)}
                      <span className="text-xs text-gray-400">
                        {m.sender_type === 'customer' ? selected.customer_name : m.sender_type === 'bot' ? 'SmartBot' : 'Admin'}
                      </span>
                      <span className="text-xs text-gray-300">· {formatTime(m.created_at)}</span>
                    </div>
                    <div className={`px-4 py-2.5 text-sm leading-relaxed ${bubbleClass(m.sender_type)}`}>
                      {m.message}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="p-3 border-t border-gray-100">
                <form onSubmit={sendMessage} className="flex gap-2">
                  <input value={text} onChange={e => setText(e.target.value)}
                    placeholder="Ketik pesan sebagai admin..."
                    className="input flex-1 py-2.5 text-sm"
                    disabled={selected.status === 'closed'}
                  />
                  <button type="submit" disabled={!text.trim() || sending || selected.status === 'closed'}
                    className="btn-primary px-4 flex items-center gap-2">
                    <Send size={16} />
                  </button>
                </form>
                {selected.status === 'closed' && (
                  <p className="text-xs text-gray-400 mt-1.5 text-center">Chat sudah ditutup</p>
                )}
              </div>
            </div>

            {/* Product Suggestion Panel */}
            {suggestions.length > 0 && (
              <div className="w-56 card p-4 flex-shrink-0 overflow-y-auto">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles size={15} className="text-primary-500" />
                  <p className="text-xs font-bold text-gray-700">Saran Produk AI</p>
                </div>
                <div className="space-y-2">
                  {suggestions.map(p => (
                    <div key={p.id} className="p-2.5 bg-gray-50 rounded-xl">
                      <p className="text-xs font-semibold text-gray-800">{p.name}</p>
                      <p className="text-xs text-primary-600 font-medium mt-0.5">
                        Rp{Number(p.price).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-3">Produk yang relevan dengan pesan pelanggan</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

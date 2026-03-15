import { useState } from 'react'
import { Bell, Menu, Search, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function Topbar({ onMenuToggle }) {
  const { user } = useAuth()
  const [search, setSearch] = useState('')

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center px-4 gap-3 sticky top-0 z-20 shadow-sm">
      {/* Hamburger (mobile) */}
      <button onClick={onMenuToggle}
        className="lg:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-600">
        <Menu size={20} />
      </button>

      {/* Search */}
      <div className="flex-1 max-w-sm relative hidden sm:block">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Cari produk, chat..."
          className="input pl-9 py-2 text-sm h-9"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex-1" />

      {/* Notifications */}
      <button className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-600">
        <Bell size={20} />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
      </button>

      {/* User */}
      <div className="flex items-center gap-2.5 pl-2 border-l border-gray-100">
        <div className="w-8 h-8 bg-primary-500 rounded-xl flex items-center justify-center text-white font-bold text-sm">
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </div>
        <div className="hidden sm:block">
          <p className="text-xs font-semibold text-gray-800 leading-tight">{user?.name}</p>
          <p className="text-xs text-gray-400 leading-tight">Pemilik Toko</p>
        </div>
      </div>
    </header>
  )
}

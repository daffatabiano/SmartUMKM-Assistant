import { TrendingUp, TrendingDown } from 'lucide-react'

export default function StatCard({ title, value, icon: Icon, iconColor = 'text-primary-500', iconBg = 'bg-primary-50', trend, trendLabel, prefix = '', suffix = '' }) {
  return (
    <div className="card p-5 hover:shadow-cardHover transition-shadow duration-200 animate-fade-up">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-gray-500 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900 truncate">
            {prefix}{typeof value === 'number' ? value.toLocaleString('id-ID') : value}{suffix}
          </p>
          {trendLabel && (
            <div className="flex items-center gap-1 mt-1">
              {trend >= 0
                ? <TrendingUp size={12} className="text-green-500" />
                : <TrendingDown size={12} className="text-red-500" />
              }
              <span className={`text-xs font-medium ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {trendLabel}
              </span>
            </div>
          )}
        </div>
        <div className={`w-11 h-11 ${iconBg} ${iconColor} rounded-xl flex items-center justify-center flex-shrink-0`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

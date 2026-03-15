export default function Spinner({ size = 6, className = '' }) {
  return (
    <div className={`w-${size} h-${size} border-2 border-primary-500 border-t-transparent rounded-full animate-spin ${className}`} />
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="flex flex-col items-center gap-3">
        <Spinner size={8} />
        <p className="text-sm text-gray-400">Memuat data...</p>
      </div>
    </div>
  )
}

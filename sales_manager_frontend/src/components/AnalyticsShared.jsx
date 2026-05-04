import { TrendingUp, TrendingDown, AlertCircle, Inbox, RefreshCw } from 'lucide-react'

const BADGE_COLORS = {
  amber:  'bg-amber-100 text-amber-700',
  teal:   'bg-teal-100 text-teal-700',
  red:    'bg-red-100 text-red-700',
  blue:   'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
}

export function KpiCard({ label, value, sub, trend, badge, badgeColor = 'amber' }) {
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-500 uppercase tracking-wide">{label}</span>
        {badge && (
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${BADGE_COLORS[badgeColor] || BADGE_COLORS.amber}`}>
            {badge}
          </span>
        )}
      </div>
      <div className="text-2xl font-semibold text-gray-900">{value}</div>
      <div className="flex items-center gap-2 mt-1">
        {sub && <span className="text-xs text-gray-400">{sub}</span>}
        {trend != null && trend !== 0 && (
          <span className={`flex items-center gap-0.5 text-xs font-medium ${trend > 0 ? 'text-green-600' : 'text-red-500'}`}>
            {trend > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  )
}

export function ChartCard({ title, subtitle, children, height = 280, actions }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 min-w-0">
      <div className="flex items-start justify-between mb-1">
        <div>
          <div className="text-sm font-medium text-gray-800">{title}</div>
          {subtitle && <div className="text-xs text-gray-400 mb-3">{subtitle}</div>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div className="min-w-0" style={{ height, minHeight: height }}>{children}</div>
    </div>
  )
}

export function LoadingSkeleton({ type = 'card' }) {
  if (type === 'kpi-row') {
    return (
      <div className="grid grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-gray-50 rounded-lg p-4 animate-pulse">
            <div className="h-3 w-20 bg-gray-200 rounded mb-3" />
            <div className="h-7 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-3 w-16 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 animate-pulse">
      <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
      <div className="h-3 w-48 bg-gray-200 rounded mb-4" />
      <div className="h-52 bg-gray-100 rounded" />
    </div>
  )
}

export function EmptyState({ message = 'No data available for the selected period.' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
      <Inbox size={40} strokeWidth={1.5} />
      <p className="mt-3 text-sm">{message}</p>
    </div>
  )
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
      <AlertCircle size={40} strokeWidth={1.5} className="text-red-400" />
      <p className="mt-3 text-sm text-red-500">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 flex items-center gap-1.5 text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors"
        >
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  )
}

export function formatINR(amount) {
  if (amount == null) return '₹0'
  return Number(amount).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
}

export function formatPct(value) {
  if (value == null) return '0.0%'
  return Number(value).toFixed(1) + '%'
}

export function SectionLabel({ children }) {
  return <div className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">{children}</div>
}

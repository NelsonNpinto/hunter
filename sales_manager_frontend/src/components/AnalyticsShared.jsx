import { TrendingUp, TrendingDown, AlertCircle, Inbox, RefreshCw } from 'lucide-react'

export function KpiCard({ label, value, sub, trend, icon: Icon, iconColor = 'text-amber-500' }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">{label}</span>
        {Icon && <Icon size={16} className={iconColor} />}
      </div>
      <div className="text-2xl font-bold text-slate-900 tracking-tight">{value}</div>
      <div className="flex items-center gap-2 mt-1.5">
        {sub && <span className="text-[11px] text-slate-400">{sub}</span>}
        {trend != null && trend !== 0 && (
          <span className={`flex items-center gap-0.5 text-[11px] font-semibold ${trend > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {trend > 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  )
}

export function ChartCard({ title, subtitle, children, height = 280, actions, className = '' }) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm min-w-0 ${className}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200/80 p-4 animate-pulse">
            <div className="h-2.5 w-16 bg-slate-100 rounded mb-3" />
            <div className="h-6 w-20 bg-slate-100 rounded mb-2" />
            <div className="h-2.5 w-12 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-5 animate-pulse shadow-sm">
      <div className="h-4 w-28 bg-slate-100 rounded mb-2" />
      <div className="h-3 w-40 bg-slate-100 rounded mb-4" />
      <div className="h-48 bg-slate-50 rounded-lg" />
    </div>
  )
}

export function EmptyState({ message = 'No data available for the selected period.' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
      <Inbox size={36} strokeWidth={1.5} />
      <p className="mt-2 text-xs">{message}</p>
    </div>
  )
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
      <AlertCircle size={36} strokeWidth={1.5} className="text-red-400" />
      <p className="mt-2 text-xs text-red-500">{message}</p>
      {onRetry && (
        <button onClick={onRetry}
          className="mt-2 flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors">
          <RefreshCw size={12} /> Retry
        </button>
      )}
    </div>
  )
}

export function formatINR(amount) {
  if (amount == null || isNaN(amount)) return '₹0'
  const num = Number(amount)
  if (num >= 10000000) return '₹' + (num / 10000000).toFixed(1) + ' Cr'
  if (num >= 100000) return '₹' + (num / 100000).toFixed(1) + ' L'
  if (num >= 1000) return '₹' + (num / 1000).toFixed(1) + 'K'
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

export function formatINRFull(amount) {
  if (amount == null) return '₹0'
  return Number(amount).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
}

export function formatPct(value) {
  if (value == null) return '0%'
  return Number(value).toFixed(1) + '%'
}

export function formatNum(value) {
  if (value == null) return '0'
  const num = Number(value)
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
  return num.toLocaleString()
}

export function SectionLabel({ children }) {
  return <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">{children}</div>
}

export const CHART_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#6366f1']
export const STATUS_COLORS = {
  APPROVED: '#10b981', REJECTED: '#ef4444', SUBMITTED: '#3b82f6',
  PENDING_APPROVAL: '#f59e0b', DRAFT: '#94a3b8', REWORK: '#8b5cf6',
}

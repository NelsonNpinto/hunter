import { useState, useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useOrdersAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR, formatPct,
} from '../../components/AnalyticsShared'

const STATUS_COLORS = {
  DRAFT: '#9ca3af',
  SUBMITTED: '#f59e0b',
  APPROVED: '#22c55e',
  REJECTED: '#ef4444',
  PENDING_APPROVAL: '#f59e0b',
  REWORK: '#8b5cf6',
}
const PIE_COLORS = ['#f59e0b', '#22c55e', '#ef4444', '#9ca3af', '#8b5cf6', '#06b6d4']

function INRTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-gray-700 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <b>{formatINR(p.value)}</b>
        </p>
      ))}
    </div>
  )
}

export default function OrdersAnalytics({ filters }) {
  const { summary, trend, byStatus, composition, discountLeakage, paymentRisk } = useOrdersAnalytics(filters)
  const [riskSort, setRiskSort] = useState('desc')

  const isLoading = summary.isLoading
  const s = summary.data || {}

  const approvalRate = s.submitted_count > 0
    ? ((s.approved_count / s.submitted_count) * 100).toFixed(1) + '%'
    : '0.0%'

  const sortedLeakage = useMemo(() => {
    const d = discountLeakage.data || []
    return [...d].sort((a, b) => b.discount_amount - a.discount_amount).slice(0, 10)
  }, [discountLeakage.data])

  const sortedRisk = useMemo(() => {
    const d = paymentRisk.data || []
    return [...d].sort((a, b) =>
      riskSort === 'desc' ? b.days_overdue - a.days_overdue : a.days_overdue - b.days_overdue
    )
  }, [paymentRisk.data, riskSort])

  const statusData = byStatus.data || []
  const trendData = trend.data || []
  const compData = composition.data || []

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton type="kpi-row" />
        <div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div>
      </div>
    )
  }

  if (summary.isError) {
    return <ErrorState message={summary.error?.message} onRetry={summary.refetch} />
  }

  return (
    <div className="space-y-5">
      {/* KPI Row */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Total Order Value" value={formatINR(s.total_amount)} />
        <KpiCard label="Approval Rate" value={approvalRate} />
        <KpiCard label="Avg Order Value" value={formatINR(s.aov)} />
        <KpiCard
          label="Pending Approvals"
          value={s.pending_count || 0}
          badge={s.pending_count > 10 ? 'High' : undefined}
          badgeColor="red"
        />
      </div>

      {/* Charts */}
      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        {/* 1. Revenue Trend */}
        <ChartCard title="Revenue Trend" subtitle="Daily order value over time">
          {trendData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip content={<INRTooltip />} />
                <Line type="monotone" dataKey="total_amount" stroke="#f59e0b" strokeWidth={2} dot={false} name="Revenue" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Orders by Status */}
        <ChartCard title="Orders by Status" subtitle="Distribution across statuses">
          {statusData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Count">
                  {statusData.map((e) => (
                    <Cell key={e.status} fill={STATUS_COLORS[e.status] || '#9ca3af'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 3. Order Value Composition */}
        <ChartCard title="Order Value Composition" subtitle="Gold / Diamond / Making split">
          {compData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={compData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<INRTooltip />} />
                    <Bar dataKey="gold" stackId="a" fill="#fbbf24" name="Gold" />
                    <Bar dataKey="diamond" stackId="a" fill="#818cf8" name="Diamond" />
                    <Bar dataKey="making" stackId="a" fill="#34d399" name="Making" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 pt-2 justify-center">
                {[{ label: 'Gold', color: '#fbbf24' }, { label: 'Diamond', color: '#818cf8' }, { label: 'Making', color: '#34d399' }].map((l) => (
                  <span key={l.label} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: l.color }} />
                    {l.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 4. Discount Leakage */}
        <ChartCard title="Discount Leakage" subtitle="Top 10 customers by discount given" height={320}>
          {sortedLeakage.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sortedLeakage} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="customer_name" type="category" tick={{ fontSize: 11, fill: '#9ca3af' }} width={110} axisLine={false} tickLine={false} />
                <Tooltip content={<INRTooltip />} />
                <Bar dataKey="subtotal" fill="#d1d5db" name="Subtotal" />
                <Bar dataKey="discount_amount" fill="#ef4444" name="Discount" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 5. Payment Risk Table */}
        <ChartCard title="Payment Risk" subtitle="Orders with overdue payments" height={320}>
          {sortedRisk.length === 0 ? <EmptyState /> : (
            <div className="overflow-auto h-full">
              <table className="w-full text-sm divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Order ID</th>
                    <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Customer</th>
                    <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Balance Due</th>
                    <th
                      className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2 cursor-pointer select-none hover:text-gray-700"
                      onClick={() => setRiskSort((s) => (s === 'desc' ? 'asc' : 'desc'))}
                    >
                      Days Overdue {riskSort === 'desc' ? '▼' : '▲'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {sortedRisk.map((r) => (
                    <tr key={r.so_id} className={r.days_overdue > 0 ? 'bg-red-50' : ''}>
                      <td className="px-3 py-2 font-medium text-gray-700">{r.so_id}</td>
                      <td className="px-3 py-2 text-gray-600">{r.customer_name}</td>
                      <td className="px-3 py-2 text-right font-medium">{formatINR(r.balance_due)}</td>
                      <td className="px-3 py-2 text-right font-semibold text-red-600">{r.days_overdue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>

        {/* 6. Order Type Donut */}
        <ChartCard title="Order Status Distribution" subtitle="Proportion by status">
          {statusData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {statusData.map((e, i) => (
                        <Cell key={e.status} fill={STATUS_COLORS[e.status] || PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, name) => [v, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {statusData.map((e, i) => {
                  const total = statusData.reduce((s, x) => s + x.count, 0)
                  const pct = total > 0 ? ((e.count / total) * 100).toFixed(1) : 0
                  return (
                    <span key={e.status} className="flex items-center gap-1.5 text-xs text-gray-600">
                      <span className="w-3 h-3 rounded-sm inline-block" style={{ background: STATUS_COLORS[e.status] || PIE_COLORS[i] }} />
                      {e.status} ({pct}%)
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

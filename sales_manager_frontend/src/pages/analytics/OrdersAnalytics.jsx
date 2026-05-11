import { useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useOrdersAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR,
} from '../../components/AnalyticsShared'

const STATUS_COLORS = {
  DRAFT: '#c8c8c8',
  SUBMITTED: '#f59e0b',
  APPROVED: '#22c55e',
  REJECTED: '#ef4444',
  PENDING_APPROVAL: '#f59e0b',
  REWORK: '#8b5cf6',
}

const PIE_COLORS = ['#f59e0b', '#22c55e', '#ef4444', '#c8c8c8', '#8b5cf6', '#06b6d4']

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
  const { summary, trend, byStatus, composition, discountLeakage, topCustomers, approvalTime } = useOrdersAnalytics(filters)

  const isLoading = summary.isLoading
  const s = summary.data || {}

  const totalProcessed = (s.approved_count || 0) + (s.rejected_count || 0) + (s.pending_count || 0)
  const approvalRate = totalProcessed > 0
    ? `${(((s.approved_count || 0) / totalProcessed) * 100).toFixed(1)}%`
    : '0.0%'

  const sortedLeakage = useMemo(() => {
    const data = discountLeakage.data || []
    return [...data].sort((a, b) => b.discount_amount - a.discount_amount).slice(0, 10)
  }, [discountLeakage.data])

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

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Revenue Trend" subtitle="Daily order value over time">
          {trendData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<INRTooltip />} />
                <Line type="monotone" dataKey="total_amount" stroke="#f59e0b" strokeWidth={2} dot={false} name="Revenue" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Orders by Status" subtitle="Distribution across statuses">
          {statusData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Count">
                  {statusData.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#c8c8c8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Order Value Composition" subtitle="Gold / Diamond / Making split">
          {compData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={compData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<INRTooltip />} />
                    <Bar dataKey="gold" stackId="a" fill="#fbbf24" name="Gold" />
                    <Bar dataKey="diamond" stackId="a" fill="#818cf8" name="Diamond" />
                    <Bar dataKey="making" stackId="a" fill="#34d399" name="Making" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 pt-2 justify-center">
                {[{ label: 'Gold', color: '#fbbf24' }, { label: 'Diamond', color: '#818cf8' }, { label: 'Making', color: '#34d399' }].map((item) => (
                  <span key={item.label} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: item.color }} />
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Discount Leakage" subtitle="Top 10 customers by discount given" height={320}>
          {sortedLeakage.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sortedLeakage} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="customer_name" type="category" tick={{ fontSize: 11, fill: '#c8c8c8' }} width={110} axisLine={false} tickLine={false} />
                <Tooltip content={<INRTooltip />} />
                <Bar dataKey="subtotal" fill="#d1d5db" name="Subtotal" />
                <Bar dataKey="discount_amount" fill="#ef4444" name="Discount" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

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
                      {statusData.map((entry, index) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [value, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {statusData.map((entry, index) => {
                  const total = statusData.reduce((sum, item) => sum + item.count, 0)
                  const pct = total > 0 ? ((entry.count / total) * 100).toFixed(1) : 0
                  return (
                    <span key={entry.status} className="flex items-center gap-1.5 text-xs text-gray-600">
                      <span className="w-3 h-3 rounded-sm inline-block" style={{ background: STATUS_COLORS[entry.status] || PIE_COLORS[index] }} />
                      {entry.status} ({pct}%)
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 6. Top Customers by Order Value */}
        <ChartCard title="Top Customers by Order Value" subtitle="Highest generating customers">
          {!topCustomers.data || topCustomers.data.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCustomers.data} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="customer_name" width={100} tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<INRTooltip />} />
                <Bar dataKey="total_value" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Order Value" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 7. Approval Time Distribution */}
        <ChartCard title="Approval Time Distribution" subtitle="How long orders wait before approval">
          {(() => {
            const at = approvalTime.data || {}
            const dist = at.distribution || []
            if (!dist.length) return <EmptyState />
            return (
              <div className="h-full flex flex-col gap-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Avg Time', value: `${at.avg_approval_hours ?? 0}h`, color: '#f59e0b' },
                    { label: 'Fastest', value: `${at.min_approval_hours ?? 0}h`, color: '#22c55e' },
                    { label: 'Slowest', value: `${at.max_approval_hours ?? 0}h`, color: '#ef4444' },
                  ].map(m => (
                    <div key={m.label} className="text-center p-2.5 rounded-xl" style={{ background: '#f9fafb', border: '1px solid #e5e7eb' }}>
                      <div className="text-[11px] text-gray-500 mb-1">{m.label}</div>
                      <div className="text-[20px] font-extrabold" style={{ color: m.color }}>{m.value}</div>
                    </div>
                  ))}
                </div>
                <div className="flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dist}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                      <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="count" name="Orders" radius={[4, 4, 0, 0]}>
                        {dist.map((_, i) => (
                          <Cell key={i} fill={i === 0 ? '#22c55e' : i === 1 ? '#f59e0b' : i === 2 ? '#f97316' : '#ef4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )
          })()}
        </ChartCard>
      </div>
    </div>
  )
}

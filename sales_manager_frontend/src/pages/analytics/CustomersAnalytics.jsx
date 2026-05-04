import { useMemo } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, ComposedChart, Line,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ZAxis,
} from 'recharts'
import { useCustomersAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR, formatPct,
} from '../../components/AnalyticsShared'

const TIER_COLORS = { Standard: '#fde68a', Premium: '#f59e0b', VIP: '#b45309' }
const TIER_PALETTE = ['#fde68a', '#f59e0b', '#b45309', '#6b7280']

function CreditTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0]?.payload
  if (!d) return null
  const util = d.credit_limit > 0 ? ((d.outstanding / d.credit_limit) * 100).toFixed(1) : 0
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-gray-700">{d.customer_name}</p>
      <p>Credit Limit: {formatINR(d.credit_limit)}</p>
      <p>Outstanding: {formatINR(d.outstanding)}</p>
      <p>Utilisation: {util}%</p>
    </div>
  )
}

export default function CustomersAnalytics({ filters }) {
  const { summary, byType, creditHealth, acquisition, top10, byPriceTier } = useCustomersAnalytics(filters)

  const s = summary.data || {}
  const typeData = byType.data || []
  const creditData = creditHealth.data || []
  const acqData = acquisition.data || []
  const topData = top10.data || []
  const tierData = byPriceTier.data || []

  const maxRevenue = useMemo(() => {
    if (!topData.length) return 1
    return Math.max(...topData.map((t) => t.total_revenue || 0), 1)
  }, [topData])

  const coloredCredit = useMemo(() =>
    creditData.map((c) => ({
      ...c,
      fill: c.credit_limit > 0 && c.outstanding / c.credit_limit > 0.8 ? '#ef4444' : '#22c55e',
    })),
  [creditData])

  if (summary.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (summary.isError) return <ErrorState message={summary.error?.message} onRetry={summary.refetch} />

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Active Customers" value={s.active_count || 0} />
        <KpiCard label="Avg Outstanding" value={formatINR(s.avg_outstanding)} />
        <KpiCard label="Avg Credit Utilisation" value={formatPct(s.avg_credit_util)} />
        <KpiCard label="New This Period" value={s.new_count || 0} />
      </div>

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        {/* 1. Revenue by Customer Type */}
        <ChartCard title="Revenue by Customer Type" subtitle="Total revenue per type">
          {typeData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="customer_type" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Credit Health Bubble */}
        <ChartCard title="Credit Health" subtitle="Credit limit vs outstanding (bubble = order count)">
          {coloredCredit.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="credit_limit" name="Credit Limit" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="outstanding" name="Outstanding" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <ZAxis dataKey="order_count" range={[40, 400]} name="Orders" />
                <Tooltip content={<CreditTooltip />} />
                <Scatter data={coloredCredit}>
                  {coloredCredit.map((c, i) => (
                    <Cell key={i} fill={c.fill} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 3. Customer Acquisition */}
        <ChartCard title="Customer Acquisition" subtitle="New vs cumulative customers by month">
          {acqData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={acqData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar yAxisId="left" dataKey="new_count" fill="#f59e0b" radius={[4, 4, 0, 0]} name="New" />
                <Line yAxisId="right" type="monotone" dataKey="cumulative" stroke="#6b7280" strokeWidth={2} dot={false} name="Cumulative" />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 4. Price Tier Donut */}
        <ChartCard title="Customers by Price Tier" subtitle="Distribution of customer tiers">
          {tierData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={tierData} dataKey="count" nameKey="price_tier" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3}>
                      {tierData.map((e, i) => (
                        <Cell key={e.price_tier} fill={TIER_COLORS[e.price_tier] || TIER_PALETTE[i % TIER_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, name) => [v, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {tierData.map((e, i) => (
                  <span key={e.price_tier} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: TIER_COLORS[e.price_tier] || TIER_PALETTE[i] }} />
                    {e.price_tier} ({formatPct(e.share_pct)})
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* 5. Top 10 Customers Table */}
      <ChartCard title="Top 10 Customers" subtitle="Ranked by total revenue" height={380}>
        {topData.length === 0 ? <EmptyState /> : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Rank</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Customer</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Revenue</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Orders</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {topData.map((c, i) => (
                  <tr key={c.customer_name} className="hover:bg-amber-50 transition-colors">
                    <td className="px-3 py-2 font-semibold text-gray-500">#{i + 1}</td>
                    <td className="px-3 py-2 font-medium text-gray-700">{c.customer_name}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-20 h-1 bg-gray-100 rounded overflow-hidden">
                          <div className="h-full bg-amber-200 rounded" style={{ width: `${(c.total_revenue / maxRevenue) * 100}%` }} />
                        </div>
                        <span className="font-medium">{formatINR(c.total_revenue)}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center">{c.order_count}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatINR(c.outstanding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  )
}

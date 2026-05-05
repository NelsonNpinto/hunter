import { useMemo } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, ComposedChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useCustomersAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR, formatPct,
} from '../../components/AnalyticsShared'

const TIER_COLORS = { Standard: '#fde68a', Premium: '#f59e0b', VIP: '#b45309' }
const TIER_PALETTE = ['#fde68a', '#f59e0b', '#b45309', '#6b7280']

export default function CustomersAnalytics({ filters }) {
  const { summary, byType, acquisition, top10, byPriceTier } = useCustomersAnalytics(filters)

  const s = summary.data || {}
  const typeData = byType.data || []
  const acqData = acquisition.data || []
  const topData = top10.data || []
  const tierData = byPriceTier.data || []

  const maxRevenue = useMemo(() => {
    if (!topData.length) return 1
    return Math.max(...topData.map((item) => item.total_revenue || 0), 1)
  }, [topData])

  if (summary.isLoading) {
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
        <KpiCard label="Active Customers" value={s.active_count || 0} />
        <KpiCard label="Approved Revenue" value={formatINR(s.approved_revenue)} />
        <KpiCard label="Avg Customer Revenue" value={formatINR(s.avg_customer_revenue)} />
        <KpiCard label="New This Period" value={s.new_count || 0} />
      </div>

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Revenue by Customer Type" subtitle="Total approved revenue per type">
          {typeData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="customer_type" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatINR(value)} />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Top Customers by Revenue" subtitle="Highest approved order value by customer">
          {topData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="customer_name" type="category" tick={{ fontSize: 11, fill: '#9ca3af' }} width={120} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatINR(value)} />
                <Bar dataKey="total_revenue" fill="#d97706" radius={[0, 4, 4, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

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

        <ChartCard title="Customers by Price Tier" subtitle="Distribution of customer tiers">
          {tierData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={tierData} dataKey="count" nameKey="price_tier" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3}>
                      {tierData.map((entry, index) => (
                        <Cell key={entry.price_tier} fill={TIER_COLORS[entry.price_tier] || TIER_PALETTE[index % TIER_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [value, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {tierData.map((entry, index) => (
                  <span key={entry.price_tier} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: TIER_COLORS[entry.price_tier] || TIER_PALETTE[index] }} />
                    {entry.price_tier} ({formatPct(entry.share_pct)})
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Top 10 Customers" subtitle="Ranked by approved order revenue" height={380}>
        {topData.length === 0 ? <EmptyState /> : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Rank</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Customer</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Revenue</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Orders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {topData.map((customer, index) => (
                  <tr key={customer.customer_name} className="hover:bg-amber-50 transition-colors">
                    <td className="px-3 py-2 font-semibold text-gray-500">#{index + 1}</td>
                    <td className="px-3 py-2 font-medium text-gray-700">{customer.customer_name}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-20 h-1 bg-gray-100 rounded overflow-hidden">
                          <div className="h-full bg-amber-200 rounded" style={{ width: `${(customer.total_revenue / maxRevenue) * 100}%` }} />
                        </div>
                        <span className="font-medium">{formatINR(customer.total_revenue)}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center">{customer.order_count}</td>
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

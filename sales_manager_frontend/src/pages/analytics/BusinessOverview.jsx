import { useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useBusinessOverview } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct,
} from '../../components/AnalyticsShared'

const STATUS_COLORS = {
  APPROVED: '#22c55e',
  PENDING_APPROVAL: '#f59e0b',
  SUBMITTED: '#818cf8',
  REJECTED: '#ef4444',
  REWORK: '#c8c8c8',
}

const TERRITORY_COLORS = ['#f59e0b', '#818cf8', '#22c55e', '#ef4444', '#06b6d4', '#a78bfa', '#f97316', '#a3a3a3']

export default function BusinessOverview({ filters }) {
  const { kpis, revenueTrend, orderPipeline, topPerformers, approvalBottlenecks, revenueByTerritory } = useBusinessOverview(filters)

  const k = kpis.data || {}
  const trendData = revenueTrend.data || []
  const pipelineData = orderPipeline.data || []
  const performersData = topPerformers.data || []
  const bottlenecksData = approvalBottlenecks.data || []
  const territoryData = revenueByTerritory.data || []

  const revenueChange = useMemo(() => {
    if (trendData.length < 2) return 0
    const last = trendData[trendData.length - 1]?.revenue || 0
    const prev = trendData[trendData.length - 2]?.revenue || 1
    return ((last - prev) / prev) * 100
  }, [trendData])

  const avgOrderValue = useMemo(() => {
    if (!k.total_orders || !k.total_revenue) return 0
    return k.total_revenue / k.total_orders
  }, [k])

  if (kpis.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (kpis.isError) return <ErrorState message={kpis.error?.message} onRetry={kpis.refetch} />

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard 
          label="Total Revenue" 
          value={formatINR(k.total_revenue)} 
          trend={revenueChange}
          trendLabel={`${revenueChange > 0 ? '+' : ''}${revenueChange.toFixed(1)}% vs prev period`}
        />
        <KpiCard 
          label="Total Orders" 
          value={k.total_orders || 0}
          sub={`Avg: ${formatINR(avgOrderValue)}`}
        />
        <KpiCard 
          label="Avg Margin" 
          value={formatPct(k.avg_margin)}
          badge={k.avg_margin > 15 ? 'Healthy' : k.avg_margin > 10 ? 'Fair' : 'Low'}
          badgeColor={k.avg_margin > 15 ? 'green' : k.avg_margin > 10 ? 'amber' : 'red'}
        />
        <KpiCard 
          label="Pending Approvals" 
          value={k.pending_approvals || 0}
          badge={k.pending_approvals > 10 ? 'High' : undefined}
          badgeColor="red"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Revenue Trend */}
        <ChartCard title="Revenue Trend" subtitle="Daily revenue over selected period">
          {trendData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Line type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} dot={false} name="Revenue" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Order Pipeline */}
        <ChartCard title="Order Pipeline" subtitle="Orders by status">
          {pipelineData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => v} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Orders">
                  {pipelineData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status] || '#c8c8c8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Top Performers */}
        <ChartCard title="Top Performers" subtitle="Top 10 hunters by revenue" height={Math.max(280, performersData.length * 32)}>
          {performersData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performersData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="hunter_name" type="category" tick={{ fontSize: 11, fill: '#c8c8c8' }} width={120} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Revenue by Territory */}
        <ChartCard title="Revenue by Territory" subtitle="Territory contribution">
          {territoryData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={territoryData} 
                      dataKey="revenue" 
                      nameKey="territory_name" 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={60} 
                      outerRadius={90} 
                      paddingAngle={2}
                    >
                      {territoryData.map((_, i) => <Cell key={i} fill={TERRITORY_COLORS[i % TERRITORY_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {territoryData.slice(0, 6).map((t, i) => (
                  <span key={t.territory_id} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: TERRITORY_COLORS[i % TERRITORY_COLORS.length] }} />
                    {t.territory_name} — {formatINR(t.revenue)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Approval Bottlenecks Table */}
      <ChartCard title="Approval Bottlenecks" subtitle="Orders pending approval for >3 days" height={360}>
        {bottlenecksData.length === 0 ? (
          <EmptyState message="No pending approvals" icon={CheckCircle2} />
        ) : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Order ID</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Customer</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Hunter</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Amount</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Days Pending</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {bottlenecksData.map((order) => (
                  <tr key={order.so_id} className={order.days_pending > 7 ? 'bg-red-50' : order.days_pending > 5 ? 'bg-amber-50' : ''}>
                    <td className="px-3 py-2 font-mono text-xs text-gray-600">{order.so_id}</td>
                    <td className="px-3 py-2 font-medium text-gray-700">{order.customer_name}</td>
                    <td className="px-3 py-2 text-gray-600">{order.hunter_name}</td>
                    <td className="px-3 py-2 text-right font-semibold">{formatINR(order.total_amount)}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        order.days_pending > 7 ? 'bg-red-100 text-red-700' : 
                        order.days_pending > 5 ? 'bg-amber-100 text-amber-700' : 
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {order.days_pending > 5 && <AlertCircle size={12} />}
                        {order.days_pending}d
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                        {order.status}
                      </span>
                    </td>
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

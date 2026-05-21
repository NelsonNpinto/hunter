import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { DollarSign, ShoppingCart, Target, Clock } from 'lucide-react'
import { useOverview } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct, CHART_COLORS, STATUS_COLORS,
} from '../../components/AnalyticsShared'

export default function OverviewTab({ filters }) {
  const { kpis, revenueTrend, orderPipeline, topHunters, revenueByTerritory } = useOverview(filters)

  const k = kpis.data || {}
  const trendData = revenueTrend.data || []
  const pipelineData = orderPipeline.data || []
  const hunterData = topHunters.data || []
  const territoryData = revenueByTerritory.data || []

  if (kpis.isLoading) return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  if (kpis.isError) return <ErrorState message={kpis.error?.message} onRetry={kpis.refetch} />

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiCard label="Total Revenue" value={formatINR(k.total_revenue)} icon={DollarSign} iconColor="text-emerald-500" />
        <KpiCard label="Approved Orders" value={k.approved_orders || 0} icon={ShoppingCart} iconColor="text-blue-500" />
        <KpiCard label="Avg Order Value" value={formatINR(k.avg_order_value)} sub="per order" />
        <KpiCard label="Conversion Rate" value={formatPct(k.conversion_rate)} icon={Target} iconColor="text-violet-500" />
        <KpiCard label="Pending Approvals" value={k.pending_approvals || 0} icon={Clock} iconColor="text-amber-500" />
      </div>

      {/* Revenue Trend + Order Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="Revenue Trend" subtitle="Daily approved order revenue" className="lg:col-span-2" height={260}>
          {trendData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => formatINR(v)} width={55} />
                <Tooltip
                  contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }}
                  formatter={(v) => ['₹' + Number(v).toLocaleString('en-IN'), 'Revenue']}
                  labelFormatter={(l) => l}
                />
                <Area type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Order Pipeline" subtitle="Orders by status" height={260}>
          {pipelineData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pipelineData} dataKey="count" nameKey="status" cx="50%" cy="50%"
                  innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {pipelineData.map((entry, i) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v, name) => [v, name]} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Top Hunters + Revenue by Territory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Top Hunters" subtitle="By revenue in period" height={220}>
          {hunterData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hunterData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => formatINR(v)} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#475569' }} width={90} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v) => ['₹' + Number(v).toLocaleString('en-IN'), 'Revenue']} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Revenue by Territory" subtitle="Geographic distribution" height={220}>
          {territoryData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={territoryData.slice(0, 8)} margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => formatINR(v)} width={55} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v) => ['₹' + Number(v).toLocaleString('en-IN'), 'Revenue']} />
                <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

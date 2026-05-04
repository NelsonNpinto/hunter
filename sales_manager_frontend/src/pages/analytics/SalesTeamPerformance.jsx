import { useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell,
} from 'recharts'
import { Users } from 'lucide-react'
import { useSalesTeamPerformance } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct,
} from '../../components/AnalyticsShared'

const HUNTER_COLORS = ['#f59e0b', '#818cf8', '#22c55e', '#ef4444', '#06b6d4', '#a78bfa', '#f97316', '#6b7280']
const FUNNEL_COLORS = ['#818cf8', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe']

export default function SalesTeamPerformance({ filters }) {
  const { kpis, hunterRankings, hunterWorkload, activityMetrics, conversionFunnel, territoryCoverage, leadVelocity } = useSalesTeamPerformance(filters)

  const k = kpis.data || {}
  const rankingsData = hunterRankings.data || []
  const workloadData = hunterWorkload.data || []
  const activityData = activityMetrics.data || []
  const funnelData = conversionFunnel.data || []
  const coverageData = territoryCoverage.data || []
  const velocityData = leadVelocity.data || []

  const avgConversionRate = useMemo(() => {
    if (!k.total_leads || k.total_leads === 0) return 0
    return ((k.converted_leads || 0) / k.total_leads) * 100
  }, [k])

  const teamUtilization = useMemo(() => {
    if (!k.total_capacity || k.total_capacity === 0) return 0
    return ((k.active_leads || 0) / k.total_capacity) * 100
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
          label="Active Hunters" 
          value={k.active_hunters || 0}
          sub={`Total capacity: ${k.total_capacity || 0}`}
        />
        <KpiCard 
          label="Team Utilization" 
          value={formatPct(teamUtilization)}
          badge={teamUtilization > 90 ? 'Overloaded' : teamUtilization > 70 ? 'Optimal' : 'Underutilized'}
          badgeColor={teamUtilization > 90 ? 'red' : teamUtilization > 70 ? 'green' : 'amber'}
        />
        <KpiCard 
          label="Avg Conversion Rate" 
          value={formatPct(avgConversionRate)}
          badge={avgConversionRate > 20 ? 'Excellent' : avgConversionRate > 10 ? 'Good' : 'Needs Improvement'}
          badgeColor={avgConversionRate > 20 ? 'green' : avgConversionRate > 10 ? 'amber' : 'red'}
        />
        <KpiCard 
          label="Total Visits" 
          value={k.total_visits || 0}
          sub={`Avg: ${k.active_hunters > 0 ? Math.round((k.total_visits || 0) / k.active_hunters) : 0} per hunter`}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Hunter Rankings */}
        <ChartCard title="Hunter Rankings" subtitle="Top 10 by revenue" height={Math.max(280, rankingsData.length * 32)}>
          {rankingsData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rankingsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="hunter_name" type="category" tick={{ fontSize: 11, fill: '#9ca3af' }} width={100} axisLine={false} tickLine={false} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const data = payload[0].payload
                    return (
                      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-xs">
                        <p className="font-semibold text-gray-900 mb-1">{data.hunter_name}</p>
                        <p className="text-gray-600">Revenue: {formatINR(data.revenue)}</p>
                        <p className="text-gray-600">Orders: {data.order_count}</p>
                        <p className="text-gray-600">Conversion: {Number(data.conversion_rate || 0).toFixed(1)}%</p>
                        <p className="text-gray-600">Visits: {data.visit_count}</p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="revenue" radius={[0, 4, 4, 0]} name="Revenue">
                  {rankingsData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={HUNTER_COLORS[index % HUNTER_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Hunter Workload Distribution */}
        <ChartCard title="Workload Distribution" subtitle="Active leads vs capacity">
          {workloadData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="hunter_name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="active_leads" fill="#818cf8" radius={[4, 4, 0, 0]} name="Active Leads" />
                <Bar dataKey="capacity" fill="#e5e7eb" radius={[4, 4, 0, 0]} name="Capacity" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Activity Metrics Trend */}
        <ChartCard title="Activity Metrics" subtitle="Visits and orders over time">
          {activityData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line yAxisId="left" type="monotone" dataKey="visits" stroke="#818cf8" strokeWidth={2} dot={false} name="Visits" />
                <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#22c55e" strokeWidth={2} dot={false} name="Orders" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Conversion Funnel */}
        <ChartCard title="Lead Conversion Funnel" subtitle="From lead to customer">
          {funnelData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="stage" type="category" tick={{ fontSize: 11, fill: '#9ca3af' }} width={120} axisLine={false} tickLine={false} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const data = payload[0].payload
                    return (
                      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-xs">
                        <p className="font-semibold text-gray-900 mb-1">{data.stage}</p>
                        <p className="text-gray-600">Count: {data.count}</p>
                        <p className="text-gray-600">Conversion: {Number(data.conversion_rate || 0).toFixed(1)}%</p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Count">
                  {funnelData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Territory Coverage */}
        <ChartCard title="Territory Coverage" subtitle="Visit frequency by territory">
          {coverageData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coverageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="territory_name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="visit_count" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Visits" />
                <Bar dataKey="days_since_last_visit" fill="#ef4444" radius={[4, 4, 0, 0]} name="Days Since Last Visit" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Lead Velocity */}
        <ChartCard title="Lead Velocity" subtitle="Lead creation vs conversion speed">
          {velocityData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={velocityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line yAxisId="left" type="monotone" dataKey="leads_created" stroke="#818cf8" strokeWidth={2} dot={false} name="Leads Created" />
                <Line yAxisId="left" type="monotone" dataKey="leads_converted" stroke="#22c55e" strokeWidth={2} dot={false} name="Leads Converted" />
                <Line yAxisId="right" type="monotone" dataKey="avg_conversion_days" stroke="#f59e0b" strokeWidth={2} dot={false} name="Avg Days to Convert" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Hunter Performance Comparison Table */}
      <ChartCard title="Hunter Performance Comparison" subtitle="Detailed metrics for all hunters" height={360}>
        {rankingsData.length === 0 ? (
          <EmptyState message="No hunter data available" icon={Users} />
        ) : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Hunter</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Revenue</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Orders</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Visits</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Conversion %</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Workload</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Avg Order Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rankingsData.map((hunter, idx) => {
                  const conversionRate = Number(hunter.conversion_rate || 0)
                  const activeLeads = Number(hunter.active_leads || 0)
                  const capacity = Number(hunter.capacity || 0)
                  const revenue = Number(hunter.revenue || 0)
                  const orderCount = Number(hunter.order_count || 0)
                  const workloadPct = capacity > 0 ? (activeLeads / capacity) * 100 : 0
                  const aov = orderCount > 0 ? revenue / orderCount : 0
                  
                  return (
                    <tr key={hunter.hunter_id} className={idx < 3 ? 'bg-amber-50' : ''}>
                      <td className="px-3 py-2 font-medium text-gray-700">
                        {idx < 3 && <span className="text-amber-500 mr-2">★</span>}
                        {hunter.hunter_name}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-900">{formatINR(revenue)}</td>
                      <td className="px-3 py-2 text-center text-gray-700">{orderCount}</td>
                      <td className="px-3 py-2 text-center text-gray-700">{hunter.visit_count || 0}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`font-semibold ${
                          conversionRate > 20 ? 'text-green-600' : 
                          conversionRate > 10 ? 'text-amber-600' : 
                          'text-red-600'
                        }`}>
                          {conversionRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          workloadPct > 90 ? 'bg-red-100 text-red-700' : 
                          workloadPct > 70 ? 'bg-green-100 text-green-700' : 
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {workloadPct.toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-gray-700">{formatINR(aov)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  )
}

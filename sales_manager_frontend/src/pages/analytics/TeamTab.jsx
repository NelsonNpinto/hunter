import {
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Users, MapPin, Activity, Target } from 'lucide-react'
import { useTeamPerformance } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct, CHART_COLORS,
} from '../../components/AnalyticsShared'

export default function TeamTab({ filters }) {
  const { kpis, hunterRankings, workload, activityTrend, territoryPerf, conversionByHunter } = useTeamPerformance(filters)

  const k = kpis.data || {}
  const rankings = hunterRankings.data || []
  const workloadData = workload.data || []
  const activityData = activityTrend.data || []
  const territories = territoryPerf.data || []
  const convData = conversionByHunter.data || []

  if (kpis.isLoading) return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><LoadingSkeleton /><LoadingSkeleton /></div>
  if (kpis.isError) return <ErrorState message={kpis.error?.message} onRetry={kpis.refetch} />

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Active Hunters" value={k.active_hunters || 0} icon={Users} iconColor="text-blue-500" />
        <KpiCard label="Avg Load" value={formatPct(k.avg_load_pct)} icon={Activity} iconColor="text-amber-500" />
        <KpiCard label="Total Visits" value={k.total_visits || 0} icon={MapPin} iconColor="text-emerald-500" />
        <KpiCard label="Active Leads" value={k.total_active_leads || 0} icon={Target} iconColor="text-violet-500" />
      </div>

      {/* Hunter Rankings Table */}
      <ChartCard title="Hunter Rankings" subtitle="Performance leaderboard" height={320}>
        {rankings.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto h-full">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 pr-3">#</th>
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 pr-3">Hunter</th>
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 pr-3 text-right">Revenue</th>
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 pr-3 text-right">Orders</th>
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 pr-3 text-right">Visits</th>
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 pr-3 text-right">Conv %</th>
                  <th className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider py-2 text-right">Load</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((h, i) => (
                  <tr key={h.hunter_id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 pr-3 text-xs text-slate-400">{i + 1}</td>
                    <td className="py-2 pr-3 text-xs font-medium text-slate-800">{h.name}</td>
                    <td className="py-2 pr-3 text-xs text-right text-slate-700">{formatINR(h.revenue)}</td>
                    <td className="py-2 pr-3 text-xs text-right text-slate-600">{h.order_count}</td>
                    <td className="py-2 pr-3 text-xs text-right text-slate-600">{h.visit_count}</td>
                    <td className="py-2 pr-3 text-xs text-right">
                      <span className={h.conversion_rate > 20 ? 'text-emerald-600 font-medium' : 'text-slate-500'}>
                        {formatPct(h.conversion_rate)}
                      </span>
                    </td>
                    <td className="py-2 text-xs text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <div className="w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full" style={{
                            width: `${Math.min(100, h.load_pct || 0)}%`,
                            background: (h.load_pct || 0) > 80 ? '#ef4444' : (h.load_pct || 0) > 60 ? '#f59e0b' : '#10b981'
                          }} />
                        </div>
                        <span className="text-[10px] text-slate-400 w-7">{Math.round(h.load_pct || 0)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>

      {/* Activity Trend + Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Visit Activity Trend" subtitle="Weekly visits & active hunters" height={220}>
          {activityData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} width={30} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Area type="monotone" dataKey="visits" stroke="#3b82f6" strokeWidth={2} fill="url(#visitGrad)" name="Visits" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Hunter Workload" subtitle="Current lead capacity" height={220}>
          {workloadData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#475569' }} width={80} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="active_leads" fill="#3b82f6" name="Active" radius={[0, 3, 3, 0]} barSize={12} />
                <Bar dataKey="capacity" fill="#e2e8f0" name="Capacity" radius={[0, 3, 3, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Territory Performance + Conversion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Territory Performance" subtitle="Revenue & visits by territory" height={240}>
          {territories.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={territories.slice(0, 8)} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} interval={0} angle={-15} textAnchor="end" height={45} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => formatINR(v)} width={50} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v, name) => [name === 'revenue' ? '₹' + Number(v).toLocaleString('en-IN') : v, name]} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="revenue" fill="#10b981" name="Revenue" radius={[3, 3, 0, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Conversion by Hunter" subtitle="Lead-to-customer rate" height={240}>
          {convData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={convData.slice(0, 10)} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} domain={[0, 100]} unit="%" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#475569' }} width={80} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v) => [formatPct(v), 'Conversion']} />
                <Bar dataKey="conversion_rate" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

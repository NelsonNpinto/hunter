import { useState, useMemo } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, ComposedChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useLeadsAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatPct,
} from '../../components/AnalyticsShared'

const STAGE_BG = ['bg-amber-200', 'bg-amber-300', 'bg-amber-400', 'bg-amber-500']
const SOURCE_COLORS = ['#f59e0b', '#818cf8', '#22c55e', '#ef4444', '#06b6d4', '#a78bfa', '#f97316']
const AGING_COLORS = { bucket_0_7: '#22c55e', bucket_7_30: '#f59e0b', bucket_30_60: '#f97316', bucket_60_plus: '#ef4444' }

export default function LeadsAnalytics({ filters }) {
  const { summary, funnel, aging, bySource, trend, stalled } = useLeadsAnalytics(filters)
  const [stalledSort, setStalledSort] = useState('desc')

  const s = summary.data || {}
  const funnelData = funnel.data || []
  const agingData = aging.data || []
  const sourceData = bySource.data || []
  const trendData = trend.data || []
  const stalledData = useMemo(() => {
    const d = stalled.data || []
    return [...d].sort((a, b) =>
      stalledSort === 'desc' ? (b.days_inactive || 0) - (a.days_inactive || 0) : (a.days_inactive || 0) - (b.days_inactive || 0)
    )
  }, [stalled.data, stalledSort])

  // Funnel widths
  const maxCount = useMemo(() => Math.max(...funnelData.map((f) => f.count || 0), 1), [funnelData])

  if (summary.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (summary.isError) return <ErrorState message={summary.error?.message} onRetry={summary.refetch} />

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Total Active Leads" value={s.active_count || 0} />
        <KpiCard label="Conversion Rate" value={formatPct(s.conversion_rate)} />
        <KpiCard label="Unassigned Leads" value={s.unassigned_count || 0} badge={s.unassigned_count > 0 ? 'Action' : undefined} badgeColor="red" />
        <KpiCard label="Avg Lead Age" value={`${s.avg_age_days || 0}d`} />
      </div>

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        {/* 1. Pipeline Funnel (custom JSX) */}
        <ChartCard title="Pipeline Funnel" subtitle="Lead progression through stages" height={320}>
          {funnelData.length === 0 ? <EmptyState /> : (
            <div className="flex flex-col items-center justify-center h-full gap-1">
              {funnelData.map((stage, i) => {
                const widthPct = Math.max(20, (stage.count / maxCount) * 100)
                const dropPct = i > 0 && funnelData[i - 1].count > 0
                  ? (((funnelData[i - 1].count - stage.count) / funnelData[i - 1].count) * 100).toFixed(1)
                  : null
                return (
                  <div key={stage.stage} className="w-full flex flex-col items-center">
                    {dropPct !== null && (
                      <div className="text-[10px] text-red-400 font-medium mb-0.5">↓ {dropPct}% drop-off</div>
                    )}
                    <div
                      className={`${STAGE_BG[i % STAGE_BG.length]} rounded-lg py-2.5 px-4 text-center transition-all`}
                      style={{ width: `${widthPct}%` }}
                    >
                      <div className="text-xs font-semibold text-amber-900">{stage.stage}</div>
                      <div className="text-lg font-bold text-amber-900">{stage.count}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ChartCard>

        {/* 2. Lead Aging by Stage */}
        <ChartCard title="Lead Aging by Stage" subtitle="Age distribution per stage">
          {agingData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="bucket_0_7" stackId="a" fill={AGING_COLORS.bucket_0_7} name="0-7 days" />
                <Bar dataKey="bucket_7_30" stackId="a" fill={AGING_COLORS.bucket_7_30} name="7-30 days" />
                <Bar dataKey="bucket_30_60" stackId="a" fill={AGING_COLORS.bucket_30_60} name="30-60 days" />
                <Bar dataKey="bucket_60_plus" stackId="a" fill={AGING_COLORS.bucket_60_plus} name="60+ days" radius={[4, 4, 0, 0]} />
                <Legend iconSize={10} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 3. Lead Source Donut */}
        <ChartCard title="Lead Source Distribution" subtitle="Source with conversion rate">
          {sourceData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sourceData} dataKey="count" nameKey="source" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {sourceData.map((_, i) => <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, name) => [v, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {sourceData.map((s, i) => (
                  <span key={s.source} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: SOURCE_COLORS[i % SOURCE_COLORS.length] }} />
                    {s.source} ({s.count}) — {formatPct(s.conversion_rate)} conv.
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 4. Lead Creation vs Conversion Trend */}
        <ChartCard title="Creation vs Conversion" subtitle="Weekly new leads vs converted">
          {trendData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar yAxisId="left" dataKey="new_count" fill="#f59e0b" radius={[4, 4, 0, 0]} name="New Leads" />
                <Line yAxisId="right" type="monotone" dataKey="converted_count" stroke="#22c55e" strokeWidth={2} dot={false} name="Converted" />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* 5. Stalled Leads Table */}
      <ChartCard title="Stalled Leads" subtitle="Leads with no recent activity" height={380}>
        {stalledData.length === 0 ? <EmptyState /> : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Party Name</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Hunter</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Stage</th>
                  <th
                    className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2 cursor-pointer hover:text-gray-700"
                    onClick={() => setStalledSort((s) => s === 'desc' ? 'asc' : 'desc')}
                  >
                    Days Inactive {stalledSort === 'desc' ? '▼' : '▲'}
                  </th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Next Follow-up</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stalledData.map((r) => (
                  <tr key={r.party_id} className={r.days_inactive > 30 ? 'bg-red-50' : ''}>
                    <td className="px-3 py-2 font-medium text-gray-700">{r.party_name}</td>
                    <td className="px-3 py-2 text-gray-600">{r.hunter_name || '—'}</td>
                    <td className="px-3 py-2">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">{r.stage}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-red-600">{r.days_inactive ?? '—'}</td>
                    <td className="px-3 py-2 text-gray-500">{r.next_followup_date || '—'}</td>
                    <td className="px-3 py-2 text-center">
                      <button
                        onClick={() => window.alert('Reassign: ' + r.party_id)}
                        className="text-xs font-medium text-amber-600 hover:text-amber-700 px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 transition-colors"
                      >
                        Reassign
                      </button>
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

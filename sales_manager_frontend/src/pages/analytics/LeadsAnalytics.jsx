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

const APPLE_BLUE = '#ef9121'
const PARCHMENT = '#f5f5f7'
const INK = '#1d1d1f'
const INK_MUTED = '#7a7a7a'
const HAIRLINE = '#e0e0e0'

const STAGE_COLORS = ['#0ea5e9', '#ef9121', '#6366f1', '#8b5cf6']
const SOURCE_COLORS = ['#ef9121', '#6366f1', '#22c55e', '#0ea5e9', '#06b6d4', '#8b5cf6', '#10b981']
const AGING_COLORS = { bucket_0_7: '#22c55e', bucket_7_30: '#0ea5e9', bucket_30_60: '#f59e0b', bucket_60_plus: '#ef4444' }

export default function LeadsAnalytics({ filters }) {
  const { summary, funnel, aging, bySource, trend, stalled, byHunter, interestCats } = useLeadsAnalytics(filters)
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
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard label="Total Active Leads" value={s.active_count || 0} />
        <KpiCard label="Conversion Rate" value={formatPct(s.conversion_rate)} />
        <KpiCard label="Unassigned Leads" value={s.unassigned_count || 0} badge={s.unassigned_count > 0 ? 'Action' : undefined} badgeColor="red" />
        <KpiCard label="Avg Lead Age" value={`${s.avg_age_days || 0}d`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {/* 1. Pipeline Funnel (custom JSX) */}
        <ChartCard title="Pipeline Funnel" subtitle="Lead progression through stages" height={420}>
          {funnelData.length === 0 ? <EmptyState /> : (
            <div className="flex flex-col items-center justify-start h-full gap-1.5 sm:gap-2 px-2 sm:px-0 py-6 overflow-y-auto">
              {funnelData.map((stage, i) => {
                const widthPct = Math.max(25, (stage.count / maxCount) * 100)
                const dropPct = i > 0 && funnelData[i - 1].count > 0
                  ? (((funnelData[i - 1].count - stage.count) / funnelData[i - 1].count) * 100).toFixed(1)
                  : null
                return (
                  <div key={stage.stage} className="w-full flex flex-col items-center">
                    {dropPct !== null && (
                      <div className="text-[10px] sm:text-[11px] font-medium mb-0.5 sm:mb-1" style={{ color: '#ef4444' }}>↓ {dropPct}% drop-off</div>
                    )}
                    <div
                      className="rounded-[8px] sm:rounded-[11px] py-2 sm:py-3 px-3 sm:px-5 text-center transition-all"
                      style={{ width: `${widthPct}%`, background: STAGE_COLORS[i % STAGE_COLORS.length] }}
                    >
                      <div className="text-[11px] sm:text-[12px] font-semibold text-white tracking-[-0.12px]">{stage.stage}</div>
                      <div className="text-[20px] sm:text-[24px] font-semibold text-white" style={{ lineHeight: 1.2 }}>{stage.count}</div>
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
              <BarChart data={agingData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={HAIRLINE} vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: INK_MUTED }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 10, fill: INK_MUTED }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '11px', border: `1px solid ${HAIRLINE}`, fontSize: '11px' }} />
                <Bar dataKey="bucket_0_7" stackId="a" fill={AGING_COLORS.bucket_0_7} name="0-7d" />
                <Bar dataKey="bucket_7_30" stackId="a" fill={AGING_COLORS.bucket_7_30} name="7-30d" />
                <Bar dataKey="bucket_30_60" stackId="a" fill={AGING_COLORS.bucket_30_60} name="30-60d" />
                <Bar dataKey="bucket_60_plus" stackId="a" fill={AGING_COLORS.bucket_60_plus} name="60+d" radius={[6, 6, 0, 0]} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: '10px' }} />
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
                    <Pie data={sourceData} dataKey="count" nameKey="source" cx="50%" cy="50%" innerRadius="45%" outerRadius="70%" paddingAngle={2}>
                      {sourceData.map((_, i) => <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '11px', border: `1px solid ${HAIRLINE}`, fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-2 sm:pt-3 justify-center px-2">
                {sourceData.map((s, i) => (
                  <span key={s.source} className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[12px] tracking-[-0.12px]" style={{ color: INK_MUTED }}>
                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[3px] inline-block flex-shrink-0" style={{ background: SOURCE_COLORS[i % SOURCE_COLORS.length] }} />
                    <span className="whitespace-nowrap">{s.source} ({s.count}) — {formatPct(s.conversion_rate)}</span>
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
              <ComposedChart data={trendData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={HAIRLINE} vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: INK_MUTED }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" height={60} />
                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: INK_MUTED }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: INK_MUTED }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '11px', border: `1px solid ${HAIRLINE}`, fontSize: '11px' }} />
                <Bar yAxisId="left" dataKey="new_count" fill={APPLE_BLUE} radius={[6, 6, 0, 0]} name="New" />
                <Line yAxisId="right" type="monotone" dataKey="converted_count" stroke="#22c55e" strokeWidth={2} dot={false} name="Conv." />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* 5. Stalled Leads Table */}
      <ChartCard title="Stalled Leads" subtitle="Leads with no recent activity" height={380}>
        {stalledData.length === 0 ? <EmptyState /> : (
          <div className="overflow-x-auto overflow-y-auto h-full -mx-2 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-full text-[12px] sm:text-[14px] tracking-[-0.224px]" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead style={{ background: PARCHMENT, position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr>
                    <th className="text-[11px] sm:text-[12px] font-semibold tracking-[-0.12px] text-left px-2 sm:px-4 py-2 sm:py-3 whitespace-nowrap" style={{ color: INK }}>Party Name</th>
                    <th className="text-[11px] sm:text-[12px] font-semibold tracking-[-0.12px] text-left px-2 sm:px-4 py-2 sm:py-3 whitespace-nowrap hidden sm:table-cell" style={{ color: INK }}>Hunter</th>
                    <th className="text-[11px] sm:text-[12px] font-semibold tracking-[-0.12px] text-left px-2 sm:px-4 py-2 sm:py-3 whitespace-nowrap" style={{ color: INK }}>Stage</th>
                    <th
                      className="text-[11px] sm:text-[12px] font-semibold tracking-[-0.12px] text-right px-2 sm:px-4 py-2 sm:py-3 cursor-pointer transition-colors whitespace-nowrap"
                      style={{ color: INK }}
                      onClick={() => setStalledSort((s) => s === 'desc' ? 'asc' : 'desc')}
                    >
                      Days {stalledSort === 'desc' ? '▼' : '▲'}
                    </th>
                    <th className="text-[11px] sm:text-[12px] font-semibold tracking-[-0.12px] text-left px-2 sm:px-4 py-2 sm:py-3 whitespace-nowrap hidden md:table-cell" style={{ color: INK }}>Next Follow-up</th>
                    <th className="text-[11px] sm:text-[12px] font-semibold tracking-[-0.12px] text-center px-2 sm:px-4 py-2 sm:py-3 whitespace-nowrap" style={{ color: INK }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {stalledData.map((r, idx) => (
                    <tr key={r.party_id} style={{ borderTop: `1px solid ${HAIRLINE}`, background: r.days_inactive > 30 ? '#fef2f2' : 'white' }}>
                      <td className="px-2 sm:px-4 py-2 sm:py-3 font-semibold whitespace-nowrap" style={{ color: INK }}>{r.party_name}</td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3 hidden sm:table-cell whitespace-nowrap" style={{ color: INK_MUTED }}>{r.hunter_name || '—'}</td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3">
                        <span className="text-[10px] sm:text-[12px] font-semibold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full tracking-[-0.12px] whitespace-nowrap" style={{ background: '#e0f2fe', color: '#0369a1' }}>{r.stage}</span>
                      </td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3 text-right font-semibold whitespace-nowrap" style={{ color: r.days_inactive > 30 ? '#dc2626' : INK }}>{r.days_inactive ?? '—'}</td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3 hidden md:table-cell whitespace-nowrap" style={{ color: INK_MUTED }}>{r.next_followup_date || '—'}</td>
                      <td className="px-2 sm:px-4 py-2 sm:py-3 text-center">
                        <button
                          onClick={() => window.alert('Reassign: ' + r.party_id)}
                          className="text-[10px] sm:text-[12px] font-semibold px-2 sm:px-3 py-1 sm:py-1.5 rounded-full transition-all tracking-[-0.12px] active:scale-95 whitespace-nowrap"
                          style={{ background: APPLE_BLUE, color: 'white' }}
                          onMouseEnter={(e) => e.target.style.background = '#db8310'}
                          onMouseLeave={(e) => e.target.style.background = APPLE_BLUE}
                        >
                          Reassign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ChartCard>

      {/* 6. Top Hunters by Leads Assigned */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <ChartCard title="Top Hunters by Leads Assigned" subtitle="Lead count with conversion rate per hunter">
          {(byHunter.data || []).length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byHunter.data || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={HAIRLINE} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: INK_MUTED }} axisLine={false} tickLine={false} />
                <YAxis dataKey="hunter_name" type="category" tick={{ fontSize: 10, fill: INK_MUTED }} width={90} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '11px', border: `1px solid ${HAIRLINE}`, fontSize: '11px' }}
                  formatter={(v, name) => [v, name === 'total_leads' ? 'Total Leads' : name === 'converted_leads' ? 'Converted' : name]}
                />
                <Bar dataKey="total_leads" fill={APPLE_BLUE} name="total_leads" radius={[0, 3, 3, 0]} />
                <Bar dataKey="converted_leads" fill="#22c55e" name="converted_leads" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 7. Interest Category Heatmap */}
        <ChartCard title="Interest Category Breakdown" subtitle="Active leads by interest area">
          {(interestCats.data || []).length === 0 ? <EmptyState /> : (
            <div className="h-full overflow-y-auto">
              {(interestCats.data || []).map((cat, i) => {
                const max = interestCats.data[0]?.count || 1
                const pct = Math.round((cat.count / max) * 100)
                const colors = [APPLE_BLUE, '#6366f1', '#22c55e', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4']
                const color = colors[i % colors.length]
                return (
                  <div key={cat.category} className="mb-2.5">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[12px] font-medium truncate" style={{ color: INK, maxWidth: '60%' }}>{cat.category}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold" style={{ color }}>{cat.count} leads</span>
                        {cat.conversion_rate > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: '#dcfce7', color: '#166534' }}>
                            {cat.conversion_rate}% conv
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: '#f3f4f6' }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

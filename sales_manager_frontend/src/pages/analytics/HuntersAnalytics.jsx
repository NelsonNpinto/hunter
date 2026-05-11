import { useState, useMemo } from 'react'
import {
  BarChart, Bar, Cell, LineChart, Line, RadarChart, Radar,
  PieChart, Pie,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ScatterChart, Scatter, ReferenceLine,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { useHuntersAnalytics, useHunterProfile } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR, formatPct,
} from '../../components/AnalyticsShared'

const RANK_COLORS = { top: '#f59e0b', mid: '#c8c8c8', bottom: '#ef4444' }
const LINE_COLORS = ['#f59e0b', '#b45309', '#d97706', '#c8c8c8', '#a3a3a3']

function bandColor(index, total) {
  const third = Math.ceil(total / 3)
  if (index < third) return RANK_COLORS.top
  if (index < third * 2) return RANK_COLORS.mid
  return RANK_COLORS.bottom
}

export default function HuntersAnalytics({ filters }) {
  const { summary, ranking, workload, activityTrend, visitOutcomes, availability, convByTerritory } = useHuntersAnalytics(filters)
  const [selectedHuntersForTrend, setSelectedHuntersForTrend] = useState([])
  const [hunterA, setHunterA] = useState('')
  const [hunterB, setHunterB] = useState('')

  const profileA = useHunterProfile(hunterA)
  const profileB = useHunterProfile(hunterB)

  const s = summary.data || {}
  const rankData = useMemo(() => {
    const d = ranking.data || []
    return [...d].sort((a, b) => b.revenue - a.revenue)
  }, [ranking.data])

  const workloadData = useMemo(() => {
    return (workload.data || []).map((h) => ({
      ...h,
      name: (h.name || '').slice(0, 12),
      remaining: Math.max(0, (h.capacity || 0) - (h.cur_leads || 0)),
    }))
  }, [workload.data])

  const allHuntersForTrend = useMemo(() => {
    const d = activityTrend.data || []
    const ids = new Set()
    d.forEach((r) => ids.add(r.hunter_id))
    const nameMap = {}
    d.forEach((r) => { nameMap[r.hunter_id] = r.name })
    return [...ids].map((id) => ({ hunter_id: id, name: nameMap[id] }))
  }, [activityTrend.data])

  const trendLines = useMemo(() => {
    const d = activityTrend.data || []
    const selected = selectedHuntersForTrend.length > 0
      ? selectedHuntersForTrend
      : allHuntersForTrend.slice(0, 5).map((h) => h.hunter_id)
    const weeks = [...new Set(d.map((r) => r.week))].sort()
    return weeks.map((w) => {
      const row = { week: w }
      selected.forEach((hid) => {
        const match = d.find((r) => r.week === w && r.hunter_id === hid)
        row[hid] = match ? match.visit_count : 0
      })
      return row
    })
  }, [activityTrend.data, selectedHuntersForTrend, allHuntersForTrend])

  const selectedIds = selectedHuntersForTrend.length > 0
    ? selectedHuntersForTrend
    : allHuntersForTrend.slice(0, 5).map((h) => h.hunter_id)

  const outcomeData = useMemo(() => {
    const d = visitOutcomes.data || []
    return d.map((h) => {
      const total = (h.converted || 0) + (h.followup || 0) + (h.no_outcome || 0)
      if (total === 0) return { ...h, converted: 0, followup: 0, no_outcome: 0 }
      return {
        ...h,
        converted: Math.round((h.converted / total) * 100),
        followup: Math.round((h.followup / total) * 100),
        no_outcome: Math.round((h.no_outcome / total) * 100),
      }
    })
  }, [visitOutcomes.data])

  const radarData = useMemo(() => {
    const a = profileA.data || {}
    const b = profileB.data || {}
    const axes = [
      { key: 'conversion_rate', label: 'Conversion Rate' },
      { key: 'aov', label: 'AOV' },
      { key: 'load_pct', label: 'Load %' },
      { key: 'visit_count', label: 'Visits' },
      { key: 'discount_pct', label: 'Discount %' },
      { key: 'rejection_rate', label: 'Rejection Rate' },
    ]
    const maxVals = {}
    axes.forEach((ax) => {
      maxVals[ax.key] = Math.max(a[ax.key] || 0, b[ax.key] || 0, 1)
    })
    return axes.map((ax) => ({
      subject: ax.label,
      A: maxVals[ax.key] > 0 ? ((a[ax.key] || 0) / maxVals[ax.key]) * 100 : 0,
      B: maxVals[ax.key] > 0 ? ((b[ax.key] || 0) / maxVals[ax.key]) * 100 : 0,
    }))
  }, [profileA.data, profileB.data])

  const scatterData = useMemo(() => rankData.map((h) => ({
    name: h.name,
    conversion_rate: h.conversion_rate || 0,
    aov: h.revenue && h.order_count ? h.revenue / h.order_count : 0,
  })), [rankData])

  const medianX = useMemo(() => {
    const vals = scatterData.map((d) => d.conversion_rate).sort((a, b) => a - b)
    return vals.length ? vals[Math.floor(vals.length / 2)] : 0
  }, [scatterData])

  const medianY = useMemo(() => {
    const vals = scatterData.map((d) => d.aov).sort((a, b) => a - b)
    return vals.length ? vals[Math.floor(vals.length / 2)] : 0
  }, [scatterData])

  const bestConv = useMemo(() => {
    if (!rankData.length) return { name: '—', rate: 0 }
    const best = rankData.reduce((a, b) => (a.conversion_rate || 0) > (b.conversion_rate || 0) ? a : b)
    return { name: best.name, rate: best.conversion_rate }
  }, [rankData])

  if (summary.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (summary.isError) return <ErrorState message={summary.error?.message} onRetry={summary.refetch} />

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Team Avg Load" value={formatPct(s.avg_load_pct)} />
        <KpiCard label="Best Conversion Rate" value={formatPct(bestConv.rate)} sub={bestConv.name} />
        <KpiCard label="Team Total Revenue" value={formatINR(s.total_revenue)} />
        <KpiCard label="Pending Approvals" value={s.pending_approvals || 0} />
      </div>

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        {/* 1. Hunter Revenue Ranking */}
        <ChartCard title="Hunter Revenue Ranking" subtitle="Sorted by revenue descending" height={Math.max(280, rankData.length * 36)}>
          {rankData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rankData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#c8c8c8' }} width={100} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" name="Revenue" radius={[0, 4, 4, 0]}>
                  {rankData.map((_, i) => (
                    <Cell key={i} fill={bandColor(i, rankData.length)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Workload Distribution */}
        <ChartCard title="Workload Distribution" subtitle="Current leads vs remaining capacity">
          {workloadData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <ReferenceLine y={100} stroke="#ef4444" strokeDasharray="4 4" label="Overload" />
                <Bar dataKey="cur_leads" stackId="a" fill="#f59e0b" name="Current Leads" />
                <Bar dataKey="remaining" stackId="a" fill="#f3f4f6" name="Remaining" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 3. Activity Trend */}
        <ChartCard
          title="Activity Trend"
          subtitle="Weekly visit counts per hunter"
          actions={
            <select
              multiple
              value={selectedHuntersForTrend}
              onChange={(e) => {
                const vals = [...e.target.selectedOptions].map((o) => o.value).slice(0, 5)
                setSelectedHuntersForTrend(vals)
              }}
              className="text-xs border border-gray-300 rounded px-2 py-1 max-h-20 overflow-y-auto min-w-[120px]"
            >
              {allHuntersForTrend.map((h) => (
                <option key={h.hunter_id} value={h.hunter_id}>{(h.name || '').slice(0, 15)}</option>
              ))}
            </select>
          }
        >
          {trendLines.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendLines}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                {selectedIds.map((hid, i) => (
                  <Line key={hid} type="monotone" dataKey={hid} stroke={LINE_COLORS[i % LINE_COLORS.length]} strokeWidth={2} dot={false}
                    name={allHuntersForTrend.find((h) => h.hunter_id === hid)?.name || hid} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 4. Visit Outcome Breakdown */}
        <ChartCard title="Visit Outcome Breakdown" subtitle="Stacked to 100% by hunter">
          {outcomeData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outcomeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="converted" stackId="a" fill="#22c55e" name="Converted" />
                <Bar dataKey="followup" stackId="a" fill="#f59e0b" name="Follow-up" />
                <Bar dataKey="no_outcome" stackId="a" fill="#c8c8c8" name="No Outcome" radius={[4, 4, 0, 0]} />
                <Legend iconSize={10} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 5. Hunter Comparison Radar */}
        <ChartCard
          title="Hunter Comparison"
          subtitle="Compare two hunters across key metrics"
          actions={
            <div className="flex gap-2">
              <select value={hunterA} onChange={(e) => setHunterA(e.target.value)} className="text-xs border border-gray-300 rounded px-2 py-1 min-w-[100px]">
                <option value="">Hunter A</option>
                {(ranking.data || []).map((h) => (
                  <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
                ))}
              </select>
              <select value={hunterB} onChange={(e) => setHunterB(e.target.value)} className="text-xs border border-gray-300 rounded px-2 py-1 min-w-[100px]">
                <option value="">Hunter B</option>
                {(ranking.data || []).map((h) => (
                  <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
                ))}
              </select>
            </div>
          }
        >
          {!hunterA && !hunterB ? (
            <EmptyState message="Select two hunters to compare" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#c8c8c8' }} />
                <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
                {hunterA && <Radar name="Hunter A" dataKey="A" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.25} />}
                {hunterB && <Radar name="Hunter B" dataKey="B" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.25} />}
                <Legend iconSize={10} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 6. Conversion vs AOV Scatter */}
        <ChartCard title="Conversion vs AOV" subtitle="Quadrant view per hunter">
          {scatterData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="conversion_rate" name="Conversion Rate" unit="%" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="aov" name="AOV" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <ReferenceLine x={medianX} stroke="#d1d5db" strokeDasharray="4 4" />
                <ReferenceLine y={medianY} stroke="#d1d5db" strokeDasharray="4 4" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v, name) => name === 'AOV' ? formatINR(v) : `${v}%`} />
                <Scatter data={scatterData} fill="#f59e0b" name="Hunters" />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 7. Availability Status Donut */}
        <ChartCard title="Hunter Availability" subtitle="Current field status across the team">
          {(availability.data || []).length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col items-center justify-center gap-4">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={availability.data}
                    dataKey="count"
                    nameKey="status"
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={72}
                    paddingAngle={3}
                  >
                    {(availability.data || []).map((entry, i) => {
                      const statusColor = {
                        AVAILABLE: '#22c55e',
                        ON_FIELD: '#f59e0b',
                        ON_LEAVE: '#94a3b8',
                        INACTIVE: '#ef4444',
                        UNKNOWN: '#c8c8c8',
                      }
                      return <Cell key={i} fill={statusColor[entry.status] || '#c8c8c8'} />
                    })}
                  </Pie>
                  <Tooltip formatter={(v, name) => [v, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-2">
                {(availability.data || []).map((entry, i) => {
                  const statusColor = { AVAILABLE: '#22c55e', ON_FIELD: '#f59e0b', ON_LEAVE: '#94a3b8', INACTIVE: '#ef4444', UNKNOWN: '#c8c8c8' }
                  const color = statusColor[entry.status] || '#c8c8c8'
                  return (
                    <span key={entry.status} className="flex items-center gap-1.5 text-[12px]" style={{ color: '#6b7280' }}>
                      <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: color }} />
                      {entry.status} ({entry.count})
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 8. Conversion Rate by Territory */}
        <ChartCard title="Conversion by Territory" subtitle="Lead-to-customer rate per territory">
          {(convByTerritory.data || []).length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={convByTerritory.data || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} unit="%" domain={[0, 100]} />
                <YAxis dataKey="territory_name" type="category" tick={{ fontSize: 10, fill: '#c8c8c8' }} width={110} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${v}%`, 'Conversion Rate']} />
                <Bar dataKey="conversion_rate" name="Conversion Rate" radius={[0, 4, 4, 0]}>
                  {(convByTerritory.data || []).map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.conversion_rate >= 50 ? '#22c55e' : entry.conversion_rate >= 25 ? '#f59e0b' : '#ef4444'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

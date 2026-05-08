import { useState, useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter, ReferenceLine,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useTerritoriesAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR,
} from '../../components/AnalyticsShared'

const LINE_COLORS = ['#f59e0b', '#818cf8', '#22c55e', '#ef4444', '#06b6d4']

function heatColor(count) {
  if (count >= 5) return 'bg-amber-500 text-white'
  if (count >= 3) return 'bg-amber-300 text-amber-900'
  if (count >= 1) return 'bg-amber-100 text-amber-700'
  return 'bg-gray-100 text-gray-400'
}

export default function TerritoriesAnalytics({ filters }) {
  const { summary, revenue, visitHeatmap, workload, trend } = useTerritoriesAnalytics(filters)
  const [selectedTerritories, setSelectedTerritories] = useState([])

  const s = summary.data || {}
  const revData = revenue.data || []
  const heatData = visitHeatmap.data || []
  const wlData = workload.data || []
  const trendData = trend.data || []

  const avgRevenue = useMemo(() => {
    if (!revData.length) return 0
    return revData.reduce((s, r) => s + (r.revenue || 0), 0) / revData.length
  }, [revData])

  // Build heatmap grid
  const heatGrid = useMemo(() => {
    const weeks = [...new Set(heatData.map((r) => r.week_label))].sort()
    const territories = [...new Set(heatData.map((r) => r.name))]
    const lookup = {}
    heatData.forEach((r) => {
      lookup[`${r.name}|${r.week_label}`] = r.visit_count
    })
    return { weeks, territories, lookup }
  }, [heatData])

  // Trend multi-line data
  const allTerritoryNames = useMemo(() => {
    return [...new Set(trendData.map((r) => r.name))]
  }, [trendData])

  const trendLines = useMemo(() => {
    const selected = selectedTerritories.length > 0
      ? selectedTerritories
      : allTerritoryNames.slice(0, 5)
    const months = [...new Set(trendData.map((r) => r.month))].sort()
    return months.map((m) => {
      const row = { month: m }
      selected.forEach((name) => {
        const match = trendData.find((r) => r.month === m && r.name === name)
        row[name] = match ? match.revenue : 0
      })
      return row
    })
  }, [trendData, selectedTerritories, allTerritoryNames])

  const selectedNames = selectedTerritories.length > 0
    ? selectedTerritories
    : allTerritoryNames.slice(0, 5)

  const scatterPoints = useMemo(() =>
    revData.map((r) => ({
      name: r.name,
      total_stores: r.total_stores || 0,
      revenue: r.revenue || 0,
      aov: r.aov || 0,
    })),
  [revData])

  if (summary.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (summary.isError) return <ErrorState message={summary.error?.message} onRetry={summary.refetch} />

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Total Territories" value={s.total_count || 0} />
        <KpiCard label="Best Territory" value={s.best_territory_name || '—'} />
        <KpiCard label="Avg AOV" value={formatINR(s.avg_aov)} />
        <KpiCard label="Cold Territories" value={s.cold_count || 0} badge={s.cold_count > 0 ? 'Alert' : undefined} badgeColor="red" />
      </div>

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        {/* 1. Territory Revenue Comparison */}
        <ChartCard title="Territory Revenue Comparison" subtitle="With average line">
          {revData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <ReferenceLine y={avgRevenue} stroke="#ef4444" strokeDasharray="4 4" label="Avg" />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Visit Frequency Heatmap */}
        <ChartCard title="Visit Frequency Heatmap" subtitle="Last 8 weeks" height={Math.max(280, heatGrid.territories.length * 36 + 40)}>
          {heatGrid.territories.length === 0 ? <EmptyState /> : (
            <div className="overflow-auto h-full">
              <div className="inline-grid" style={{ gridTemplateColumns: `140px repeat(${heatGrid.weeks.length}, 64px)` }}>
                {/* Header */}
                <div className="text-xs font-medium text-gray-500 px-2 py-1" />
                {heatGrid.weeks.map((w) => (
                  <div key={w} className="text-[10px] font-medium text-gray-500 text-center px-1 py-1">{w}</div>
                ))}
                {/* Rows */}
                {heatGrid.territories.map((t) => (
                  <>
                    <div key={`label-${t}`} className="text-xs text-gray-700 font-medium px-2 py-1.5 truncate">{t}</div>
                    {heatGrid.weeks.map((w) => {
                      const count = heatGrid.lookup[`${t}|${w}`] || 0
                      return (
                        <div
                          key={`${t}|${w}`}
                          className={`text-center text-[11px] font-medium rounded mx-0.5 my-0.5 py-1.5 ${heatColor(count)}`}
                          title={`${t} — ${w}: ${count} visits`}
                        >
                          {count}
                        </div>
                      )
                    })}
                  </>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 3. Hunter Workload per Territory */}
        <ChartCard title="Hunter Workload per Territory" subtitle="Primary + secondary load">
          {wlData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wlData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="primary_load" stackId="a" fill="#f59e0b" name="Primary" />
                <Bar dataKey="secondary_load" stackId="a" fill="#fde68a" name="Secondary" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 4. Revenue Trend by Territory */}
        <ChartCard
          title="Revenue Trend by Territory"
          subtitle="Monthly revenue for selected territories"
          actions={
            <select
              multiple
              value={selectedTerritories}
              onChange={(e) => setSelectedTerritories([...e.target.selectedOptions].map((o) => o.value).slice(0, 5))}
              className="text-xs border border-gray-300 rounded px-2 py-1 max-h-20 overflow-y-auto min-w-[120px]"
            >
              {allTerritoryNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          }
        >
          {trendLines.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendLines}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(v)} />
                {selectedNames.map((name, i) => (
                  <Line key={name} type="monotone" dataKey={name} stroke={LINE_COLORS[i % LINE_COLORS.length]} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 5. Revenue vs Store Count Scatter */}
        <ChartCard title="Revenue vs Store Count" subtitle="Per territory">
          {scatterPoints.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="total_stores" name="Stores" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="revenue" name="Revenue" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v, name) => name === 'Revenue' ? formatINR(v) : v} cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={scatterPoints} fill="#f59e0b" name="Territories" />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

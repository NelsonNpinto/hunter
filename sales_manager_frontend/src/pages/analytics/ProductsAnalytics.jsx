import { useState, useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useProductsAnalytics } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  SectionLabel, formatINR, formatPct,
} from '../../components/AnalyticsShared'

const CAT_COLORS = ['#f59e0b', '#818cf8', '#22c55e', '#ef4444', '#06b6d4', '#a78bfa', '#f97316', '#a3a3a3']

function INRTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-gray-700 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <b>{formatINR(p.value)}</b>
        </p>
      ))}
    </div>
  )
}

export default function ProductsAnalytics({ filters }) {
  const { summary, top15, byCategory, slowMoving, costComposition, karatTrend } = useProductsAnalytics(filters)
  const [slowSort, setSlowSort] = useState({ key: 'days_since_last_order', dir: 'desc' })

  const s = summary.data || {}
  const topData = useMemo(() => {
    const d = top15.data || []
    return [...d].sort((a, b) => b.revenue - a.revenue).map((p) => ({
      ...p,
      short_name: (p.product_name || '').slice(0, 20),
    }))
  }, [top15.data])

  const catData = byCategory.data || []
  const slowData = useMemo(() => {
    const d = slowMoving.data || []
    return [...d].sort((a, b) => {
      const dir = slowSort.dir === 'desc' ? -1 : 1
      const aVal = a[slowSort.key] ?? 0
      const bVal = b[slowSort.key] ?? 0
      return aVal > bVal ? -dir : dir
    })
  }, [slowMoving.data, slowSort])

  const costData = useMemo(() => {
    const d = costComposition.data || []
    return d.slice(0, 8).map((p) => ({ ...p, short_name: (p.product_name || '').slice(0, 18) }))
  }, [costComposition.data])

  const kData = karatTrend.data || []

  const scatterData = useMemo(() => {
    return (top15.data || []).map((p) => ({
      product_name: p.product_name,
      category: p.category,
      selling_price: p.revenue && p.qty ? p.revenue / p.qty : 0,
      qty: p.qty || 0,
    }))
  }, [top15.data])

  function toggleSlowSort(key) {
    setSlowSort((prev) => ({
      key,
      dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc',
    }))
  }

  function rowBg(days) {
    if (days >= 90) return 'bg-red-50'
    if (days >= 60) return 'bg-orange-50'
    if (days >= 30) return 'bg-amber-50'
    return ''
  }

  if (summary.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (summary.isError) return <ErrorState message={summary.error?.message} onRetry={summary.refetch} />

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Top SKU" value={s.top_sku_name || '—'} sub={formatINR(s.top_sku_revenue)} />
        <KpiCard label="Slow-Moving Count" value={s.slow_moving_count || 0} />
        <KpiCard label="Avg Margin Realisation" value={formatPct(s.avg_margin_pct)} />
        <KpiCard label="Active Categories" value={s.active_categories || 0} />
      </div>

      <SectionLabel>Charts</SectionLabel>
      <div className="grid grid-cols-2 gap-4">
        {/* 1. Top 15 Products */}
        <ChartCard title="Top 15 Products" subtitle="By revenue descending" height={Math.max(280, topData.length * 28)}>
          {topData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="short_name" type="category" tick={{ fontSize: 10, fill: '#c8c8c8' }} width={130} axisLine={false} tickLine={false} />
                <Tooltip content={<INRTooltip />} />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Revenue by Category */}
        <ChartCard title="Revenue by Category" subtitle="Donut chart with legend">
          {catData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={catData} dataKey="revenue" nameKey="category" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3}>
                      {catData.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center">
                {catData.map((c, i) => (
                  <span key={c.category} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />
                    {c.category} — {formatINR(c.revenue)} ({formatPct(c.share_pct)})
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 3. Cost Composition */}
        <ChartCard title="Cost Composition" subtitle="Gold / Diamond / Making for top 8 products">
          {costData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex flex-col">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={costData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="short_name" tick={{ fontSize: 10, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                    <Tooltip content={<INRTooltip />} />
                    <Bar dataKey="gold_amt" stackId="a" fill="#fbbf24" name="Gold" />
                    <Bar dataKey="diamond_amt" stackId="a" fill="#818cf8" name="Diamond" />
                    <Bar dataKey="making_amt" stackId="a" fill="#2dd4bf" name="Making" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 pt-2 justify-center">
                {[{ l: 'Gold', c: '#fbbf24' }, { l: 'Diamond', c: '#818cf8' }, { l: 'Making', c: '#2dd4bf' }].map((x) => (
                  <span key={x.l} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className="w-3 h-3 rounded-sm inline-block" style={{ background: x.c }} /> {x.l}
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        {/* 4. Karat Preference Trend */}
        <ChartCard title="Karat Preference Trend" subtitle="Monthly karat distribution">
          {kData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={kData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="kt_18" stroke="#f59e0b" strokeWidth={2} dot={false} name="18K" />
                <Line type="monotone" dataKey="kt_22" stroke="#a3a3a3" strokeWidth={2} dot={false} name="22K" />
                <Line type="monotone" dataKey="kt_14" stroke="#a78bfa" strokeWidth={2} dot={false} name="14K" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 5. Price vs Volume Scatter */}
        <ChartCard title="Price vs Volume" subtitle="Selling price vs quantity ordered">
          {scatterData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="selling_price" name="Price" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="qty" name="Qty" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v, name) => name === 'Price' ? formatINR(v) : v} />
                <Scatter data={scatterData} fill="#f59e0b" name="Products" />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* 6. Slow-Moving Table */}
      <ChartCard title="Slow-Moving Products" subtitle="Products with no recent orders" height={380}>
        {slowData.length === 0 ? <EmptyState /> : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2 cursor-pointer" onClick={() => toggleSlowSort('product_name')}>
                    Product {slowSort.key === 'product_name' ? (slowSort.dir === 'desc' ? '▼' : '▲') : ''}
                  </th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Category</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2 cursor-pointer" onClick={() => toggleSlowSort('days_since_last_order')}>
                    Days Since Last Order {slowSort.key === 'days_since_last_order' ? (slowSort.dir === 'desc' ? '▼' : '▲') : ''}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {slowData.map((p) => (
                  <tr key={p.product_id} className={rowBg(p.days_since_last_order)}>
                    <td className="px-3 py-2 font-medium text-gray-700">{p.product_name}</td>
                    <td className="px-3 py-2 text-gray-500">{p.category}</td>
                    <td className="px-3 py-2 text-right font-semibold">{p.days_since_last_order}</td>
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

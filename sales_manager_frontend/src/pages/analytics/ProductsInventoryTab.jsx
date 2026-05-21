import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Package, AlertTriangle, Layers, TrendingUp } from 'lucide-react'
import { useProductsInventory } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct, CHART_COLORS, SectionLabel,
} from '../../components/AnalyticsShared'

export default function ProductsInventoryTab({ filters }) {
  const { kpis, topSelling, byCategory, costComposition, karatMix, inventoryStatus, slowMoving } = useProductsInventory(filters)

  const k = kpis.data || {}
  const topProducts = topSelling.data || []
  const categoryData = byCategory.data || []
  const costData = costComposition.data || []
  const karatData = karatMix.data || []
  const stockData = inventoryStatus.data || []
  const slowData = slowMoving.data || []

  if (kpis.isLoading) return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  if (kpis.isError) return <ErrorState message={kpis.error?.message} onRetry={kpis.refetch} />

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Active Products" value={k.active_products || 0} icon={Package} iconColor="text-blue-500" />
        <KpiCard label="Categories" value={k.categories || 0} icon={Layers} iconColor="text-violet-500" />
        <KpiCard label="Avg Margin" value={formatPct(k.avg_margin_pct)} icon={TrendingUp} iconColor="text-emerald-500" />
        <KpiCard label="Low Stock Items" value={k.low_stock_count || 0} icon={AlertTriangle} iconColor="text-red-500" />
      </div>

      <SectionLabel>Sales Performance</SectionLabel>

      {/* Top Selling + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Top Selling Products" subtitle="By revenue in period" height={280}>
          {topProducts.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => formatINR(v)} />
                <YAxis dataKey="product_name" type="category" tick={{ fontSize: 9, fill: '#475569' }} width={100} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v, name) => [name === 'revenue' ? '₹' + Number(v).toLocaleString('en-IN') : v, name]} />
                <Bar dataKey="revenue" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Revenue by Category" subtitle="Product category mix" height={280}>
          {categoryData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="revenue" nameKey="category" cx="50%" cy="50%"
                  innerRadius={55} outerRadius={90} paddingAngle={2} label={({ category, share_pct }) => `${category} (${share_pct}%)`}
                  labelLine={false}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v) => ['₹' + Number(v).toLocaleString('en-IN'), 'Revenue']} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Cost Composition + Karat Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Cost Composition" subtitle="Gold vs Diamond vs Making charges" height={240}>
          {costData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="product_name" tick={{ fontSize: 9, fill: '#94a3b8' }} interval={0} angle={-15} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => formatINR(v)} width={50} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(v) => ['₹' + Number(v).toLocaleString('en-IN')]} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="gold" stackId="cost" fill="#f59e0b" name="Gold" />
                <Bar dataKey="diamond" stackId="cost" fill="#06b6d4" name="Diamond" />
                <Bar dataKey="making" stackId="cost" fill="#8b5cf6" name="Making" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Karat Distribution" subtitle="Gold karat preference" height={240}>
          {karatData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={karatData} dataKey="count" nameKey="karat" cx="50%" cy="50%"
                  outerRadius={80} paddingAngle={3}>
                  {karatData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <SectionLabel>Inventory Health</SectionLabel>

      {/* Stock Availability + Slow Moving */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Stock Availability" subtitle="By category" height={240}>
          {stockData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="category" tick={{ fontSize: 9, fill: '#94a3b8' }} interval={0} angle={-15} textAnchor="end" height={45} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} width={30} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="in_stock" stackId="s" fill="#10b981" name="In Stock" />
                <Bar dataKey="low_stock" stackId="s" fill="#f59e0b" name="Low Stock" />
                <Bar dataKey="out_of_stock" stackId="s" fill="#ef4444" name="Out of Stock" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Slow Moving Products" subtitle="No sales in 60+ days" height={240}>
          {slowData.length === 0 ? <EmptyState message="No slow-moving products" /> : (
            <div className="overflow-y-auto h-full pr-1">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-[10px] font-semibold text-slate-500 uppercase py-1.5">Product</th>
                    <th className="text-[10px] font-semibold text-slate-500 uppercase py-1.5">Category</th>
                    <th className="text-[10px] font-semibold text-slate-500 uppercase py-1.5 text-right">Stock</th>
                    <th className="text-[10px] font-semibold text-slate-500 uppercase py-1.5 text-right">Days</th>
                  </tr>
                </thead>
                <tbody>
                  {slowData.map((p) => (
                    <tr key={p.product_id} className="border-b border-slate-50">
                      <td className="py-1.5 text-[11px] font-medium text-slate-700 max-w-[140px] truncate">{p.product_name}</td>
                      <td className="py-1.5 text-[11px] text-slate-500">{p.category || '—'}</td>
                      <td className="py-1.5 text-[11px] text-right text-slate-600">{p.stock_qty}</td>
                      <td className="py-1.5 text-[11px] text-right">
                        <span className={p.days_since_sale > 120 ? 'text-red-500 font-medium' : 'text-amber-600'}>
                          {p.days_since_sale > 900 ? 'Never' : `${p.days_since_sale}d`}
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
    </div>
  )
}

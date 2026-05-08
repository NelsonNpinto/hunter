import { useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { Package, AlertTriangle, TrendingDown, Clock } from 'lucide-react'
import { useInventoryOperations } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct,
} from '../../components/AnalyticsShared'

const CATEGORY_COLORS = ['#f59e0b', '#818cf8', '#22c55e', '#ef4444', '#06b6d4', '#a78bfa']
const VENDOR_COLORS = ['#22c55e', '#f59e0b', '#ef4444']

export default function InventoryOperations({ filters }) {
  const { kpis, stockAvailability, inventoryTurnover, slowMovingStock, manufacturingLeadTime, vendorPerformance, productMix } = useInventoryOperations(filters)

  const k = kpis.data || {}
  const availabilityData = stockAvailability.data || []
  const turnoverData = inventoryTurnover.data || []
  const slowStockData = slowMovingStock.data || []
  const leadTimeData = manufacturingLeadTime.data || []
  const vendorData = vendorPerformance.data || []
  const mixData = productMix.data || []

  const stockoutRisk = useMemo(() => {
    if (!k.total_skus || k.total_skus === 0) return 0
    return ((k.low_stock_count || 0) / k.total_skus) * 100
  }, [k])

  const avgTurnoverDays = useMemo(() => {
    if (turnoverData.length === 0) return 0
    const sum = turnoverData.reduce((acc, item) => acc + (item.turnover_days || 0), 0)
    return Math.round(sum / turnoverData.length)
  }, [turnoverData])

  if (kpis.isLoading) {
    return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  }
  if (kpis.isError) return <ErrorState message={kpis.error?.message} onRetry={kpis.refetch} />

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard 
          label="Total Inventory Value" 
          value={formatINR(k.total_inventory_value)}
          sub={`${k.total_skus || 0} SKUs`}
        />
        <KpiCard 
          label="Stock-Out Risk" 
          value={formatPct(stockoutRisk)}
          badge={stockoutRisk > 20 ? 'High Risk' : stockoutRisk > 10 ? 'Medium' : 'Low'}
          badgeColor={stockoutRisk > 20 ? 'red' : stockoutRisk > 10 ? 'amber' : 'green'}
        />
        <KpiCard 
          label="Avg Turnover" 
          value={`${avgTurnoverDays} days`}
          badge={avgTurnoverDays > 90 ? 'Slow' : avgTurnoverDays > 60 ? 'Fair' : 'Fast'}
          badgeColor={avgTurnoverDays > 90 ? 'red' : avgTurnoverDays > 60 ? 'amber' : 'green'}
        />
        <KpiCard 
          label="Slow-Moving Items" 
          value={k.slow_moving_count || 0}
          badge={k.slow_moving_count > 50 ? 'Critical' : undefined}
          badgeColor="amber"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Stock Availability */}
        <ChartCard title="Stock Availability" subtitle="Inventory status by category">
          {availabilityData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={availabilityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="in_stock" fill="#22c55e" radius={[4, 4, 0, 0]} name="In Stock" stackId="a" />
                <Bar dataKey="low_stock" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Low Stock" stackId="a" />
                <Bar dataKey="out_of_stock" fill="#ef4444" radius={[4, 4, 0, 0]} name="Out of Stock" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Inventory Turnover */}
        <ChartCard title="Inventory Turnover" subtitle="Days to sell by category">
          {turnoverData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={turnoverData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `${v} days`} />
                <Bar dataKey="turnover_days" radius={[4, 4, 0, 0]} name="Turnover Days">
                  {turnoverData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.turnover_days > 90 ? '#ef4444' : entry.turnover_days > 60 ? '#f59e0b' : '#22c55e'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Manufacturing Lead Time */}
        <ChartCard title="Manufacturing Lead Time" subtitle="Average days from order to delivery">
          {leadTimeData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={leadTimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `${v} days`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="avg_lead_time" stroke="#818cf8" strokeWidth={2} dot={false} name="Avg Lead Time" />
                <Line type="monotone" dataKey="target_lead_time" stroke="#c8c8c8" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Target" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Vendor Performance */}
        <ChartCard title="Vendor Performance" subtitle="On-time delivery rate">
          {vendorData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vendorData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#c8c8c8' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="vendor_name" type="category" tick={{ fontSize: 11, fill: '#c8c8c8' }} width={100} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `${v.toFixed(1)}%`} />
                <Bar dataKey="on_time_rate" radius={[0, 4, 4, 0]} name="On-Time Rate %">
                  {vendorData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.on_time_rate > 90 ? '#22c55e' : entry.on_time_rate > 75 ? '#f59e0b' : '#ef4444'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Product Mix */}
        <ChartCard title="Product Mix" subtitle="Revenue by product type" className="col-span-2">
          {mixData.length === 0 ? <EmptyState /> : (
            <div className="h-full flex items-center">
              <div className="flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={mixData} 
                      dataKey="revenue" 
                      nameKey="product_type" 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={70} 
                      outerRadius={110} 
                      paddingAngle={3}
                      label={({ product_type, percent }) => `${product_type} ${(percent * 100).toFixed(0)}%`}
                    >
                      {mixData.map((_, i) => <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-3 px-6">
                {mixData.map((item, i) => (
                  <div key={item.product_type} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-4 h-4 rounded inline-block" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                      <span className="text-sm font-medium text-gray-700">{item.product_type}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{formatINR(item.revenue)}</p>
                      <p className="text-xs text-gray-500">{item.order_count} orders</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Slow-Moving Stock Table */}
      <ChartCard title="Slow-Moving Stock" subtitle="Items with no sales in last 90 days" height={360}>
        {slowStockData.length === 0 ? (
          <EmptyState message="No slow-moving inventory" icon={Package} />
        ) : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Product</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Category</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Stock Qty</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Unit Cost</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Total Value</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Days Since Sale</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Risk Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {slowStockData.map((item) => {
                  const totalValue = item.stock_qty * item.unit_cost
                  const riskLevel = item.days_since_sale > 180 ? 'Critical' : item.days_since_sale > 120 ? 'High' : 'Medium'
                  const riskColor = item.days_since_sale > 180 ? 'red' : item.days_since_sale > 120 ? 'amber' : 'yellow'
                  
                  return (
                    <tr key={item.product_id} className={item.days_since_sale > 180 ? 'bg-red-50' : item.days_since_sale > 120 ? 'bg-amber-50' : ''}>
                      <td className="px-3 py-2 font-medium text-gray-700">{item.product_name}</td>
                      <td className="px-3 py-2 text-gray-600">{item.category}</td>
                      <td className="px-3 py-2 text-center text-gray-700">{item.stock_qty}</td>
                      <td className="px-3 py-2 text-right text-gray-600">{formatINR(item.unit_cost)}</td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-900">{formatINR(totalValue)}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          item.days_since_sale > 180 ? 'bg-red-100 text-red-700' : 
                          item.days_since_sale > 120 ? 'bg-amber-100 text-amber-700' : 
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {item.days_since_sale > 120 && <Clock size={12} />}
                          {item.days_since_sale}d
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium bg-${riskColor}-100 text-${riskColor}-700`}>
                          {riskLevel}
                        </span>
                      </td>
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

import { useMemo } from 'react'
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ZAxis,
} from 'recharts'
import { AlertTriangle, TrendingDown, DollarSign } from 'lucide-react'
import { useFinancialPerformance } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct,
} from '../../components/AnalyticsShared'

const AGING_COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#991b1b']
const MARGIN_COLORS = ['#818cf8', '#f59e0b', '#22c55e']

export default function FinancialPerformance({ filters }) {
  const { kpis, creditRiskHeatmap, receivablesAging, marginAnalysis, discountImpact, paymentCollection, topDebtors } = useFinancialPerformance(filters)

  const k = kpis.data || {}
  const heatmapData = creditRiskHeatmap.data || []
  const agingData = receivablesAging.data || []
  const marginData = marginAnalysis.data || []
  const discountData = discountImpact.data || []
  const collectionData = paymentCollection.data || []
  const debtorsData = topDebtors.data || []

  const collectionRate = useMemo(() => {
    if (!k.total_invoiced || k.total_invoiced === 0) return 0
    return ((k.total_collected || 0) / k.total_invoiced) * 100
  }, [k])

  const avgDSO = useMemo(() => {
    if (!k.total_outstanding || !k.total_revenue) return 0
    return Math.round((k.total_outstanding / k.total_revenue) * 30)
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
          label="Total Outstanding" 
          value={formatINR(k.total_outstanding)}
          badge={k.total_outstanding > 5000000 ? 'High Risk' : undefined}
          badgeColor="red"
        />
        <KpiCard 
          label="Collection Rate" 
          value={formatPct(collectionRate)}
          badge={collectionRate > 80 ? 'Good' : collectionRate > 60 ? 'Fair' : 'Poor'}
          badgeColor={collectionRate > 80 ? 'green' : collectionRate > 60 ? 'amber' : 'red'}
        />
        <KpiCard 
          label="Avg DSO" 
          value={`${avgDSO} days`}
          sub="Days Sales Outstanding"
          badge={avgDSO > 45 ? 'High' : undefined}
          badgeColor="amber"
        />
        <KpiCard 
          label="Overdue Amount" 
          value={formatINR(k.overdue_amount)}
          trend={k.overdue_amount > 0 ? -1 : 0}
          trendLabel={k.overdue_count ? `${k.overdue_count} customers` : ''}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Credit Risk Heatmap */}
        <ChartCard title="Credit Risk Heatmap" subtitle="Outstanding vs Credit Limit utilization">
          {heatmapData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis 
                  dataKey="credit_utilization" 
                  name="Credit Utilization %" 
                  tick={{ fontSize: 11, fill: '#9ca3af' }} 
                  axisLine={false} 
                  tickLine={false}
                  label={{ value: 'Credit Utilization %', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#6b7280' }}
                />
                <YAxis 
                  dataKey="outstanding" 
                  name="Outstanding" 
                  tick={{ fontSize: 11, fill: '#9ca3af' }} 
                  axisLine={false} 
                  tickLine={false}
                  label={{ value: 'Outstanding (₹)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#6b7280' }}
                />
                <ZAxis dataKey="days_overdue" range={[50, 400]} name="Days Overdue" />
                <Tooltip 
                  formatter={(value, name) => {
                    if (name === 'Outstanding') return formatINR(value)
                    if (name === 'Credit Utilization %') return `${value.toFixed(1)}%`
                    return value
                  }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const data = payload[0].payload
                    return (
                      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-xs">
                        <p className="font-semibold text-gray-900 mb-1">{data.customer_name}</p>
                        <p className="text-gray-600">Outstanding: {formatINR(data.outstanding)}</p>
                        <p className="text-gray-600">Credit Util: {data.credit_utilization.toFixed(1)}%</p>
                        <p className="text-gray-600">Days Overdue: {data.days_overdue}</p>
                      </div>
                    )
                  }}
                />
                <Scatter data={heatmapData} fill="#ef4444" fillOpacity={0.6} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Receivables Aging */}
        <ChartCard title="Receivables Aging" subtitle="Outstanding by aging bucket">
          {agingData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]} name="Amount">
                  {agingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={AGING_COLORS[index % AGING_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Margin Analysis */}
        <ChartCard title="Margin Analysis" subtitle="Margin % by customer type/territory">
          {marginData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marginData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `${Number(v || 0).toFixed(2)}%`} />
                <Bar dataKey="avg_margin" radius={[4, 4, 0, 0]} name="Avg Margin %">
                  {marginData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={MARGIN_COLORS[index % MARGIN_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Discount Impact */}
        <ChartCard title="Discount Impact" subtitle="Revenue loss due to discounts">
          {discountData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={discountData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v, name) => name === 'Discount %' ? `${v.toFixed(2)}%` : formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line yAxisId="left" type="monotone" dataKey="discount_amount" stroke="#ef4444" strokeWidth={2} dot={false} name="Discount Amount" />
                <Line yAxisId="right" type="monotone" dataKey="discount_pct" stroke="#f59e0b" strokeWidth={2} dot={false} name="Discount %" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Payment Collection Trend */}
        <ChartCard title="Payment Collection" subtitle="Collection efficiency over time" className="col-span-2">
          {collectionData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={collectionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v, name) => name === 'Collection Rate' ? `${v.toFixed(1)}%` : formatINR(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line yAxisId="left" type="monotone" dataKey="collected" stroke="#22c55e" strokeWidth={2} dot={false} name="Collected" />
                <Line yAxisId="left" type="monotone" dataKey="invoiced" stroke="#818cf8" strokeWidth={2} dot={false} name="Invoiced" />
                <Line yAxisId="right" type="monotone" dataKey="collection_rate" stroke="#f59e0b" strokeWidth={2} dot={false} name="Collection Rate" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Top Debtors Table */}
      <ChartCard title="Top Debtors" subtitle="Customers with highest outstanding amounts" height={360}>
        {debtorsData.length === 0 ? (
          <EmptyState message="No outstanding receivables" icon={DollarSign} />
        ) : (
          <div className="overflow-auto h-full">
            <table className="w-full text-sm divide-y divide-gray-100">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Customer</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Outstanding</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Credit Limit</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-right px-3 py-2">Utilization</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-center px-3 py-2">Days Overdue</th>
                  <th className="text-xs uppercase tracking-wide text-gray-500 text-left px-3 py-2">Risk Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {debtorsData.map((customer) => {
                  const creditLimit = Number(customer.credit_limit || 0)
                  const outstanding = Number(customer.outstanding || 0)
                  const daysOverdue = Number(customer.days_overdue || 0)
                  const utilization = creditLimit > 0 ? (outstanding / creditLimit) * 100 : 0
                  const riskLevel = utilization > 90 ? 'Critical' : utilization > 75 ? 'High' : utilization > 50 ? 'Medium' : 'Low'
                  const riskClass = utilization > 90 ? 'bg-red-100 text-red-700' : utilization > 75 ? 'bg-amber-100 text-amber-700' : utilization > 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                  
                  return (
                    <tr key={customer.customer_id} className={utilization > 90 ? 'bg-red-50' : utilization > 75 ? 'bg-amber-50' : ''}>
                      <td className="px-3 py-2 font-medium text-gray-700">{customer.customer_name}</td>
                      <td className="px-3 py-2 text-right font-semibold text-gray-900">{formatINR(outstanding)}</td>
                      <td className="px-3 py-2 text-right text-gray-600">{formatINR(creditLimit)}</td>
                      <td className="px-3 py-2 text-right">
                        <span className={`font-semibold ${utilization > 90 ? 'text-red-600' : utilization > 75 ? 'text-amber-600' : 'text-gray-700'}`}>
                          {utilization.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          daysOverdue > 30 ? 'bg-red-100 text-red-700' : 
                          daysOverdue > 0 ? 'bg-amber-100 text-amber-700' : 
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {daysOverdue > 30 && <AlertTriangle size={12} />}
                          {daysOverdue}d
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${riskClass}`}>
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

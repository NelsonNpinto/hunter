import {
  BarChart, Bar, ComposedChart, Line, PieChart, Pie,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell,
} from 'recharts'
import { Users, ShoppingCart, Clock, Percent } from 'lucide-react'
import { usePipeline } from '../../hooks/useAnalyticsData'
import {
  KpiCard, ChartCard, LoadingSkeleton, EmptyState, ErrorState,
  formatINR, formatPct, formatNum, CHART_COLORS, SectionLabel,
} from '../../components/AnalyticsShared'

const STAGE_COLORS = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981', '#ef4444', '#06b6d4']
const AGING_COLORS = { bucket_0_7: '#10b981', bucket_7_30: '#3b82f6', bucket_30_60: '#f59e0b', bucket_60_plus: '#ef4444' }

export default function PipelineTab({ filters }) {
  const { leadSummary, leadFunnel, leadTrend, leadAging, leadSources, orderSummary, approvalMetrics, discountExceptions, lostReasons, ruleEffectiveness } = usePipeline(filters)

  const ls = leadSummary.data || {}
  const os = orderSummary.data || {}
  const funnelData = leadFunnel.data || []
  const trendData = leadTrend.data || []
  const agingData = leadAging.data || []
  const sourceData = leadSources.data || []
  const approvalData = approvalMetrics.data || {}
  const discountData = discountExceptions.data || []
  const lostData = lostReasons.data || []
  const ruleData = ruleEffectiveness.data || []

  if (leadSummary.isLoading) return <div className="space-y-4"><LoadingSkeleton type="kpi-row" /><div className="grid grid-cols-2 gap-4"><LoadingSkeleton /><LoadingSkeleton /></div></div>
  if (leadSummary.isError) return <ErrorState message={leadSummary.error?.message} onRetry={leadSummary.refetch} />

  const maxFunnel = Math.max(...funnelData.map(f => f.count || 0), 1)

  return (
    <div className="space-y-5">
      {/* Lead KPIs */}
      <SectionLabel>Lead Pipeline</SectionLabel>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Active Leads" value={ls.active_leads || 0} icon={Users} iconColor="text-blue-500" />
        <KpiCard label="Converted" value={ls.converted || 0} icon={Users} iconColor="text-emerald-500" />
        <KpiCard label="Conversion Rate" value={formatPct(ls.conversion_rate)} />
        <KpiCard label="Unassigned" value={ls.unassigned || 0} icon={Users} iconColor="text-red-500" />
      </div>

      {/* Funnel + Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Lead Funnel" subtitle="Current stage distribution" height={280}>
          {funnelData.length === 0 ? <EmptyState /> : (
            <div className="flex flex-col items-center justify-center h-full gap-2 py-4">
              {funnelData.map((stage, i) => {
                const widthPct = Math.max(30, (stage.count / maxFunnel) * 100)
                return (
                  <div key={stage.stage} className="w-full flex flex-col items-center">
                    <div
                      className="rounded-lg py-2.5 px-4 text-center transition-all"
                      style={{ width: `${widthPct}%`, background: STAGE_COLORS[i % STAGE_COLORS.length] }}
                    >
                      <div className="text-[10px] font-medium text-white/80 uppercase tracking-wider">{stage.stage}</div>
                      <div className="text-lg font-bold text-white">{stage.count}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Lead Sources" subtitle="Source with conversion rate" height={280}>
          {sourceData.length === 0 ? <EmptyState /> : (
            <div className="space-y-2 overflow-y-auto h-full pr-1">
              {sourceData.map((s, i) => (
                <div key={s.source} className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700 truncate">{s.source}</span>
                      <span className="text-xs text-slate-500 ml-2">{s.count}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full" style={{
                        width: `${Math.min(100, (s.count / (sourceData[0]?.count || 1)) * 100)}%`,
                        background: CHART_COLORS[i % CHART_COLORS.length]
                      }} />
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Conv: {formatPct(s.conversion_rate)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>
      </div>

      {/* Lead Trend + Aging */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Lead Trend" subtitle="Weekly new vs converted" height={220}>
          {trendData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} width={35} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Bar dataKey="new_leads" fill="#3b82f6" radius={[3, 3, 0, 0]} barSize={14} name="New" />
                <Line dataKey="converted" stroke="#10b981" strokeWidth={2} dot={false} name="Converted" />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Lead Aging" subtitle="By stage & age bucket" height={220}>
          {agingData.length === 0 ? <EmptyState /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} width={35} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="bucket_0_7" stackId="a" fill={AGING_COLORS.bucket_0_7} name="0-7d" />
                <Bar dataKey="bucket_7_30" stackId="a" fill={AGING_COLORS.bucket_7_30} name="7-30d" />
                <Bar dataKey="bucket_30_60" stackId="a" fill={AGING_COLORS.bucket_30_60} name="30-60d" />
                <Bar dataKey="bucket_60_plus" stackId="a" fill={AGING_COLORS.bucket_60_plus} name="60d+" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Order KPIs */}
      <SectionLabel>Order Lifecycle</SectionLabel>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Orders" value={os.total_orders || 0} icon={ShoppingCart} iconColor="text-blue-500" />
        <KpiCard label="Total Value" value={formatINR(os.total_value)} />
        <KpiCard label="Approved" value={os.approved || 0} icon={ShoppingCart} iconColor="text-emerald-500" />
        <KpiCard label="Pending" value={os.pending || 0} icon={Clock} iconColor="text-amber-500" />
      </div>

      {/* Approval Metrics + Discount Exceptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Approval Turnaround" subtitle="Time to approve orders" height={200}>
          {!approvalData.count ? <EmptyState message="No approval data yet" /> : (
            <div className="flex flex-col justify-center h-full gap-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-2xl font-bold text-slate-900">{approvalData.avg_hours || 0}h</div>
                  <div className="text-[10px] text-slate-500 uppercase">Average</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-emerald-600">{approvalData.min_hours || 0}h</div>
                  <div className="text-[10px] text-slate-500 uppercase">Fastest</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-500">{approvalData.max_hours || 0}h</div>
                  <div className="text-[10px] text-slate-500 uppercase">Slowest</div>
                </div>
              </div>
              {approvalData.distribution?.length > 0 && (
                <div className="flex gap-1.5 justify-center flex-wrap">
                  {approvalData.distribution.map((b) => (
                    <span key={b.bucket} className="px-2 py-1 bg-slate-50 rounded text-[10px] font-medium text-slate-600 border border-slate-100">
                      {b.bucket}: {b.count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Discount Exceptions" subtitle="Exception requests by status" height={200}>
          {discountData.length === 0 ? <EmptyState message="No discount exceptions" /> : (
            <div className="space-y-3 h-full flex flex-col justify-center">
              {discountData.map((d) => (
                <div key={d.status} className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                    d.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                    d.status === 'REJECTED' ? 'bg-red-50 text-red-700' :
                    'bg-amber-50 text-amber-700'
                  }`}>{d.status}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{
                      width: `${Math.min(100, (d.count / (discountData[0]?.count || 1)) * 100)}%`,
                      background: d.status === 'APPROVED' ? '#10b981' : d.status === 'REJECTED' ? '#ef4444' : '#f59e0b'
                    }} />
                  </div>
                  <span className="text-xs font-medium text-slate-600 w-8 text-right">{d.count}</span>
                </div>
              ))}
              <div className="text-[10px] text-slate-400 text-center mt-1">
                Avg requested: {formatPct(discountData[0]?.avg_requested_pct)} | Avg approved: {formatPct(discountData[0]?.avg_approved_pct)}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Lost Lead Analysis */}
      <SectionLabel>Lost Lead Analysis</SectionLabel>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Why Leads Are Lost" subtitle="Top reasons leads are marked lost" height={260}>
          {lostData.length === 0 ? <EmptyState message="No lost leads recorded" /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lostData} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis dataKey="reason" type="category" tick={{ fontSize: 10, fill: '#64748b' }} width={120} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Lost Leads">
                  {lostData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Loss Distribution" subtitle="Share by reason" height={260}>
          {lostData.length === 0 ? <EmptyState message="No lost leads recorded" /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={lostData} dataKey="count" nameKey="reason" cx="50%" cy="50%"
                  outerRadius={90} innerRadius={40} paddingAngle={2}
                  label={({ reason, percent }) => `${(percent*100).toFixed(0)}%`}
                  labelLine={false}>
                  {lostData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Discount Rule Effectiveness */}
      <SectionLabel>Discount Rule Effectiveness</SectionLabel>

      {/* Rule KPI summary */}
      {ruleData.length > 0 && (() => {
        const totalExc   = ruleData.reduce((s, r) => s + Number(r.total_exceptions), 0)
        const totalApprv = ruleData.reduce((s, r) => s + Number(r.approved_count), 0)
        const overallRate = totalExc ? ((totalApprv / totalExc) * 100).toFixed(1) : 0
        const mostUsed   = ruleData[0]
        const bestRate   = [...ruleData].filter(r => r.total_exceptions > 0).sort((a, b) => b.approval_rate - a.approval_rate)[0]
        return (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <KpiCard label="Total Rules"          value={ruleData.length} />
            <KpiCard label="Total Exceptions"     value={formatNum(totalExc)} />
            <KpiCard label="Overall Approval Rate" value={`${overallRate}%`} />
            <KpiCard label="Most Active Rule"     value={mostUsed?.rule_name || '—'} />
          </div>
        )
      })()}

      {/* Approval rate bar chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <ChartCard title="Approval Rate by Rule" subtitle="% exceptions approved per rule" height={260}>
          {ruleData.length === 0 ? <EmptyState message="No discount rules found" /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ruleData.filter(r => r.total_exceptions > 0)} layout="vertical"
                margin={{ top: 0, right: 40, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`}
                  tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis dataKey="rule_name" type="category" tick={{ fontSize: 10, fill: '#64748b' }} width={110} />
                <Tooltip formatter={(v) => [`${v}%`, 'Approval Rate']} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Bar dataKey="approval_rate" radius={[0, 4, 4, 0]} name="Approval Rate">
                  {ruleData.map((r) => (
                    <Cell key={r.rule_id}
                      fill={Number(r.approval_rate) >= 70 ? '#10b981' : Number(r.approval_rate) >= 40 ? '#f59e0b' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Avg Requested vs Approved Discount" subtitle="Per-rule discount comparison" height={260}>
          {ruleData.filter(r => r.total_exceptions > 0).length === 0 ? <EmptyState message="No exceptions data" /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ruleData.filter(r => r.total_exceptions > 0)}
                margin={{ top: 5, right: 10, left: 0, bottom: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="rule_name" tick={{ fontSize: 9, fill: '#94a3b8' }} angle={-35} textAnchor="end" interval={0} />
                <YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 10, fill: '#94a3b8' }} width={38} />
                <Tooltip formatter={(v) => [`${v}%`]} contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="avg_requested_pct" name="Avg Requested" fill="#f59e0b" radius={[3,3,0,0]} barSize={12} />
                <Bar dataKey="avg_approved_pct"  name="Avg Approved"  fill="#10b981" radius={[3,3,0,0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Detailed table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <p className="text-sm font-semibold text-slate-800">Rule Details</p>
          <p className="text-xs text-slate-400 mt-0.5">All discount rules with exception statistics</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50">
                {['Rule Name','Scope','Max %','Threshold %','Exceptions','Approved','Rejected','Pending','Approval Rate','Avg Req %','Avg Appr %'].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ruleData.length === 0 ? (
                <tr><td colSpan={11} className="text-center py-6 text-slate-400">No discount rules</td></tr>
              ) : ruleData.map((r, i) => {
                const rate = Number(r.approval_rate) || 0
                return (
                  <tr key={r.rule_id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                    <td className="px-3 py-2.5 font-medium text-slate-800 max-w-[140px] truncate">{r.rule_name}</td>
                    <td className="px-3 py-2.5 text-slate-500">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">{r.scope_type}</span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{r.max_discount_pct}%</td>
                    <td className="px-3 py-2.5 text-slate-600">{r.approval_threshold_pct}%</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{r.total_exceptions}</td>
                    <td className="px-3 py-2.5 text-emerald-600 font-medium">{r.approved_count}</td>
                    <td className="px-3 py-2.5 text-red-500 font-medium">{r.rejected_count}</td>
                    <td className="px-3 py-2.5 text-amber-600 font-medium">{r.pending_count}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full"
                            style={{ width: `${Math.min(rate, 100)}%`, background: rate>=70?'#10b981':rate>=40?'#f59e0b':'#ef4444' }} />
                        </div>
                        <span className="font-semibold" style={{ color: rate>=70?'#10b981':rate>=40?'#f59e0b':'#ef4444' }}>
                          {r.total_exceptions > 0 ? `${rate}%` : '—'}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{r.avg_requested_pct}%</td>
                    <td className="px-3 py-2.5 text-slate-600">{r.avg_approved_pct}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

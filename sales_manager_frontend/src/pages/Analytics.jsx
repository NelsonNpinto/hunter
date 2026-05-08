import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts'
import { BarChart2, TrendingUp, Users, ShoppingCart, Award, Package } from 'lucide-react'
import { getHunterPerformance, getTerritoryPerformance, getOrderSummary, getProductPerformance } from '../api'
import Spinner from '../components/Spinner'
import { formatINRLakhs } from '../utils'
import { useToast } from '../components/common/Toast';


const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

const GOLD = '#ef9121'
const PALETTE = ['#ef9121','#3b82f6','#10b981','#f59e0b','#8b5cf6','#ef4444','#06b6d4']
const STATUS_COLOR = { APPROVED: '#10b981', REJECTED: '#ef4444', PENDING_APPROVAL: '#f59e0b', REWORK: '#8b5cf6', DRAFT: '#94a3b8' }
const REGION_COLOR = { WEST: '#6366f1', NORTH: '#0ea5e9', SOUTH: '#10b981', EAST: '#f59e0b' }

function Section({ title, sub, icon: Icon, children }) {
  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,.05)]">
      <div className="px-5 py-3.5 border-b border-border flex items-center gap-2.5">
        {Icon && <Icon size={16} className="text-gold" />}
        <div>
          <div className="font-bold text-sm text-txt">{title}</div>
          {sub && <div className="text-xs text-txt-faint mt-px">{sub}</div>}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function CustomTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border rounded-lg px-3.5 py-2 text-xs shadow-elevated">
      <p className="font-bold mb-1 text-txt">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color || '#a3a3a3' }}>
          {p.name || p.dataKey}: <b>{formatter ? formatter(p.value) : p.value}</b>
        </p>
      ))}
    </div>
  )
}

function HunterTable({ data }) {
  const sorted = [...data].sort((a, b) => b.total_order_value - a.total_order_value)
  return (
    <div className="overflow-x-auto -mx-5 -mt-5">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th>#</th><th>Hunter</th><th>Area</th><th>Leads</th><th>Converted</th>
            <th>Conv. Rate</th><th>Stale</th><th>Orders (Appr.)</th><th>Revenue</th><th>Rejection %</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((h, i) => {
            const rankColor = i === 0 ? '#ef9121' : i === 1 ? '#94a3b8' : i === 2 ? '#cd7f32' : '#a3a3a3'
            return (
              <tr key={h.hunter_id}>
                <td><span className="font-bold text-[15px]" style={{ color: rankColor }}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}
                </span></td>
                <td>
                  <Link to={`/hunters/${h.hunter_id}`} className="font-semibold text-[#1d1d1f] hover:text-[#ef9121] transition-colors no-underline">{h.name}</Link>
                </td>
                <td className="text-xs text-txt-muted">{h.area}</td>
                <td className="text-center">{h.total_leads}</td>
                <td className="text-center font-semibold text-success">{h.converted_leads}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full min-w-[60px]">
                      <div className="h-full rounded-full" style={{
                        width: `${Math.min(h.conversion_rate,100)}%`,
                        background: h.conversion_rate>=50 ? '#10b981' : h.conversion_rate>=25 ? '#f59e0b' : '#ef4444'
                      }} />
                    </div>
                    <span className="font-bold text-xs text-txt">{h.conversion_rate}%</span>
                  </div>
                </td>
                <td className="text-center">
                  {h.stale_lead_count > 0
                    ? <span className="font-bold text-danger">{h.stale_lead_count} 🔴</span>
                    : <span className="text-success">0 ✓</span>}
                </td>
                <td className="text-center">{h.orders_approved}</td>
                <td className="font-bold text-gold">{formatINRLakhs(h.total_order_value)}</td>
                <td>
                  <span style={{ color: h.rejection_rate>30 ? '#ef4444' : '#a3a3a3', fontWeight: h.rejection_rate>30 ? 700 : 400 }}>
                    {h.rejection_rate}%
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function TerritoryTable({ data }) {
  const sorted = [...data].sort((a, b) => b.total_order_value - a.total_order_value)
  return (
    <div className="overflow-x-auto -mx-5 -mt-5">
      <table className="w-full border-collapse">
        <thead>
          <tr><th>Territory</th><th>City</th><th>Region</th><th>Leads</th><th>Conversions</th><th>Order Value</th></tr>
        </thead>
        <tbody>
          {sorted.map(t => (
            <tr key={t.territory_id}>
              <td className="font-semibold">{t.territory_name}</td>
              <td className="text-xs text-txt-muted">{t.city}</td>
              <td>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ color: REGION_COLOR[t.region]||'#a3a3a3', background: `${REGION_COLOR[t.region]||'#a3a3a3'}18` }}>
                  {t.region}
                </span>
              </td>
              <td className="text-center">{t.total_leads}</td>
              <td className="text-center font-semibold text-success">{t.conversions}</td>
              <td className="font-bold text-gold">{formatINRLakhs(t.total_order_value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Analytics() {
  const [hunterData,    setHunterData]    = useState([])
  const [territoryData, setTerritoryData] = useState([])
  const [orderSummary,  setOrderSummary]  = useState(null)
  const [productData,   setProductData]   = useState([])
  const [loading,       setLoading]       = useState(true)

  useEffect(() => {
    document.title = 'Analytics — StackLogix'
    Promise.all([getHunterPerformance(), getTerritoryPerformance(), getOrderSummary(), getProductPerformance()])
      .then(([h, t, o, p]) => { setHunterData(h); setTerritoryData(t); setOrderSummary(o); setProductData(p) })
      .catch(() => toast('Failed to load analytics', 'error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  const hunterBarData = hunterData.map(h => ({
    name: h.name.split(' ')[0], Converted: h.converted_leads, Stale: h.stale_lead_count,
    Revenue: parseFloat((h.total_order_value / 100000).toFixed(1)),
  }))
  const orderStatusData = Object.entries(orderSummary?.orders_by_status || {}).map(([status, count]) => ({ status, count }))
  const productBarData  = productData.map(p => ({ category: p.category, Revenue: parseFloat((p.total_revenue/100000).toFixed(1)), Margin: p.avg_margin_pct }))

  const totalLeads       = hunterData.reduce((s,h) => s+h.total_leads, 0)
  const totalConversions = hunterData.reduce((s,h) => s+h.converted_leads, 0)
  const totalRevenue     = hunterData.reduce((s,h) => s+h.total_order_value, 0)
  const avgConvRate      = hunterData.length > 0 ? (totalConversions/totalLeads*100).toFixed(1) : 0

  const kpis = [
    { label: 'Total Leads',    value: totalLeads,                                          color: '#e2e8f0' },
    { label: 'Conversions',    value: totalConversions,                                    color: '#10b981' },
    { label: 'Conv. Rate',     value: `${avgConvRate}%`,                                   color: GOLD },
    { label: 'Total Revenue',  value: formatINRLakhs(totalRevenue),                        color: GOLD },
    { label: 'Avg Approval',   value: `${orderSummary?.avg_approval_time_hours || 0}h`,   color: '#93c5fd' },
    { label: 'Rejection Rate', value: `${orderSummary?.rejection_rate || 0}%`,            color: '#fca5a5' },
  ]

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold text-txt flex items-center gap-2">
            <BarChart2 size={22} className="text-gold" /> Analytics
          </h1>
          <p className="text-[13px] text-txt-muted mt-0.5">Performance metrics across hunters, territories, orders, and products</p>
        </div>
      </div>

      {/* KPI strip */}
      <div className="rounded-xl mb-4 overflow-hidden" style={{ background: 'linear-gradient(135deg,#1a1a2e,#2d2d5a)' }}>
        <div className="flex border-b border-white/[0.06]">
          {kpis.map((kpi, i) => (
            <div key={i} className="flex-1 text-center px-2 py-4"
                 style={{ borderRight: i < 5 ? '1px solid rgba(255,255,255,.06)' : 'none' }}>
              <div className="text-[22px] font-extrabold" style={{ color: kpi.color }}>{kpi.value}</div>
              <div className="text-[10px] text-[#a3a3a3] uppercase tracking-[.05em] mt-0.5">{kpi.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 2-col grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <Section title="Hunter Performance" sub="Conversions vs stale leads per hunter" icon={Users}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hunterBarData} barGap={2} barSize={22}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize:11, fill:'#a3a3a3' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11, fill:'#a3a3a3' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Converted" fill="#10b981" radius={[4,4,0,0]} />
              <Bar dataKey="Stale"     fill="#ef4444" radius={[4,4,0,0]} />
              <Legend iconSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Order Status Distribution" sub="All time breakdown by approval status" icon={ShoppingCart}>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={orderStatusData} dataKey="count" nameKey="status" cx="50%" cy="50%"
                   innerRadius={60} outerRadius={90} paddingAngle={3} label={({ count }) => `${count}`}>
                {orderStatusData.map(e => <Cell key={e.status} fill={STATUS_COLOR[e.status]||'#94a3b8'} />)}
              </Pie>
              <Legend formatter={val => val.replace('_',' ')} iconSize={10} />
              <Tooltip formatter={(v,name) => [v, name.replace('_',' ')]} />
            </PieChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Revenue by Hunter (₹L)" sub="Approved order value per hunter (in Lakhs)" icon={Award}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={hunterBarData} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize:11, fill:'#a3a3a3' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11, fill:'#a3a3a3' }} axisLine={false} tickLine={false} unit="L" />
              <Tooltip content={<CustomTooltip formatter={v => `₹${v}L`} />} />
              <Bar dataKey="Revenue" radius={[4,4,0,0]}>
                {hunterBarData.map((e,i) => <Cell key={i} fill={PALETTE[i%PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Revenue by Product Category" sub="Revenue breakdown across jewellery categories" icon={Package}>
          <div className="flex gap-4 items-center">
            <ResponsiveContainer width="55%" height={200}>
              <PieChart>
                <Pie data={productBarData} dataKey="Revenue" nameKey="category" cx="50%" cy="50%"
                     outerRadius={80} label={({ category, Revenue }) => `${category}: ₹${Revenue}L`} labelLine={false}>
                  {productBarData.map((e,i) => <Cell key={i} fill={PALETTE[i%PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(v,name) => [`₹${v}L`, name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1">
              {productBarData.map((p,i) => (
                <div key={p.category} className="flex justify-between py-1 border-b border-gray-100 text-[13px]">
                  <span className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-sm" style={{ background: PALETTE[i%PALETTE.length] }} />
                    {p.category}
                  </span>
                  <span className="font-semibold text-gold">Avg {p.Margin}% margin</span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Approval Pipeline Metrics" sub="Efficiency of the order approval process" icon={ShoppingCart}>
          <div className="grid grid-cols-2 gap-3.5">
            {[
              { label: 'Avg Approval Time', value: `${orderSummary?.avg_approval_time_hours||0} hrs`, color: '#3b82f6' },
              { label: 'Rejection Rate',    value: `${orderSummary?.rejection_rate||0}%`,            color: '#ef4444' },
              { label: 'Rework Rate',       value: `${orderSummary?.rework_rate||0}%`,               color: '#f59e0b' },
              { label: 'Pending Value',     value: formatINRLakhs(orderSummary?.total_pending_value||0), color: GOLD },
            ].map(m => (
              <div key={m.label} className="p-3.5 bg-surface-alt rounded-lg border border-border">
                <div className="text-[11px] text-txt-faint uppercase mb-1 tracking-[.04em]">{m.label}</div>
                <div className="text-[22px] font-extrabold" style={{ color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div className="mb-4">
        <Section title="Hunter Leaderboard" sub="Ranked by approved order revenue" icon={Award}>
          <HunterTable data={hunterData} />
        </Section>
      </div>
      <Section title="Territory Performance" sub="Leads, conversions and revenue by territory" icon={BarChart2}>
        <TerritoryTable data={territoryData} />
      </Section>
    </div>
  )
}

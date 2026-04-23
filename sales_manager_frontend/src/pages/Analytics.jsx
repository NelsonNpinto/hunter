import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie, Legend, LineChart, Line, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts'
import { BarChart2, TrendingUp, Users, ShoppingCart, Award, Package } from 'lucide-react'
import {
  getHunterPerformance, getTerritoryPerformance,
  getOrderSummary, getProductPerformance
} from '../api'
import Spinner from '../components/Spinner'
import { formatINR, formatINRLakhs } from '../utils'

/* ── Colors ──────────────────────────────────────────────────── */
const GOLD = '#D4AF37'; const DARK_GOLD = '#B8860B'
const PALETTE = ['#D4AF37','#3b82f6','#10b981','#f59e0b','#8b5cf6','#ef4444','#06b6d4']
const STATUS_COLOR = { APPROVED: '#10b981', REJECTED: '#ef4444', PENDING_APPROVAL: '#f59e0b', REWORK: '#8b5cf6', DRAFT: '#94a3b8' }

/* ── Section wrapper card ────────────────────────────────────── */
function Section({ title, sub, icon: Icon, children, full }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid var(--color-border)',
      borderRadius: 12, overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(0,0,0,.05)',
      gridColumn: full ? '1 / -1' : undefined,
    }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: 10 }}>
        {Icon && <div style={{ color: GOLD }}><Icon size={16} /></div>}
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#1f2937' }}>{title}</div>
          {sub && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 1 }}>{sub}</div>}
        </div>
      </div>
      <div style={{ padding: 20 }}>{children}</div>
    </div>
  )
}

/* ── KPI chips row ───────────────────────────────────────────── */
function KpiChip({ label, value, color = GOLD }) {
  return (
    <div style={{ flex: 1, textAlign: 'center', padding: '12px 8px', borderRight: '1px solid #f3f4f6' }}>
      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginTop: 2 }}>{label}</div>
    </div>
  )
}

/* ── Custom tooltip ──────────────────────────────────────────── */
function CustomTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '8px 14px', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)' }}>
      <p style={{ fontWeight: 700, marginBottom: 4, color: '#1f2937' }}>{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color || '#6b7280' }}>
          {p.name || p.dataKey}: <b>{formatter ? formatter(p.value) : p.value}</b>
        </p>
      ))}
    </div>
  )
}

/* ── Hunter Performance table ────────────────────────────────── */
function HunterTable({ data }) {
  const sorted = [...data].sort((a, b) => b.total_order_value - a.total_order_value)
  return (
    <div className="table-wrap" style={{ margin: -20, marginTop: -21 }}>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Hunter</th>
            <th>Area</th>
            <th>Leads</th>
            <th>Converted</th>
            <th>Conv. Rate</th>
            <th>Stale</th>
            <th>Orders (Appr.)</th>
            <th>Revenue</th>
            <th>Rejection %</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((h, i) => {
            const rankColor = i === 0 ? '#D4AF37' : i === 1 ? '#94a3b8' : i === 2 ? '#cd7f32' : '#6b7280'
            return (
              <tr key={h.hunter_id}>
                <td>
                  <span style={{ fontWeight: 700, fontSize: 15, color: rankColor }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                </td>
                <td>
                  <Link to={`/hunters/${h.hunter_id}`} style={{ fontWeight: 600, color: '#1f2937', textDecoration: 'none' }} className="hover-gold">
                    {h.name}
                  </Link>
                </td>
                <td style={{ fontSize: 12, color: '#6b7280' }}>{h.area}</td>
                <td style={{ textAlign: 'center' }}>{h.total_leads}</td>
                <td style={{ textAlign: 'center', fontWeight: 600, color: '#10b981' }}>{h.converted_leads}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 6, background: '#f3f4f6', borderRadius: 4, minWidth: 60 }}>
                      <div style={{ width: `${Math.min(h.conversion_rate, 100)}%`, height: '100%', background: h.conversion_rate >= 50 ? '#10b981' : h.conversion_rate >= 25 ? '#f59e0b' : '#ef4444', borderRadius: 4 }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 12, color: '#1f2937' }}>{h.conversion_rate}%</span>
                  </div>
                </td>
                <td style={{ textAlign: 'center' }}>
                  {h.stale_lead_count > 0
                    ? <span style={{ fontWeight: 700, color: '#ef4444' }}>{h.stale_lead_count} 🔴</span>
                    : <span style={{ color: '#10b981' }}>0 ✓</span>}
                </td>
                <td style={{ textAlign: 'center' }}>{h.orders_approved}</td>
                <td style={{ fontWeight: 700, color: GOLD }}>{formatINRLakhs(h.total_order_value)}</td>
                <td>
                  <span style={{ color: h.rejection_rate > 30 ? '#ef4444' : '#6b7280', fontWeight: h.rejection_rate > 30 ? 700 : 400 }}>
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

/* ── Territory map table ─────────────────────────────────────── */
const REGION_COLOR = { WEST: '#6366f1', NORTH: '#0ea5e9', SOUTH: '#10b981', EAST: '#f59e0b' }
function TerritoryTable({ data }) {
  const sorted = [...data].sort((a, b) => b.total_order_value - a.total_order_value)
  return (
    <div className="table-wrap" style={{ margin: -20, marginTop: -21 }}>
      <table>
        <thead>
          <tr><th>Territory</th><th>City</th><th>Region</th><th>Leads</th><th>Conversions</th><th>Order Value</th></tr>
        </thead>
        <tbody>
          {sorted.map(t => (
            <tr key={t.territory_id}>
              <td style={{ fontWeight: 600 }}>{t.territory_name}</td>
              <td style={{ color: '#6b7280', fontSize: 12 }}>{t.city}</td>
              <td><span style={{ fontSize: 11, fontWeight: 600, color: REGION_COLOR[t.region] || '#6b7280', background: `${REGION_COLOR[t.region]}18`, padding: '2px 8px', borderRadius: 20 }}>{t.region}</span></td>
              <td style={{ textAlign: 'center' }}>{t.total_leads}</td>
              <td style={{ textAlign: 'center', fontWeight: 600, color: '#10b981' }}>{t.conversions}</td>
              <td style={{ fontWeight: 700, color: GOLD }}>{formatINRLakhs(t.total_order_value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ── Main Analytics Page ─────────────────────────────────────── */
export default function Analytics({ toast }) {
  const [hunterData,    setHunterData]    = useState([])
  const [territoryData, setTerritoryData] = useState([])
  const [orderSummary,  setOrderSummary]  = useState(null)
  const [productData,   setProductData]   = useState([])
  const [loading,       setLoading]       = useState(true)

  useEffect(() => {
    document.title = 'Analytics — StackLogix'
    Promise.all([
      getHunterPerformance(),
      getTerritoryPerformance(),
      getOrderSummary(),
      getProductPerformance(),
    ]).then(([h, t, o, p]) => {
      setHunterData(h); setTerritoryData(t)
      setOrderSummary(o); setProductData(p)
    }).catch(() => toast('Failed to load analytics', 'error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  /* Derived chart data */
  const hunterBarData = hunterData.map(h => ({
    name: h.name.split(' ')[0],
    Converted: h.converted_leads,
    Stale: h.stale_lead_count,
    Revenue: parseFloat((h.total_order_value / 100000).toFixed(1)),
  }))

  const orderStatusData = Object.entries(orderSummary?.orders_by_status || {}).map(([status, count]) => ({ status, count }))
  const productBarData = productData.map(p => ({ category: p.category, Revenue: parseFloat((p.total_revenue / 100000).toFixed(1)), Margin: p.avg_margin_pct }))
  const radarData = hunterData.map(h => ({
    subject: h.name.split(' ')[0],
    Conversion: Math.min(h.conversion_rate, 100),
    'Low Stale': Math.max(0, 100 - h.stale_lead_count * 20),
    'High Value': Math.min((h.total_order_value / 10000), 100),
    'Low Rejection': Math.max(0, 100 - h.rejection_rate * 2),
  }))

  const totalLeads = hunterData.reduce((s, h) => s + h.total_leads, 0)
  const totalConversions = hunterData.reduce((s, h) => s + h.converted_leads, 0)
  const totalRevenue = hunterData.reduce((s, h) => s + h.total_order_value, 0)
  const avgConvRate = hunterData.length > 0 ? (totalConversions / totalLeads * 100).toFixed(1) : 0

  return (
    <div>
      <div className="page-header">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart2 size={22} style={{ color: GOLD }} /> Analytics
        </h1>
        <p>Performance metrics across hunters, territories, orders, and products</p>
      </div>

      {/* Top KPI strip */}
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #2d2d5a)', borderRadius: 12, marginBottom: 20, overflow: 'hidden' }}>
        <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
          {[
            { label: 'Total Leads', value: totalLeads, color: '#e2e8f0' },
            { label: 'Conversions', value: totalConversions, color: '#10b981' },
            { label: 'Conv. Rate', value: `${avgConvRate}%`, color: GOLD },
            { label: 'Total Revenue', value: formatINRLakhs(totalRevenue), color: GOLD },
            { label: 'Avg Approval', value: `${orderSummary?.avg_approval_time_hours || 0}h`, color: '#93c5fd' },
            { label: 'Rejection Rate', value: `${orderSummary?.rejection_rate || 0}%`, color: '#fca5a5' },
          ].map((kpi, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center', padding: '16px 8px', borderRight: i < 5 ? '1px solid rgba(255,255,255,.06)' : 'none' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
              <div style={{ fontSize: 10, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.05em', marginTop: 2 }}>{kpi.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main grid — 2 columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>

        {/* Hunter conversion + stale bar chart */}
        <Section title="Hunter Performance" sub="Conversions vs stale leads per hunter" icon={Users}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hunterBarData} barGap={2} barSize={22}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Converted" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Stale" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Legend iconSize={10} />
            </BarChart>
          </ResponsiveContainer>
        </Section>

        {/* Orders by status donut */}
        <Section title="Order Status Distribution" sub="All time breakdown by approval status" icon={ShoppingCart}>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={orderStatusData} dataKey="count" nameKey="status"
                cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3}
                label={({ status, count }) => `${count}`}>
                {orderStatusData.map(e => <Cell key={e.status} fill={STATUS_COLOR[e.status] || '#94a3b8'} />)}
              </Pie>
              <Legend formatter={val => val.replace('_', ' ')} iconSize={10} />
              <Tooltip formatter={(v, name) => [v, name.replace('_', ' ')]} />
            </PieChart>
          </ResponsiveContainer>
        </Section>

        {/* Revenue by hunter chart */}
        <Section title="Revenue by Hunter (₹L)" sub="Approved order value per hunter (in Lakhs)" icon={Award}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={hunterBarData} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} unit="L" />
              <Tooltip content={<CustomTooltip formatter={v => `₹${v}L`} />} />
              <Bar dataKey="Revenue" radius={[4, 4, 0, 0]}>
                {hunterBarData.map((e, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Section>

        {/* Product revenue donut */}
        <Section title="Revenue by Product Category" sub="Revenue breakdown across jewellery categories" icon={Package}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <ResponsiveContainer width="55%" height={200}>
              <PieChart>
                <Pie data={productBarData} dataKey="Revenue" nameKey="category"
                  cx="50%" cy="50%" outerRadius={80}
                  label={({ category, Revenue }) => `${category}: ₹${Revenue}L`}
                  labelLine={false}>
                  {productBarData.map((e, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(v, name) => [`₹${v}L`, name]} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1 }}>
              {productBarData.map((p, i) => (
                <div key={p.category} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #f3f4f6', fontSize: 13 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: PALETTE[i % PALETTE.length] }} />
                    {p.category}
                  </span>
                  <span style={{ fontWeight: 600, color: GOLD }}>Avg {p.Margin}% margin</span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* Hunter radar chart */}
        {radarData.length > 0 && (
          <Section title="Hunter Balance Radar" sub="Multi-dimensional performance score (100 = best)" icon={TrendingUp}>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={[{ subject: 'Conversion', ...Object.fromEntries(hunterData.map(h => [h.name.split(' ')[0], Math.min(h.conversion_rate, 100)])) },
                { subject: 'Revenue', ...Object.fromEntries(hunterData.map(h => [h.name.split(' ')[0], Math.min(h.total_order_value / 10000, 100)])) },
                { subject: 'Low Stale', ...Object.fromEntries(hunterData.map(h => [h.name.split(' ')[0], Math.max(0, 100 - h.stale_lead_count * 20)])) },
                { subject: 'Activity', ...Object.fromEntries(hunterData.map(h => [h.name.split(' ')[0], Math.max(0, 100 - h.rejection_rate * 2)])) },
              ]}>
                <PolarGrid stroke="#f3f4f6" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9, fill: '#9ca3af' }} />
                {hunterData.map((h, i) => (
                  <Radar key={h.hunter_id} name={h.name.split(' ')[0]} dataKey={h.name.split(' ')[0]}
                    stroke={PALETTE[i % PALETTE.length]} fill={PALETTE[i % PALETTE.length]} fillOpacity={0.1} />
                ))}
                <Legend iconSize={10} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </Section>
        )}

        {/* Order summary metrics */}
        <Section title="Approval Pipeline Metrics" sub="Efficiency of the order approval process" icon={ShoppingCart}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { label: 'Avg Approval Time', value: `${orderSummary?.avg_approval_time_hours || 0} hrs`, color: '#3b82f6' },
              { label: 'Rejection Rate', value: `${orderSummary?.rejection_rate || 0}%`, color: '#ef4444' },
              { label: 'Rework Rate', value: `${orderSummary?.rework_rate || 0}%`, color: '#f59e0b' },
              { label: 'Pending Value', value: formatINRLakhs(orderSummary?.total_pending_value || 0), color: GOLD },
            ].map(m => (
              <div key={m.label} style={{ padding: '14px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4, letterSpacing: '.04em' }}>{m.label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* Full-width: Hunter leaderboard */}
      <div style={{ marginBottom: 16 }}>
        <Section title="Hunter Leaderboard" sub="Ranked by approved order revenue" icon={Award} full>
          <HunterTable data={hunterData} />
        </Section>
      </div>

      {/* Full-width: Territory table */}
      <Section title="Territory Performance" sub="Leads, conversions and revenue by territory" icon={BarChart2} full>
        <TerritoryTable data={territoryData} />
      </Section>
    </div>
  )
}

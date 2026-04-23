import { useEffect, useState, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts'
import { Users, AlertCircle, Clock, UserCheck, TrendingUp, IndianRupee, Activity } from 'lucide-react'
import {
  getDashboardStats, getLeadsPipeline, getOrders, getHunters,
  getStaleLeads, getActivityLog
} from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, formatINRLakhs, timeAgo, daysAgo } from '../utils'

/* ── Color maps ──────────────────────────────────────────────── */
const STAGE_COLORS = {
  UNASSIGNED: '#94a3b8', ASSIGNED: '#3b82f6',
  IN_PROGRESS: '#f59e0b', CONVERTED: '#10b981', LOST: '#ef4444',
}
const STATUS_COLORS = {
  DRAFT: '#94a3b8', PENDING_APPROVAL: '#f59e0b',
  APPROVED: '#10b981', REJECTED: '#ef4444', REWORK: '#8b5cf6',
}
const STAGE_LABELS = {
  UNASSIGNED: 'Unassigned', ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress', CONVERTED: 'Converted', LOST: 'Lost',
}

/* ── KPI Card ────────────────────────────────────────────────── */
function KPICard({ label, value, icon: Icon, accent, link, alert }) {
  const nav = useNavigate()
  return (
    <div
      className="kpi-card"
      style={{ '--kpi-accent': accent, cursor: link ? 'pointer' : 'default' }}
      onClick={() => link && nav(link)}
    >
      <div className="kpi-icon"><Icon size={36} /></div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value" style={alert ? { color: '#ef4444' } : {}}>{value}</div>
    </div>
  )
}

/* ── Custom chart tooltips ───────────────────────────────────── */
function PipelineTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid var(--color-border)', borderRadius: 8, padding: '8px 14px', fontSize: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 2 }}>{STAGE_LABELS[label] ?? label}</p>
      <p>Leads: <b>{payload[0]?.value}</b></p>
    </div>
  )
}

/* ── Stale Leads Widget ──────────────────────────────────────── */
function StaleLeadsWidget({ staleLeads, loading }) {
  const nav = useNavigate()
  if (loading) return <div style={{padding:20}}><Spinner /></div>
  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="card-header">
        <span className="card-title" style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: 6 }}>
          <AlertCircle size={15} /> Stale Leads
        </span>
        <Link to="/leads?stage=IN_PROGRESS" style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>View All Stale →</Link>
      </div>
      {staleLeads.length === 0 ? (
        <div className="empty-state" style={{ padding: '20px 16px' }}>
          <p style={{ color: '#10b981' }}>🎯 Your team is on track — no stale leads!</p>
        </div>
      ) : (
        <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Store</th>
                <th>Hunter</th>
                <th>Days Stale</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {staleLeads.slice(0, 5).map(l => (
                <tr key={l.lead_id}
                  style={{ background: l.days_stale > 14 ? 'rgba(239,68,68,.05)' : undefined }}>
                  <td>
                    <Link to={`/leads/${l.lead_id}`} style={{ fontWeight: 600, color: '#1f2937', textDecoration: 'none', fontSize: 13 }}>
                      {l.store_name}
                    </Link>
                  </td>
                  <td style={{ fontSize: 12, color: '#6b7280' }}>{l.assigned_hunter_name || '—'}</td>
                  <td>
                    <span style={{ fontSize: 12, fontWeight: 700, color: l.days_stale > 14 ? '#ef4444' : '#f59e0b' }}>
                      {l.days_stale === 999 ? '—' : `${l.days_stale}d`}
                      {l.days_stale > 14 ? ' 🔴' : ' 🟡'}
                    </span>
                  </td>
                  <td><Badge value={l.stage} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ── Hunter Workload Widget ──────────────────────────────────── */
function HunterWorkloadWidget({ hunters }) {
  const nav = useNavigate()
  const hunterPreview = [...hunters]
    .sort((a, b) => {
      const aLoad = (a.current_load ?? a.cur_leads ?? 0) / (a.capacity || 10)
      const bLoad = (b.current_load ?? b.cur_leads ?? 0) / (b.capacity || 10)
      return bLoad - aLoad
    })
    .slice(0, 6)
  return (
    <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="card-header">
        <span className="card-title">Hunter Workload</span>
        <Link to="/hunters" style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>View All →</Link>
      </div>
      <div style={{ padding: '16px 16px 16px', maxHeight: 380, overflowY: 'auto' }}>
        {hunterPreview.map(h => {
          const pct = Math.round(((h.current_load ?? h.cur_leads ?? 0) / (h.capacity || 10)) * 100)
          const barColor = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'
          return (
            <div key={h.hunter_id} style={{ marginBottom: 14, cursor: 'pointer' }}
              onClick={() => nav(`/hunters/${h.hunter_id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>{h.name}</span>
                <span style={{ fontSize: 12, color: '#6b7280' }}>{h.current_load}/{h.capacity}</span>
              </div>
              <div style={{ height: 6, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: barColor, borderRadius: 4, transition: 'width .5s ease' }} />
              </div>
              <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>{h.assigned_area ?? h.primary_city} — {pct}%</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Activity Feed Widget ────────────────────────────────────── */
const ACTION_ICON_MAP = {
  ASSIGNED: '🔗', REASSIGNED: '🔄', STAGE_CHANGED: '📊',
  APPROVED: '✅', REJECTED: '❌', REWORK: '🔁',
  NOTE_ADDED: '📝', CREATED: '✨', ESCALATED: '🚨',
}
function ActivityFeed({ items }) {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Activity size={15} /> Recent Activity
        </span>
        <Link to="/activity-log" style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>View Full Log →</Link>
      </div>
      <div style={{ padding: '4px 0 8px' }}>
        {items.length === 0 ? (
          <div className="empty-state"><p>No recent activity</p></div>
        ) : items.map(a => (
          <div key={a.id ?? a.activity_id} style={{
            display: 'flex', gap: 12, alignItems: 'flex-start',
            padding: '10px 16px', borderBottom: '1px solid var(--color-border-light)',
          }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>{ACTION_ICON_MAP[a.action] || '📌'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: '#1f2937' }}>
                <b>{a.actor_name}</b> {a.action.toLowerCase().replace('_', ' ')} on{' '}
                <span style={{ color: '#6b7280' }}>{a.entity_type} {a.entity_id}</span>
                {a.new_value && <span style={{ color: '#10b981' }}> → {a.new_value}</span>}
              </div>
              {a.note && <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>"{a.note}"</div>}
            </div>
            <span style={{ fontSize: 11, color: '#9ca3af', flexShrink: 0, whiteSpace: 'nowrap' }}>
              {timeAgo(a.timestamp)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Main Dashboard ──────────────────────────────────────────── */
export default function Dashboard({ toast }) {
  const [stats, setStats]         = useState(null)
  const [pipeline, setPipeline]   = useState([])
  const [pendingOrders, setPendingOrders] = useState([])
  const [hunters, setHunters]     = useState([])
  const [staleLeads, setStaleLeads] = useState([])
  const [activities, setActivities] = useState([])
  const [ordersByStatus, setOrdersByStatus] = useState([])
  const [loading, setLoading]     = useState(true)
  const nav = useNavigate()

  useEffect(() => {
    document.title = 'Dashboard — StackLogix'
    Promise.all([
      getDashboardStats(),
      getLeadsPipeline(),
      getOrders({ status: 'PENDING_APPROVAL', limit: 10 }),
      getHunters(),
      getStaleLeads(),
      getActivityLog({ limit: 10 }),
    ]).then(([s, p, pending, h, stale, acts]) => {
      setStats(s)
      setPipeline(p)
      const pendingItems = pending?.items ?? (Array.isArray(pending) ? pending : [])
      setPendingOrders(pendingItems.slice(0, 5))
      setHunters(h)
      setStaleLeads(stale)
      setActivities(acts.items || [])
      // Donut data — use pre-aggregated breakdown from stats
      setOrdersByStatus(s?.order_status_breakdown || [])
    }).catch(() => toast('Failed to load dashboard data', 'error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  const KPIs = [
    { label: 'Total Leads', value: stats?.total_leads ?? 0, icon: Users, accent: '#D4AF37', link: '/leads' },
    { label: 'Unassigned Leads', value: stats?.unassigned_leads ?? 0, icon: AlertCircle, accent: '#ef4444', link: '/leads', alert: (stats?.unassigned_leads ?? 0) > 0 },
    { label: 'Pending Approvals', value: stats?.pending_approvals ?? 0, icon: Clock, accent: '#f59e0b', link: '/orders', alert: (stats?.pending_approvals ?? 0) > 0 },
    { label: 'Active Hunters', value: stats?.active_hunters ?? 0, icon: UserCheck, accent: '#10b981', link: '/hunters' },
    { label: 'Conversions (Month)', value: stats?.converted_leads_this_month ?? 0, icon: TrendingUp, accent: '#3b82f6', link: '/leads' },
    { label: 'Pending Order Value', value: formatINRLakhs(stats?.total_order_value_pending ?? 0), icon: IndianRupee, accent: '#B8860B', link: '/orders' },
  ]

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Operational cockpit — jewellery sales pipeline</p>
      </div>

      {/* Row 1 — KPIs */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        {KPIs.map(kpi => <KPICard key={kpi.label} {...kpi} />)}
      </div>

      {/* Row 2 — Pipeline chart + Donut */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Pipeline bar chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Lead Pipeline by Stage</span>
          </div>
          <div className="card-body" style={{ padding: '16px 16px 8px' }}>
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={pipeline} barSize={36}
                onClick={d => d?.activePayload && nav(`/leads?stage=${d.activePayload[0].payload.stage}`)}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickFormatter={s => STAGE_LABELS[s] ?? s} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<PipelineTooltip />} cursor={{ fill: 'rgba(0,0,0,.04)' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} style={{ cursor: 'pointer' }}>
                  {pipeline.map(e => <Cell key={e.stage} fill={STAGE_COLORS[e.stage] ?? '#D4AF37'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Orders donut */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Orders by Status</span>
          </div>
          <div className="card-body" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie data={ordersByStatus} dataKey="count" nameKey="status"
                  cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                  paddingAngle={3} label={({ status, count }) => `${count}`}>
                  {ordersByStatus.map(e => (
                    <Cell key={e.status} fill={STATUS_COLORS[e.status] ?? '#94a3b8'} />
                  ))}
                </Pie>
                <Legend formatter={val => val.replace('_', ' ')} iconSize={10} />
                <Tooltip formatter={(val, name) => [val, name?.replace('_', ' ')]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3 — Stale + Pending + Hunter Workload */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16, alignItems: 'stretch' }}>
        {/* Stale leads */}
        <StaleLeadsWidget staleLeads={staleLeads} loading={false} />

        {/* Pending approvals */}
        <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <span className="card-title">Pending Approvals</span>
            <Link to="/orders?status=PENDING_APPROVAL" style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>View All →</Link>
          </div>
          {pendingOrders.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 16px' }}>
              <p>No pending orders 🎉</p>
            </div>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>SO#</th>
                    <th>Store</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pendingOrders.map(o => {
                    const days = daysAgo(o.created_at)
                    return (
                      <tr key={o.so_id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{o.so_id}</td>
                        <td style={{ fontWeight: 600, fontSize: 13 }}>{o.store_name}</td>
                        <td style={{ fontWeight: 600, color: '#D4AF37', fontSize: 13 }}>{formatINR(o.total_amount)}</td>
                        <td>
                          <Link to="/orders" style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>Review →</Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Hunter workload */}
        <HunterWorkloadWidget hunters={hunters} />
      </div>

      {/* Row 4 — Activity Feed */}
      <ActivityFeed items={activities} />
    </div>
  )
}

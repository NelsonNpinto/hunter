import { useEffect, useState } from 'react'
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
import { formatINR, formatINRLakhs, timeAgo } from '../utils'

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

const cardCls = "bg-surface border border-border rounded-lg shadow-card"
const cardHeaderCls = "flex items-center justify-between px-5 py-4 border-b border-border"
const cardTitleCls = "text-sm font-semibold text-txt"

/* ── KPI Card ──────────────────────────────────────────────── */
function KPICard({ label, value, icon: Icon, accent, link, alert }) {
  const nav = useNavigate()
  return (
    <div
      className="bg-surface border border-border rounded-lg p-5 shadow-card relative overflow-hidden transition-all duration-150 group"
      style={{ cursor: link ? 'pointer' : 'default', borderTop: `3px solid ${accent}` }}
      onClick={() => link && nav(link)}
    >
      <div className="text-[13px] font-medium text-txt-muted mb-2 group-hover:text-gold transition-colors">{label}</div>
      <div className="text-[28px] font-extrabold" style={{ color: alert ? '#ef4444' : accent }}>{value}</div>
      <div className="absolute right-4 top-4 opacity-10" style={{ color: accent }}>
        <Icon size={40} />
      </div>
    </div>
  )
}

function PipelineTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border rounded-lg px-3.5 py-2 text-xs">
      <p className="font-semibold mb-0.5">{STAGE_LABELS[label] ?? label}</p>
      <p>Leads: <b>{payload[0]?.value}</b></p>
    </div>
  )
}

/* ── Stale Leads Widget ──────────────────────────────────── */
function StaleLeadsWidget({ staleLeads }) {
  return (
    <div className={`${cardCls} h-full flex flex-col`}>
      <div className={cardHeaderCls}>
        <span className="flex items-center gap-1.5 text-danger font-semibold text-sm">
          <AlertCircle size={15} /> Stale Leads
        </span>
        <Link to="/leads?stage=IN_PROGRESS" className="text-xs text-info hover:underline">View All Stale →</Link>
      </div>
      {staleLeads.length === 0 ? (
        <div className="text-center py-5 px-4 text-txt-muted">
          <p className="text-success text-sm">🎯 Your team is on track — no stale leads!</p>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full border-collapse">
            <thead><tr><th>Store</th><th>Hunter</th><th>Days Stale</th><th>Stage</th></tr></thead>
            <tbody>
              {staleLeads.slice(0, 5).map(l => (
                <tr key={l.lead_id} style={{ background: l.days_stale > 14 ? 'rgba(239,68,68,.05)' : undefined }}>
                  <td>
                    <Link to={`/leads/${l.lead_id}`} className="font-semibold text-txt text-[13px] hover:text-gold transition-colors">{l.store_name}</Link>
                  </td>
                  <td className="text-xs text-txt-muted">{l.assigned_hunter_name || '—'}</td>
                  <td>
                    <span className="text-xs font-bold" style={{ color: l.days_stale > 14 ? '#ef4444' : '#f59e0b' }}>
                      {l.days_stale === 999 ? '—' : `${l.days_stale}d`} {l.days_stale > 14 ? '🔴' : '🟡'}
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

/* ── Hunter Workload Widget ──────────────────────────────── */
function HunterWorkloadWidget({ hunters }) {
  const nav = useNavigate()
  const hunterPreview = [...hunters]
    .sort((a, b) => {
      const aLoad = (a.current_load ?? a.cur_leads ?? 0) / (a.capacity || 10)
      const bLoad = (b.current_load ?? b.cur_leads ?? 0) / (b.capacity || 10)
      return bLoad - aLoad
    }).slice(0, 6)

  return (
    <div className={`${cardCls} h-full flex flex-col`}>
      <div className={cardHeaderCls}>
        <span className={cardTitleCls}>Hunter Workload</span>
        <Link to="/hunters" className="text-xs text-info hover:underline">View All →</Link>
      </div>
      <div className="p-4 max-h-[380px] overflow-y-auto">
        {hunterPreview.map(h => {
          const pct = Math.round(((h.current_load ?? h.cur_leads ?? 0) / (h.capacity || 10)) * 100)
          const barColor = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'
          return (
            <div key={h.hunter_id} className="mb-3.5 cursor-pointer" onClick={() => nav(`/hunters/${h.hunter_id}`)}>
              <div className="flex justify-between mb-1">
                <span className="text-[13px] font-semibold text-txt">{h.name}</span>
                <span className="text-xs text-txt-muted">{h.current_load}/{h.capacity}</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-[width] duration-500"
                     style={{ width: `${Math.min(pct, 100)}%`, background: barColor }} />
              </div>
              <div className="text-[10px] text-txt-faint mt-0.5">{h.assigned_area ?? h.primary_city} — {pct}%</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Activity Feed ───────────────────────────────────────── */
const ACTION_ICON_MAP = {
  ASSIGNED: '🔗', REASSIGNED: '🔄', STAGE_CHANGED: '📊',
  APPROVED: '✅', REJECTED: '❌', REWORK: '🔁',
  NOTE_ADDED: '📝', CREATED: '✨', ESCALATED: '🚨',
}
function ActivityFeed({ items }) {
  return (
    <div className={cardCls}>
      <div className={cardHeaderCls}>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-txt">
          <Activity size={15} /> Recent Activity
        </span>
        <Link to="/activity-log" className="text-xs text-info hover:underline">View Full Log →</Link>
      </div>
      <div className="py-1">
        {items.length === 0 ? (
          <div className="text-center py-8 text-txt-muted text-sm">No recent activity</div>
        ) : items.map(a => (
          <div key={a.id ?? a.activity_id} className="flex gap-3 items-start px-4 py-2.5 border-b border-border-light">
            <span className="text-base shrink-0">{ACTION_ICON_MAP[a.action] || '📌'}</span>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] text-txt">
                <b>{a.actor_name}</b> {a.action.toLowerCase().replace('_', ' ')} on{' '}
                <span className="text-txt-muted">{a.entity_type} {a.entity_id}</span>
                {a.new_value && <span className="text-success"> → {a.new_value}</span>}
              </div>
              {a.note && <div className="text-[11px] text-txt-faint mt-0.5">"{a.note}"</div>}
            </div>
            <span className="text-[11px] text-txt-faint shrink-0 whitespace-nowrap">{timeAgo(a.timestamp)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Dashboard ───────────────────────────────────────────── */
export default function Dashboard({ toast }) {
  const [stats, setStats]             = useState(null)
  const [pipeline, setPipeline]       = useState([])
  const [pendingOrders, setPendingOrders] = useState([])
  const [hunters, setHunters]         = useState([])
  const [staleLeads, setStaleLeads]   = useState([])
  const [activities, setActivities]   = useState([])
  const [ordersByStatus, setOrdersByStatus] = useState([])
  const [loading, setLoading]         = useState(true)
  const nav = useNavigate()

  useEffect(() => {
    document.title = 'Dashboard — StackLogix'
    Promise.all([
      getDashboardStats(), getLeadsPipeline(),
      getOrders({ status: 'PENDING_APPROVAL', limit: 10 }),
      getHunters(), getStaleLeads(), getActivityLog({ limit: 10 }),
    ]).then(([s, p, pending, h, stale, acts]) => {
      setStats(s); setPipeline(p)
      const pendingItems = pending?.items ?? (Array.isArray(pending) ? pending : [])
      setPendingOrders(pendingItems.slice(0, 5))
      setHunters(h); setStaleLeads(stale)
      setActivities(acts.items || [])
      setOrdersByStatus(s?.order_status_breakdown || [])
    }).catch(() => toast('Failed to load dashboard data', 'error'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  const KPIs = [
    { label: 'Total Leads',        value: stats?.total_leads ?? 0,               icon: Users,       accent: '#D4AF37', link: '/leads' },
    { label: 'Unassigned Leads',   value: stats?.unassigned_leads ?? 0,          icon: AlertCircle, accent: '#ef4444', link: '/leads', alert: (stats?.unassigned_leads ?? 0) > 0 },
    { label: 'Pending Approvals',  value: stats?.pending_approvals ?? 0,         icon: Clock,       accent: '#f59e0b', link: '/orders', alert: (stats?.pending_approvals ?? 0) > 0 },
    { label: 'Active Hunters',     value: stats?.active_hunters ?? 0,            icon: UserCheck,   accent: '#10b981', link: '/hunters' },
    { label: 'Conversions (Month)',value: stats?.converted_leads_this_month ?? 0,icon: TrendingUp,  accent: '#3b82f6', link: '/leads' },
    { label: 'Pending Order Value',value: formatINRLakhs(stats?.total_order_value_pending ?? 0), icon: IndianRupee, accent: '#B8860B', link: '/orders' },
  ]

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold text-txt">Dashboard</h1>
          <p className="text-[13px] text-txt-muted mt-0.5">Operational cockpit — jewellery sales pipeline</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4 mb-5">
        {KPIs.map(kpi => <KPICard key={kpi.label} {...kpi} />)}
      </div>

      {/* Row 2 — Charts */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className={cardCls}>
          <div className={cardHeaderCls}><span className={cardTitleCls}>Lead Pipeline by Stage</span></div>
          <div className="p-4 pt-4 pb-2">
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={pipeline} barSize={36}
                onClick={d => d?.activePayload && nav(`/leads?stage=${d.activePayload[0].payload.stage}`)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize:11, fill:'#6b7280' }} tickFormatter={s => STAGE_LABELS[s] ?? s} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<PipelineTooltip />} cursor={{ fill: 'rgba(0,0,0,.04)' }} />
                <Bar dataKey="count" radius={[4,4,0,0]} style={{ cursor:'pointer' }}>
                  {pipeline.map(e => <Cell key={e.stage} fill={STAGE_COLORS[e.stage] ?? '#D4AF37'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardCls}>
          <div className={cardHeaderCls}><span className={cardTitleCls}>Orders by Status</span></div>
          <div className="p-4 flex items-center justify-center">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie data={ordersByStatus} dataKey="count" nameKey="status"
                  cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}
                  label={({ count }) => `${count}`}>
                  {ordersByStatus.map(e => <Cell key={e.status} fill={STATUS_COLORS[e.status] ?? '#94a3b8'} />)}
                </Pie>
                <Legend formatter={val => val.replace('_',' ')} iconSize={10} />
                <Tooltip formatter={(val, name) => [val, name?.replace('_',' ')]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3 — Stale + Pending + Workload */}
      <div className="grid grid-cols-3 gap-4 mb-4 items-stretch">
        <StaleLeadsWidget staleLeads={staleLeads} />

        <div className={`${cardCls} h-full flex flex-col`}>
          <div className={cardHeaderCls}>
            <span className={cardTitleCls}>Pending Approvals</span>
            <Link to="/orders?status=PENDING_APPROVAL" className="text-xs text-info hover:underline">View All →</Link>
          </div>
          {pendingOrders.length === 0 ? (
            <div className="text-center py-5 px-4 text-txt-muted text-sm">No pending orders 🎉</div>
          ) : (
            <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
              <table className="w-full border-collapse">
                <thead><tr><th>SO#</th><th>Store</th><th>Amount</th><th></th></tr></thead>
                <tbody>
                  {pendingOrders.map(o => (
                    <tr key={o.so_id}>
                      <td className="font-mono text-xs">{o.so_id}</td>
                      <td className="font-semibold text-[13px]">{o.store_name}</td>
                      <td className="font-semibold text-gold text-[13px]">{formatINR(o.total_amount)}</td>
                      <td><Link to="/orders" className="text-xs text-info hover:underline">Review →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <HunterWorkloadWidget hunters={hunters} />
      </div>

      {/* Row 4 — Activity */}
      <ActivityFeed items={activities} />
    </div>
  )
}

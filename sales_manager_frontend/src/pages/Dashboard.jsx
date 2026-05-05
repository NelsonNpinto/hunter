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

const cardCls = "bg-white rounded-[18px]"
const cardBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const cardHeaderCls = "flex items-center justify-between px-[24px] py-[17px]"
const cardHeaderBorder = { borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }
const cardTitleCls = "text-[17px] font-semibold text-[#1d1d1f] tracking-[-0.374px] leading-[1.24]"
const sfProText = { fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }
const sfProDisplay = { fontFamily: 'SF Pro Display, system-ui, -apple-system, sans-serif' }

/* ── KPI Card ──────────────────────────────────────────────── */
function KPICard({ label, value, icon: Icon, accent, link, alert }) {
  const nav = useNavigate()
  return (
    <div
      className="bg-white rounded-[18px] p-[24px] transition-all duration-150 group cursor-pointer"
      style={{ 
        ...cardBorder,
        cursor: link ? 'pointer' : 'default'
      }}
      onClick={() => link && nav(link)}
    >
      <div className="flex items-center gap-2 mb-[12px]">
        <Icon size={16} style={{ color: accent }} className="shrink-0" />
        <div className="text-[14px] font-normal text-[#7a7a7a] tracking-[-0.224px] leading-[1.43]"
             style={sfProText}>{label}</div>
      </div>
      <div className="text-[40px] font-semibold tracking-[0px] leading-[1.1]" 
           style={{ color: alert ? '#ef4444' : '#1d1d1f', ...sfProDisplay }}>{value}</div>
    </div>
  )
}

function PipelineTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white rounded-[11px] px-[14px] py-[8px] text-[14px]"
         style={{ ...cardBorder, ...sfProText }}>
      <p className="font-semibold mb-0.5 tracking-[-0.224px] leading-[1.29]">{STAGE_LABELS[label] ?? label}</p>
      <p className="tracking-[-0.224px] leading-[1.43]">Leads: <b>{payload[0]?.value}</b></p>
    </div>
  )
}

/* ── Stale Leads Widget ──────────────────────────────────── */
function StaleLeadsWidget({ staleLeads }) {
  return (
    <div className={`${cardCls} h-full flex flex-col`} style={cardBorder}>
      <div className={cardHeaderCls} style={cardHeaderBorder}>
        <span className="flex items-center gap-1.5 text-[#ef4444] font-semibold text-[17px] tracking-[-0.374px]"
              style={sfProText}>
          <AlertCircle size={15} /> Stale Leads
        </span>
        <Link to="/leads?stage=IN_PROGRESS" 
              className="text-[14px] text-[#0066cc] no-underline hover:text-[#0071e3] tracking-[-0.224px]"
              style={sfProText}>View All Stale →</Link>
      </div>
      {staleLeads.length === 0 ? (
        <div className="text-center py-[24px] px-[24px] text-[#7a7a7a]" style={sfProText}>
          <p className="text-[#10b981] text-[17px] tracking-[-0.374px]">🎯 Your team is on track — no stale leads!</p>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full border-collapse">
            <thead><tr><th style={sfProText}>Store</th><th style={sfProText}>Hunter</th><th style={sfProText}>Days Stale</th><th style={sfProText}>Stage</th></tr></thead>
            <tbody>
              {staleLeads.slice(0, 5).map(l => (
                <tr key={l.lead_id} style={{ background: l.days_stale > 14 ? 'rgba(239,68,68,.05)' : undefined }}>
                  <td>
                    <Link to={`/leads/${l.lead_id}`} 
                          className="font-semibold text-[#1d1d1f] text-[14px] no-underline hover:text-[#0066cc] tracking-[-0.224px] transition-colors"
                          style={sfProText}>{l.store_name}</Link>
                  </td>
                  <td className="text-[12px] text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>{l.assigned_hunter_name || '—'}</td>
                  <td>
                    <span className="text-[12px] font-semibold tracking-[-0.12px]" style={{ color: l.days_stale > 14 ? '#ef4444' : '#f59e0b', ...sfProText }}>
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
    <div className={`${cardCls} h-full flex flex-col`} style={cardBorder}>
      <div className={cardHeaderCls} style={cardHeaderBorder}>
        <span className={cardTitleCls} style={sfProText}>Hunter Workload</span>
        <Link to="/hunters" 
              className="text-[14px] text-[#0066cc] no-underline hover:text-[#0071e3] tracking-[-0.224px]"
              style={sfProText}>View All →</Link>
      </div>
      <div className="p-[24px] max-h-[380px] overflow-y-auto">
        {hunterPreview.map(h => {
          const pct = Math.round(((h.current_load ?? h.cur_leads ?? 0) / (h.capacity || 10)) * 100)
          const barColor = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'
          return (
            <div key={h.hunter_id} className="mb-[12px] cursor-pointer" onClick={() => nav(`/hunters/${h.hunter_id}`)}>
              <div className="flex justify-between mb-1">
                <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.224px]" style={sfProText}>{h.name}</span>
                <span className="text-[12px] text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>{h.current_load}/{h.capacity}</span>
              </div>
              <div className="h-[5px] bg-[#f0f0f0] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-[width] duration-500"
                     style={{ width: `${Math.min(pct, 100)}%`, background: barColor }} />
              </div>
              <div className="text-[10px] text-[#7a7a7a] tracking-[-0.08px] mt-0.5" style={sfProText}>{h.assigned_area ?? h.primary_city} — {pct}%</div>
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
    <div className={cardCls} style={cardBorder}>
      <div className={cardHeaderCls} style={cardHeaderBorder}>
        <span className="flex items-center gap-1.5 text-[17px] font-semibold text-[#1d1d1f] tracking-[-0.374px]"
              style={sfProText}>
          <Activity size={15} /> Recent Activity
        </span>
        <Link to="/activity-log" 
              className="text-[14px] text-[#0066cc] no-underline hover:text-[#0071e3] tracking-[-0.224px]"
              style={sfProText}>View Full Log →</Link>
      </div>
      <div className="py-1">
        {items.length === 0 ? (
          <div className="text-center py-[32px] text-[#7a7a7a] text-[17px] tracking-[-0.374px]" style={sfProText}>No recent activity</div>
        ) : items.map(a => (
          <div key={a.id ?? a.activity_id} className="flex gap-3 items-start px-[24px] py-[12px] border-b border-[#f0f0f0]">
            <span className="text-base shrink-0">{ACTION_ICON_MAP[a.action] || '📌'}</span>
            <div className="flex-1 min-w-0">
              <div className="text-[14px] text-[#1d1d1f] tracking-[-0.224px]" style={sfProText}>
                <b>{a.actor_name}</b> {a.action.toLowerCase().replace('_', ' ')} on{' '}
                <span className="text-[#7a7a7a]">{a.entity_type} {a.entity_id}</span>
                {a.new_value && <span className="text-[#10b981]"> → {a.new_value}</span>}
              </div>
              {a.note && <div className="text-[10px] text-[#7a7a7a] tracking-[-0.08px] mt-0.5" style={sfProText}>"{a.note}"</div>}
            </div>
            <span className="text-[10px] text-[#7a7a7a] tracking-[-0.08px] shrink-0 whitespace-nowrap" style={sfProText}>{timeAgo(a.timestamp)}</span>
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
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]"
              style={sfProDisplay}>Dashboard</h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]"
             style={sfProText}>Operational cockpit — jewellery sales pipeline</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[32px] mb-[32px]">
        {KPIs.map(kpi => <KPICard key={kpi.label} {...kpi} />)}
      </div>

      {/* Row 2 — Charts */}
      <div className="grid grid-cols-2 gap-[32px] mb-[32px]">
        <div className={cardCls} style={cardBorder}>
          <div className={cardHeaderCls} style={cardHeaderBorder}><span className={cardTitleCls} style={sfProText}>Lead Pipeline by Stage</span></div>
          <div className="p-[24px] pt-[24px] pb-[12px]">
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={pipeline} barSize={32}
                onClick={d => d?.activePayload && nav(`/leads?stage=${d.activePayload[0].payload.stage}`)}>
                <CartesianGrid strokeDasharray="0" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="stage" 
                       tick={{ fontSize:12, fill:'#7a7a7a', fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }} 
                       tickFormatter={s => STAGE_LABELS[s] ?? s} 
                       axisLine={false} 
                       tickLine={false} />
                <YAxis tick={{ fontSize:12, fill:'#7a7a7a', fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }} 
                       axisLine={false} 
                       tickLine={false} 
                       allowDecimals={false} />
                <Tooltip content={<PipelineTooltip />} cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                <Bar dataKey="count" radius={[8,8,0,0]} style={{ cursor:'pointer' }}>
                  {pipeline.map(e => <Cell key={e.stage} fill={STAGE_COLORS[e.stage] ?? '#0066cc'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardCls} style={cardBorder}>
          <div className={cardHeaderCls} style={cardHeaderBorder}><span className={cardTitleCls} style={sfProText}>Orders by Status</span></div>
          <div className="p-[24px] flex items-center justify-center">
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
      <div className="grid grid-cols-3 gap-[32px] mb-[32px] items-stretch">
        <StaleLeadsWidget staleLeads={staleLeads} />

        <div className={`${cardCls} h-full flex flex-col`} style={cardBorder}>
          <div className={cardHeaderCls} style={cardHeaderBorder}>
            <span className={cardTitleCls} style={sfProText}>Pending Approvals</span>
            <Link to="/orders?status=PENDING_APPROVAL" 
                  className="text-[14px] text-[#0066cc] no-underline hover:text-[#0071e3] tracking-[-0.224px]"
                  style={sfProText}>View All →</Link>
          </div>
          {pendingOrders.length === 0 ? (
            <div className="text-center py-[24px] px-[24px] text-[#7a7a7a] text-[17px] tracking-[-0.374px]" style={sfProText}>No pending orders 🎉</div>
          ) : (
            <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
              <table className="w-full border-collapse">
                <thead><tr><th style={sfProText}>SO#</th><th style={sfProText}>Store</th><th style={sfProText}>Amount</th><th style={sfProText}></th></tr></thead>
                <tbody>
                  {pendingOrders.map(o => (
                    <tr key={o.so_id}>
                      <td className="font-mono text-[12px] tracking-[-0.12px]" style={sfProText}>{o.so_id}</td>
                      <td className="font-semibold text-[14px] tracking-[-0.224px]" style={sfProText}>{o.store_name}</td>
                      <td className="font-semibold text-[#0066cc] text-[14px] tracking-[-0.224px]" style={sfProText}>{formatINR(o.total_amount)}</td>
                      <td><Link to="/orders" 
                                className="text-[12px] text-[#0066cc] no-underline hover:text-[#0071e3] tracking-[-0.12px]"
                                style={sfProText}>Review →</Link></td>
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

import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, ChevronLeft, ChevronRight, TrendingUp, ShoppingCart,
  MapPin, Phone, Users, AlertTriangle, CheckCircle,
  FileText, Activity, BarChart2, Award
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts'
import { getHunter, addNote } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, formatINRLakhs, timeAgo, fmtDate, daysAgo } from '../utils'

const STAGE_COLORS = {
  NEW: '#94a3b8', QUALIFIED: '#3b82f6',
  NEGOTIATION: '#f59e0b', CONVERTED: '#10b981', LOST: '#ef4444',
}

/* ── Paginator ───────────────────────────────────────────────── */
const PAGE_SIZE = 15
function Paginator({ total, page, setPage }) {
  const totalPages = Math.ceil(total / PAGE_SIZE)
  if (totalPages <= 1) return null
  const from = (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
      <span style={{ color: '#6b7280' }}>{from}–{to} of {total}</span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
          <ChevronLeft size={14} />
        </button>
        <span style={{ padding: '4px 10px', fontWeight: 600, color: '#374151' }}>{page} / {totalPages}</span>
        <button className="btn btn-ghost btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}

/* ── Stat card ───────────────────────────────────────────────── */
function StatCard({ label, value, sub, accent = '#D4AF37', icon: Icon }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid var(--color-border)',
      borderRadius: 10, padding: '16px 20px',
      borderLeft: `4px solid ${accent}`,
      boxShadow: '0 1px 4px rgba(0,0,0,.06)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{label}</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: accent }}>{value}</div>
          {sub && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{sub}</div>}
        </div>
        {Icon && (
          <div style={{ width: 36, height: 36, borderRadius: 8, background: `${accent}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent }}>
            <Icon size={18} />
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Capacity bar ────────────────────────────────────────────── */
function CapBar({ label, value, max }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  const color = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: '#6b7280' }}>{label}</span>
        <span style={{ fontWeight: 600, color }}>{value}/{max} ({pct}%)</span>
      </div>
      <div style={{ height: 8, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: color, borderRadius: 4, transition: 'width .5s ease' }} />
      </div>
    </div>
  )
}

/* ── Notes tab ───────────────────────────────────────────────── */
const NOTE_TYPE_COLOR = {
  GENERAL: '#6b7280', COACHING: '#3b82f6', ESCALATION: '#ef4444', REVIEW: '#D4AF37'
}

function NotesTab({ hunterId, notes, reload, toast }) {
  const [text, setText] = useState('')
  const [noteType, setNoteType] = useState('GENERAL')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!text.trim()) return
    setSaving(true)
    try {
      await addNote({ entity_type: 'HUNTER', entity_id: hunterId, note_text: text, note_type: noteType })
      setText('')
      reload()
      toast('Note added')
    } catch { toast('Failed to add note', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div>
      <div style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 10, padding: 16, marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
          <select className="form-control" style={{ width: 160 }} value={noteType} onChange={e => setNoteType(e.target.value)}>
            <option value="GENERAL">General</option>
            <option value="COACHING">Coaching</option>
            <option value="ESCALATION">Escalation</option>
            <option value="REVIEW">Review</option>
          </select>
        </div>
        <textarea className="form-control" placeholder="Add a manager note…" rows={3} value={text} onChange={e => setText(e.target.value)} />
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={!text.trim() || saving}>
            {saving ? 'Saving…' : 'Add Note'}
          </button>
        </div>
      </div>
      {notes.length === 0 ? (
        <div className="empty-state"><p>No manager notes yet</p></div>
      ) : (
        notes.map(n => (
          <div key={n.note_id} style={{
            padding: 14, marginBottom: 10, borderRadius: 8,
            background: '#fff', border: '1px solid var(--color-border)',
            borderLeft: `4px solid ${NOTE_TYPE_COLOR[n.note_type] || '#6b7280'}`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <Badge value={n.note_type} />
              <span style={{ fontSize: 11, color: '#9ca3af' }}>{timeAgo(n.created_at)} · {n.created_by}</span>
            </div>
            <p style={{ fontSize: 13, color: '#1f2937', margin: 0, lineHeight: 1.6 }}>{n.note_text}</p>
          </div>
        ))
      )}
    </div>
  )
}

/* ── Activity Tab ────────────────────────────────────────────── */
const ACTIVITY_ICON = {
  ASSIGNED: '🔗', REASSIGNED: '🔄', STAGE_CHANGED: '📊',
  CREATED: '✨', NOTE_ADDED: '📝', ESCALATED: '🚨',
  APPROVED: '✅', REJECTED: '❌', REWORK: '🔁',
}
function ActivityTab({ activities }) {
  const [page, setPage] = useState(1)
  if (!activities?.length) return <div className="empty-state"><Activity size={32} /><p>No activity recorded</p></div>
  const slice = activities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return (
    <div>
      {slice.map((a, i) => (
        <div key={a.activity_id || i} style={{
          display: 'flex', gap: 12, padding: '12px 0',
          borderBottom: '1px solid var(--color-border-light)',
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
            background: '#f3f4f6', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 14,
          }}>{ACTIVITY_ICON[a.action] || '📌'}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: '#1f2937' }}>
              <b>{a.entity_type}</b> <span style={{ fontFamily: 'monospace', color: '#6b7280', fontSize: 12 }}>{a.entity_id}</span> — {a.action.replace(/_/g, ' ')}
              {a.new_value && <span style={{ color: '#10b981', marginLeft: 6 }}>→ {a.new_value}</span>}
            </div>
            {a.note && <div style={{ fontSize: 12, color: '#6b7280', fontStyle: 'italic', marginTop: 2 }}>"{a.note}"</div>}
          </div>
          <span style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>{timeAgo(a.timestamp)}</span>
        </div>
      ))}
      <Paginator total={activities.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Leads Tab ───────────────────────────────────────────────── */
function LeadsTab({ leads }) {
  const [page, setPage] = useState(1)
  if (!leads?.length) return <div className="empty-state"><Users size={32} /><p>No leads assigned</p></div>
  const cutoff7 = new Date(Date.now() - 7 * 86400000)
  const slice = leads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return (
    <div>
      <div className="table-wrap" style={{ marginBottom: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Store Name</th>
              <th>City</th>
              <th>Interest</th>
              <th>Est. Value</th>
              <th>Priority</th>
              <th>Stage</th>
              <th>Last Activity</th>
            </tr>
          </thead>
          <tbody>
            {slice.map(l => {
              const stale = l.last_activity_at && new Date(l.last_activity_at) < cutoff7 && ['NEW','QUALIFIED','NEGOTIATION'].includes(l.stage)
              return (
                <tr key={l.lead_id} style={{ background: stale ? 'rgba(239,68,68,.04)' : undefined }}>
                  <td>
                    <Link to={`/leads/${l.lead_id}`} style={{ fontWeight: 600, color: '#1f2937', textDecoration: 'none' }} className="hover-gold">
                      {l.store_name}
                    </Link>
                  </td>
                  <td style={{ color: '#6b7280', fontSize: 12 }}>{l.city}</td>
                  <td>{l.interest_category}</td>
                  <td style={{ fontWeight: 600, color: '#D4AF37' }}>
                    {l.estimated_order_value ? formatINR(l.estimated_order_value) : '—'}
                  </td>
                  <td><Badge value={l.priority} /></td>
                  <td><Badge value={l.stage} /></td>
                  <td style={{ fontSize: 12, color: stale ? '#ef4444' : '#9ca3af' }}>
                    {l.last_activity_at ? `${daysAgo(l.last_activity_at)}d ago${stale ? ' 🔴' : ''}` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Paginator total={leads.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Orders Tab ──────────────────────────────────────────────── */
function OrdersTab({ orders }) {
  const [page, setPage] = useState(1)
  if (!orders?.length) return <div className="empty-state"><ShoppingCart size={32} /><p>No orders placed yet</p></div>
  const slice = orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return (
    <div>
      <div className="table-wrap" style={{ marginBottom: 0 }}>
        <table>
          <thead>
            <tr>
              <th>SO#</th>
              <th>Store</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {slice.map(o => (
              <tr key={o.so_id}>
                <td>
                  <Link to={`/orders/${o.so_id}`} style={{ fontFamily: 'monospace', color: '#3b82f6', fontSize: 12, textDecoration: 'none', fontWeight: 600 }}>
                    {o.so_id}
                  </Link>
                </td>
                <td style={{ fontWeight: 500 }}>{o.party_name || o.customer_id}</td>
                <td><Badge value={o.order_type} /></td>
                <td style={{ fontWeight: 700, color: '#D4AF37' }}>{formatINR(o.total_amount)}</td>
                <td><Badge value={o.derived_status || o.status} /></td>
                <td style={{ fontSize: 12, color: '#9ca3af' }}>{fmtDate(o.order_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginator total={orders.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Performance tab ─────────────────────────────────────────── */
function PerformanceTab({ hunter, stats, leads, orders }) {
  // Build stage chart data
  const stageCounts = {}
  leads.forEach(l => { stageCounts[l.stage] = (stageCounts[l.stage] || 0) + 1 })
  const stageData = Object.entries(stageCounts).map(([stage, count]) => ({ stage, count }))

  // Build order status chart data
  const orderCounts = {}
  orders.forEach(o => { const s = o.derived_status || o.status; orderCounts[s] = (orderCounts[s] || 0) + 1 })
  const orderData = Object.entries(orderCounts).map(([status, count]) => ({ status, count }))

  const ORDER_STATUS_COLORS = {
    APPROVED: '#10b981', REJECTED: '#ef4444', PENDING_APPROVAL: '#f59e0b',
    REWORK: '#8b5cf6', DRAFT: '#94a3b8',
  }

  const totalLeadVal = leads.filter(l => l.stage === 'CONVERTED').reduce((s, l) => s + (l.estimated_order_value || 0), 0)
  const approvedTotal = orders.filter(o => (o.derived_status || o.status) === 'APPROVED').reduce((s, o) => s + (o.total_amount || 0), 0)

  return (
    <div>
      {/* Score card grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        <StatCard label="Total Leads" value={stats?.total_leads ?? 0} accent="#6b7280" icon={Users} />
        <StatCard label="Conversions" value={stats?.converted_leads ?? 0} accent="#10b981" icon={CheckCircle}
          sub={`${stats?.conversion_rate ?? 0}% conv. rate`} />
        <StatCard label="Stale Leads" value={stats?.stale_lead_count ?? 0} accent="#ef4444" icon={AlertTriangle} />
        <StatCard label="Order Revenue" value={formatINRLakhs(stats?.total_order_value ?? 0)} accent="#D4AF37" icon={Award} />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Lead by stage */}
        <div style={{ background: '#fff', border: '1px solid var(--color-border)', borderRadius: 10, padding: 16 }}>
          <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600, color: '#374151' }}>Leads by Stage</p>
          {stageData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: '#9ca3af' }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={stageData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#6b7280' }}
                  tickFormatter={s => ({ NEW: 'New', QUALIFIED: 'Qual', NEGOTIATION: 'Nego', CONVERTED: 'Conv', LOST: 'Lost' }[s] ?? s)}
                  axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip formatter={(v, n, p) => [v, 'leads']} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {stageData.map(e => <Cell key={e.stage} fill={STAGE_COLORS[e.stage] ?? '#D4AF37'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Orders by status */}
        <div style={{ background: '#fff', border: '1px solid var(--color-border)', borderRadius: 10, padding: 16 }}>
          <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600, color: '#374151' }}>Orders by Status</p>
          {orderData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: '#9ca3af' }}>No orders placed</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={orderData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#6b7280' }}
                  tickFormatter={s => s.replace('_', ' ').split(' ').map(w => w[0]).join('')}
                  axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip formatter={(v, n, p) => [v, 'orders']} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {orderData.map(e => <Cell key={e.status} fill={ORDER_STATUS_COLORS[e.status] ?? '#94a3b8'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Pipeline journey */}
      <div style={{ marginTop: 16, padding: 16, background: '#f9fafb', borderRadius: 10, border: '1px solid #e5e7eb' }}>
        <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600, color: '#374151' }}>Territory Assignments</p>
        {hunter.assignments?.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {hunter.assignments.map(a => (
              <div key={a.assignment_id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 12px', background: '#fff', borderRadius: 8, border: '1px solid #e5e7eb',
              }}>
                <div>
                  <Badge value={a.assignment_mode} />
                  <span style={{ marginLeft: 10, fontSize: 13, fontWeight: 500 }}>{a.entity_type}: {a.entity_id}</span>
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  {a.is_active !== false ? (
                    <span style={{ color: '#10b981', fontWeight: 600 }}>● Active</span>
                  ) : (
                    <span style={{ color: '#9ca3af' }}>Ended {fmtDate(a.effective_to)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : <p style={{ color: '#9ca3af', fontSize: 13 }}>No territory assignments</p>}
      </div>
    </div>
  )
}

/* ── Territory Tab ───────────────────────────────────────────── */
function TerritoryTab({ territory, hunter }) {
  if (!territory) return (
    <div className="empty-state">
      <MapPin size={32} />
      <p>No territory linked to region <strong>{hunter.region || '—'}</strong></p>
    </div>
  )
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{
        background: 'linear-gradient(135deg, #f9fafb, #fff)',
        border: '1px solid var(--color-border)', borderRadius: 12,
        padding: 24, display: 'flex', alignItems: 'flex-start', gap: 20,
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: 12, flexShrink: 0,
          background: 'linear-gradient(135deg, #D4AF3718, #D4AF3730)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <MapPin size={24} color="#D4AF37" />
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 800, color: '#1f2937' }}>{territory.name}</h2>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 8 }}>
            {territory.city && (
              <div>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>City</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginTop: 2 }}>{territory.city}</div>
              </div>
            )}
            {territory.region && (
              <div>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>Region</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginTop: 2 }}>{territory.region}</div>
              </div>
            )}
            {territory.territory_id && (
              <div>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>Territory ID</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#374151', fontFamily: 'monospace', marginTop: 2 }}>{territory.territory_id}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Recent Visits Tab ───────────────────────────────────────── */
const VISIT_ACTION_LABEL = {
  ASSIGNED: 'Lead Assigned', REASSIGNED: 'Lead Reassigned',
  STAGE_CHANGED: 'Stage Changed', NOTE_ADDED: 'Note Added',
  CREATED: 'Created', APPROVED: 'Approved',
}
function RecentVisitsTab({ visits }) {
  if (!visits?.length) return (
    <div className="empty-state"><Activity size={32} /><p>No recent visits recorded</p></div>
  )
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {visits.map((v, i) => (
        <div key={v.id} style={{
          display: 'flex', gap: 14, padding: '14px 0',
          borderBottom: i < visits.length - 1 ? '1px solid var(--color-border-light)' : 'none',
          alignItems: 'flex-start',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
            background: '#f3f4f6', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 15,
          }}>
            {ACTIVITY_ICON[v.action] || '🏪'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
                  {v.party_name || v.entity_id}
                </span>
                <span style={{ fontSize: 12, color: '#6b7280', marginLeft: 8 }}>
                  {VISIT_ACTION_LABEL[v.action] || v.action.replace(/_/g, ' ')}
                </span>
              </div>
              <span style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap', flexShrink: 0 }}>
                {timeAgo(v.timestamp)}
              </span>
            </div>
            {v.new_value && (
              <div style={{ fontSize: 12, color: '#10b981', marginTop: 2 }}>
                Stage: {v.new_value}
              </div>
            )}
            {v.note && (
              <div style={{ fontSize: 12, color: '#6b7280', fontStyle: 'italic', marginTop: 2 }}>
                "{v.note}"
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ── Main Hunter Detail Page ─────────────────────────────────── */
export default function HunterDetail({ toast }) {
  const { hunterId } = useParams()
  const navigate = useNavigate()
  const [hunter, setHunter]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('leads')

  const load = async () => {
    try {
      const h = await getHunter(hunterId)
      setHunter(h)
    } catch { toast('Failed to load hunter profile', 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [hunterId])
  useEffect(() => { document.title = hunter ? `${hunter.name} — StackLogix` : 'Hunter — StackLogix' }, [hunter])

  if (loading) return <Spinner />
  if (!hunter) return <div style={{ padding: 40, textAlign: 'center' }}>Hunter not found.</div>

  const stats = hunter.stats || {}
  const initials = hunter.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const activeLeads = hunter.current_load ?? hunter.cur_leads ?? 0
  const pct = hunter.capacity > 0 ? Math.round((activeLeads / hunter.capacity) * 100) : 0
  const loadColor = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981'

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#9ca3af', marginBottom: 12 }}>
        <Link to="/" style={{ color: '#9ca3af', textDecoration: 'none' }}>Dashboard</Link>
        <ChevronRight size={12} />
        <Link to="/hunters" style={{ color: '#9ca3af', textDecoration: 'none' }}>Hunters</Link>
        <ChevronRight size={12} />
        <span style={{ color: '#1f2937', fontWeight: 600 }}>{hunter.name}</span>
      </div>

      <button className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate(-1)}>
        <ArrowLeft size={14} /> Back
      </button>

      {/* ── Profile card ── */}
      <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        {/* Header banner */}
        <div style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #2d2d5a 100%)',
          padding: '24px 28px', display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap',
        }}>
          {/* Avatar */}
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: `linear-gradient(135deg, #D4AF37, #B8860B)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, fontWeight: 800, color: '#fff', flexShrink: 0,
            boxShadow: '0 0 0 4px rgba(212,175,55,.3)',
          }}>{initials}</div>

          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: '#fff', margin: 0 }}>{hunter.name}</h1>
              <Badge value={hunter.status} />
            </div>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              {hunter.employee_code && (
                <span style={{ fontSize: 13, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Award size={13} /> {hunter.employee_code}
                </span>
              )}
              {hunter.assigned_area && (
                <span style={{ fontSize: 13, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={13} /> {hunter.assigned_area}
                </span>
              )}
              {hunter.phone && (
                <span style={{ fontSize: 13, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Phone size={13} /> {hunter.phone}
                </span>
              )}
            </div>
          </div>

          {/* Capacity gauge */}
          <div style={{ textAlign: 'right', minWidth: 150 }}>
            <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.06em' }}>Lead Capacity</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: loadColor }}>{pct}%</div>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>{activeLeads}/{hunter.capacity} active</div>
            <div style={{ height: 6, background: 'rgba(255,255,255,.15)', borderRadius: 4, overflow: 'hidden', marginTop: 6, width: 150 }}>
              <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: loadColor, borderRadius: 4 }} />
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderTop: '1px solid var(--color-border)' }}>
          {[
            { label: 'Total Leads', value: stats.total_leads ?? 0, accent: '#6b7280' },
            { label: 'Converted', value: stats.converted_leads ?? 0, sub: `${stats.conversion_rate ?? 0}%`, accent: '#10b981' },
            { label: 'Stale Leads', value: stats.stale_lead_count ?? 0, accent: `${(stats.stale_lead_count ?? 0) > 0 ? '#ef4444' : '#10b981'}` },
            { label: 'Order Revenue', value: formatINRLakhs(stats.total_order_value ?? 0), accent: '#D4AF37' },
          ].map((s, i) => (
            <div key={i} style={{
              padding: '16px 20px',
              borderRight: i < 3 ? '1px solid var(--color-border)' : 'none',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.accent }}>{s.value}</div>
              {s.sub && <div style={{ fontSize: 12, color: '#9ca3af' }}>{s.sub}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="tab-bar" style={{ marginBottom: 16 }}>
        {[
          { key: 'leads',       label: `Leads (${hunter.leads?.length || 0})`,           icon: <Users size={12} /> },
          { key: 'orders',      label: `Orders (${hunter.orders?.length || 0})`,         icon: <ShoppingCart size={12} /> },
          { key: 'territory',   label: 'Territory',                                       icon: <MapPin size={12} /> },
          { key: 'visits',      label: `Recent Visits (${hunter.recent_visits?.length || 0})`, icon: <Activity size={12} /> },
          { key: 'performance', label: 'Performance',                                     icon: <BarChart2 size={12} /> },
          { key: 'activity',    label: 'Activity',                                        icon: <Activity size={12} /> },
          { key: 'notes',       label: 'Manager Notes',                                   icon: <FileText size={12} /> },
        ].map(t => (
          <button key={t.key} className={`tab-btn${activeTab === t.key ? ' active' : ''}`}
            onClick={() => setActiveTab(t.key)}
            style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      <div className="card" style={{ padding: ['leads', 'orders'].includes(activeTab) ? 0 : 24 }}>
        {activeTab === 'leads' && <LeadsTab leads={hunter.leads || []} />}
        {activeTab === 'orders' && <OrdersTab orders={hunter.orders || []} />}
        {activeTab === 'territory' && <TerritoryTab territory={hunter.territory} hunter={hunter} />}
        {activeTab === 'visits' && <RecentVisitsTab visits={hunter.recent_visits || []} />}
        {activeTab === 'performance' && (
          <PerformanceTab
            hunter={hunter} stats={stats}
            leads={hunter.leads || []}
            orders={hunter.orders || []}
          />
        )}
        {activeTab === 'activity' && <ActivityTab activities={hunter.activity_log || []} />}
        {activeTab === 'notes' && (
          <NotesTab
            hunterId={hunterId}
            notes={hunter.manager_notes || []}
            reload={load}
            toast={toast}
          />
        )}
      </div>
    </div>
  )
}

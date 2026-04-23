import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, ChevronLeft, ChevronRight, ShoppingCart,
  MapPin, Phone, Mail, FileText, Activity, Users, Building2,
  CreditCard, UserCheck, TrendingUp,
} from 'lucide-react'
import { getCustomer } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, formatINRLakhs, timeAgo, fmtDate } from '../utils'

/* ── Paginator ───────────────────────────────────────────────── */
const PAGE_SIZE = 15
function Paginator({ total, page, setPage }) {
  const totalPages = Math.ceil(total / PAGE_SIZE)
  if (totalPages <= 1) return null
  const from = (page - 1) * PAGE_SIZE + 1
  const to   = Math.min(page * PAGE_SIZE, total)
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--color-border)', fontSize: 13 }}>
      <span style={{ color: '#6b7280' }}>{from}–{to} of {total}</span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
        <span style={{ padding: '4px 10px', fontWeight: 600, color: '#374151' }}>{page} / {totalPages}</span>
        <button className="btn btn-ghost btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
      </div>
    </div>
  )
}

/* ── Orders Tab ──────────────────────────────────────────────── */
const STATUS_FILTERS = [
  { key: 'ALL',              label: 'All' },
  { key: 'APPROVED',         label: 'Approved' },
  { key: 'PENDING_APPROVAL', label: 'Pending' },
  { key: 'REJECTED',         label: 'Rejected' },
]

function OrdersTab({ orders }) {
  const [page, setPage]       = useState(1)
  const [statusFilter, setStatusFilter] = useState('ALL')

  if (!orders?.length) return <div className="empty-state"><ShoppingCart size={32} /><p>No orders yet</p></div>

  const visible = statusFilter === 'ALL'
    ? orders
    : orders.filter(o => (o.derived_status || o.status) === statusFilter)

  const slice = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const changeFilter = (key) => { setStatusFilter(key); setPage(1) }
  return (
    <div>
      {/* Filter bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderBottom: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
        {STATUS_FILTERS.map(f => {
          const count = f.key === 'ALL' ? orders.length : orders.filter(o => (o.derived_status || o.status) === f.key).length
          return (
            <button key={f.key}
              onClick={() => changeFilter(f.key)}
              style={{
                padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                cursor: 'pointer', border: '1.5px solid',
                borderColor: statusFilter === f.key ? '#D4AF37' : 'var(--color-border)',
                background: statusFilter === f.key ? '#D4AF3715' : 'transparent',
                color: statusFilter === f.key ? '#D4AF37' : '#6b7280',
              }}>
              {f.label} <span style={{ marginLeft: 4, opacity: 0.7 }}>({count})</span>
            </button>
          )
        })}
        {visible.length === 0 && statusFilter !== 'ALL' && (
          <span style={{ fontSize: 12, color: '#9ca3af', marginLeft: 8 }}>No orders match this filter</span>
        )}
      </div>
      <div className="table-wrap" style={{ marginBottom: 0 }}>
        <table>
          <thead>
            <tr>
              <th>SO#</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Order Date</th>
              <th>Approved On</th>
              <th>Rejection Reason</th>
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
                <td><Badge value={o.order_type} /></td>
                <td style={{ fontWeight: 700, color: '#D4AF37' }}>{formatINR(o.total_amount)}</td>
                <td><Badge value={o.derived_status || o.status} /></td>
                <td style={{ fontSize: 12, color: '#9ca3af' }}>{fmtDate(o.order_date)}</td>
                <td style={{ fontSize: 12, color: '#10b981' }}>{o.approved_at ? fmtDate(o.approved_at) : '—'}</td>
                <td style={{ fontSize: 12, color: '#ef4444', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {o.rejection_reason || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginator total={visible.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Assignment History Tab ──────────────────────────────────── */
function AssignmentsTab({ assignments }) {
  const [page, setPage] = useState(1)
  if (!assignments?.length) return <div className="empty-state"><Users size={32} /><p>No assignment history</p></div>
  const slice = assignments.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return (
    <div>
      <div className="table-wrap" style={{ marginBottom: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Hunter</th>
              <th>Role</th>
              <th>From</th>
              <th>To</th>
              <th>Current</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {slice.map(a => (
              <tr key={a.assignment_id}>
                <td>
                  {a.hunter_id ? (
                    <Link to={`/hunters/${a.hunter_id}`} style={{ fontWeight: 600, color: '#1f2937', textDecoration: 'none' }} className="hover-gold">
                      {a.hunter_name}
                    </Link>
                  ) : <span style={{ color: '#9ca3af' }}>—</span>}
                </td>
                <td><Badge value={a.role_type || 'ASSIGNED'} /></td>
                <td style={{ fontSize: 12, color: '#6b7280' }}>{a.assigned_from ? fmtDate(a.assigned_from) : '—'}</td>
                <td style={{ fontSize: 12, color: '#6b7280' }}>{a.assigned_to ? fmtDate(a.assigned_to) : <span style={{ color: '#10b981', fontSize: 11 }}>Present</span>}</td>
                <td>{a.is_current ? <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700 }}>✓ Current</span> : <span style={{ fontSize: 11, color: '#9ca3af' }}>—</span>}</td>
                <td style={{ fontSize: 12, color: '#6b7280', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {a.reason || 'Initial assignment'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginator total={assignments.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Linked Lead Tab ─────────────────────────────────────────── */
function LinkedLeadTab({ lead }) {
  if (!lead) return (
    <div className="empty-state"><TrendingUp size={32} /><p>No linked lead record found</p></div>
  )
  const rows = [
    { label: 'Lead ID',          value: <Link to={`/leads/${lead.party_id}`} style={{ color: '#3b82f6', fontFamily: 'monospace', fontWeight: 600 }}>{lead.party_id}</Link> },
    { label: 'Store Name',       value: lead.party_name },
    { label: 'Source',           value: lead.source ? <Badge value={lead.source} /> : '—' },
    { label: 'Stage at Convert', value: lead.stage ? <Badge value={lead.stage} /> : '—' },
    { label: 'Interest',         value: lead.interest_category || '—' },
    { label: 'Converted On',     value: lead.converted_at ? fmtDate(lead.converted_at) : '—' },
    { label: 'Lead Created',     value: lead.created_at ? fmtDate(lead.created_at) : '—' },
    { label: 'Last Activity',    value: lead.last_activity_at ? `${fmtDate(lead.last_activity_at)} (${timeAgo(lead.last_activity_at)})` : '—' },
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      {rows.map(r => (
        <div key={r.label} style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{r.label}</div>
          <div style={{ fontSize: 14, fontWeight: 500, color: '#1f2937' }}>{r.value}</div>
        </div>
      ))}
    </div>
  )
}

/* ── Activity Tab ────────────────────────────────────────────── */
const ACTIVITY_ICON = {
  ASSIGNED: '🔗', REASSIGNED: '🔄', STAGE_CHANGED: '📊',
  CREATED: '✨', NOTE_ADDED: '📝', APPROVED: '✅', REJECTED: '❌', REWORK: '🔁',
}
function ActivityTab({ activities }) {
  const [page, setPage] = useState(1)
  if (!activities?.length) return <div className="empty-state"><Activity size={32} /><p>No activity recorded</p></div>
  const slice = activities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  return (
    <div>
      {slice.map((a, i) => (
        <div key={a.id || i} style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--color-border-light)' }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
            {ACTIVITY_ICON[a.action] || '📌'}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: '#1f2937' }}>
              {a.action.replace(/_/g, ' ')}
              {a.actor_name && <span style={{ color: '#6b7280', marginLeft: 6 }}>by {a.actor_name}</span>}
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

/* ── Main CustomerDetail Page ────────────────────────────────── */
export default function CustomerDetail({ toast }) {
  const { partyId }  = useParams()
  const navigate     = useNavigate()
  const [cust, setCust]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('orders')

  useEffect(() => {
    getCustomer(partyId)
      .then(setCust)
      .catch(() => toast?.('Failed to load customer', 'error'))
      .finally(() => setLoading(false))
  }, [partyId])

  if (loading) return <Spinner />
  if (!cust) return <div className="empty-state"><p>Customer not found</p></div>

  const stats = cust.stats || {}
  const creditPct = stats.credit_pct ?? 0
  const creditColor = creditPct >= 90 ? '#ef4444' : creditPct >= 70 ? '#f59e0b' : '#10b981'

  const tabs = [
    { key: 'orders',      label: `Orders (${cust.orders?.length || 0})`,         icon: <ShoppingCart size={12} /> },
    { key: 'assignments', label: `Assignment History (${cust.assignments?.length || 0})`, icon: <UserCheck size={12} /> },
    { key: 'lead',        label: 'Linked Lead',                                   icon: <TrendingUp size={12} /> },
    { key: 'activity',    label: `Activity (${cust.activity_log?.length || 0})`,  icon: <Activity size={12} /> },
  ]

  const initials = cust.party_name?.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase() || '??'

  return (
    <div>
      {/* Back nav */}
      <button className="btn btn-ghost" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}
        onClick={() => navigate(-1)}>
        <ArrowLeft size={16} /> Back to Customers
      </button>

      {/* ── Profile Card ── */}
      <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        {/* Header band */}
        <div style={{ background: 'linear-gradient(135deg, #1f2937, #374151)', padding: '24px 28px', display: 'flex', alignItems: 'flex-start', gap: 20 }}>
          <div style={{
            width: 60, height: 60, borderRadius: 14, flexShrink: 0,
            background: 'linear-gradient(135deg, #D4AF37, #b8962e)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontWeight: 800, color: '#fff',
          }}>{initials}</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#fff' }}>{cust.party_name}</h1>
              <Badge value={cust.status || 'ACTIVE'} />
              {cust.customer_type && <Badge value={cust.customer_type} />}
            </div>
            <div style={{ display: 'flex', gap: 20, marginTop: 8, flexWrap: 'wrap' }}>
              {cust.party_id && (
                <span style={{ fontSize: 12, color: '#9ca3af', fontFamily: 'monospace' }}>{cust.party_id}</span>
              )}
              {cust.city && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#d1d5db' }}>
                  <MapPin size={12} /> {cust.city}{cust.state ? `, ${cust.state}` : ''}
                </span>
              )}
              {cust.phone && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#d1d5db' }}>
                  <Phone size={12} /> {cust.phone}
                </span>
              )}
              {cust.email && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#d1d5db' }}>
                  <Mail size={12} /> {cust.email}
                </span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right', minWidth: 160 }}>
            <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Credit Utilization</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: creditColor }}>{creditPct}%</div>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>{formatINRLakhs(stats.credit_used)} / {formatINRLakhs(stats.credit_limit)}</div>
            <div style={{ height: 6, background: 'rgba(255,255,255,.15)', borderRadius: 4, overflow: 'hidden', marginTop: 6 }}>
              <div style={{ width: `${Math.min(creditPct, 100)}%`, height: '100%', background: creditColor, borderRadius: 4 }} />
            </div>
          </div>
        </div>

        {/* Detail rows */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderTop: '1px solid var(--color-border)' }}>
          {[
            { label: 'Contact Person', value: cust.contact_person || '—', icon: <Users size={13} color="#D4AF37" /> },
            { label: 'GST Number',     value: cust.gst_number || '—',      icon: <FileText size={13} color="#D4AF37" /> },
            { label: 'Source',         value: cust.source || '—',          icon: <TrendingUp size={13} color="#D4AF37" /> },
            { label: 'Territory',      value: cust.territory?.name || '—', icon: <MapPin size={13} color="#D4AF37" /> },
            { label: 'Hunter',         value: cust.hunter?.name || '—',    icon: <UserCheck size={13} color="#D4AF37" /> },
            { label: 'Address',        value: cust.address || '—',         icon: <Building2 size={13} color="#D4AF37" /> },
          ].map((row, i) => (
            <div key={i} style={{ padding: '14px 24px', borderBottom: i < 3 ? '1px solid var(--color-border)' : 'none', borderRight: (i + 1) % 3 !== 0 ? '1px solid var(--color-border)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>
                {row.icon} {row.label}
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1f2937' }}>{row.value}</div>
            </div>
          ))}
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderTop: '1px solid var(--color-border)' }}>
          {[
            { label: 'Total Orders',    value: stats.total_orders ?? 0,                          accent: '#6b7280' },
            { label: 'Approved Orders', value: stats.approved_orders ?? 0,                        accent: '#10b981' },
            { label: 'Order Revenue',   value: formatINRLakhs(stats.total_order_value ?? 0),      accent: '#D4AF37' },
            { label: 'Credit Limit',    value: formatINRLakhs(stats.credit_limit ?? 0),           accent: '#3b82f6' },
          ].map((s, i) => (
            <div key={i} style={{ padding: '16px 20px', borderRight: i < 3 ? '1px solid var(--color-border)' : 'none', textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.accent }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="tab-bar" style={{ marginBottom: 16 }}>
        {tabs.map(t => (
          <button key={t.key} className={`tab-btn${activeTab === t.key ? ' active' : ''}`}
            onClick={() => setActiveTab(t.key)}
            style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      <div className="card" style={{ padding: activeTab === 'orders' || activeTab === 'assignments' ? 0 : 24 }}>
        {activeTab === 'orders'      && <OrdersTab orders={cust.orders || []} />}
        {activeTab === 'assignments' && <AssignmentsTab assignments={cust.assignments || []} />}
        {activeTab === 'lead'        && <LinkedLeadTab lead={cust.linked_lead} />}
        {activeTab === 'activity'    && <ActivityTab activities={cust.activity_log || []} />}
      </div>
    </div>
  )
}

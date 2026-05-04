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

/* ── Shared ──────────────────────────────────────────────── */
const PAGE_SIZE = 15
const tabBtnCls = (active) =>
  `flex items-center gap-1.5 px-4 py-2 border-none rounded-t cursor-pointer text-[13px] font-medium transition-all ${active ? 'bg-gold/10 text-gold border-b-2 border-gold' : 'bg-transparent text-txt-muted hover:text-txt'}`
const infoBoxCls = "bg-surface-alt border border-border rounded-lg px-4 py-3"
const filterChipCls = (active) => `px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border-[1.5px] transition-all ${active ? 'border-gold bg-gold/10 text-gold' : 'border-border bg-transparent text-txt-muted hover:text-txt'}`

function Paginator({ total, page, setPage }) {
  const totalPages = Math.ceil(total / PAGE_SIZE)
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border text-[13px]">
      <span className="text-txt-muted">{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,total)} of {total}</span>
      <div className="flex gap-1.5">
        <button className="p-1 rounded border border-border text-txt-muted hover:bg-surface-alt transition-all disabled:opacity-40"
          disabled={page===1} onClick={() => setPage(p=>p-1)}><ChevronLeft size={14}/></button>
        <span className="px-2.5 py-1 font-semibold text-txt">{page}/{totalPages}</span>
        <button className="p-1 rounded border border-border text-txt-muted hover:bg-surface-alt transition-all disabled:opacity-40"
          disabled={page===totalPages} onClick={() => setPage(p=>p+1)}><ChevronRight size={14}/></button>
      </div>
    </div>
  )
}

/* ── Orders Tab ──────────────────────────────────────────── */
const STATUS_FILTERS = [
  { key: 'ALL', label: 'All' }, { key: 'APPROVED', label: 'Approved' },
  { key: 'PENDING_APPROVAL', label: 'Pending' }, { key: 'REJECTED', label: 'Rejected' },
]
function OrdersTab({ orders }) {
  const [page, setPage]             = useState(1)
  const [statusFilter, setStatusFilter] = useState('ALL')
  if (!orders?.length) return <div className="text-center py-8 text-txt-muted"><ShoppingCart size={32} className="mx-auto mb-2 opacity-30"/><p className="text-sm">No orders yet</p></div>
  const visible = statusFilter === 'ALL' ? orders : orders.filter(o => (o.derived_status||o.status) === statusFilter)
  const slice = visible.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)
  return (
    <div>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border flex-wrap">
        {STATUS_FILTERS.map(f => {
          const count = f.key==='ALL' ? orders.length : orders.filter(o => (o.derived_status||o.status)===f.key).length
          return (
            <button key={f.key} className={filterChipCls(statusFilter===f.key)} onClick={() => { setStatusFilter(f.key); setPage(1) }}>
              {f.label} <span className="opacity-70 ml-1">({count})</span>
            </button>
          )
        })}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead><tr><th>SO#</th><th>Type</th><th>Amount</th><th>Status</th><th>Order Date</th><th>Approved On</th><th>Rejection Reason</th></tr></thead>
          <tbody>
            {slice.map(o => (
              <tr key={o.so_id}>
                <td><Link to={`/orders/${o.so_id}`} className="font-mono text-xs text-info font-semibold hover:underline">{o.so_id}</Link></td>
                <td><Badge value={o.order_type} /></td>
                <td className="font-bold text-gold">{formatINR(o.total_amount)}</td>
                <td><Badge value={o.derived_status||o.status} /></td>
                <td className="text-xs text-txt-faint">{fmtDate(o.order_date)}</td>
                <td className="text-xs text-success">{o.approved_at ? fmtDate(o.approved_at) : '—'}</td>
                <td className="text-xs text-danger max-w-[180px] truncate">{o.rejection_reason||'—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginator total={visible.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Assignments Tab ─────────────────────────────────────── */
function AssignmentsTab({ assignments }) {
  const [page, setPage] = useState(1)
  if (!assignments?.length) return <div className="text-center py-8 text-txt-muted"><Users size={32} className="mx-auto mb-2 opacity-30"/><p className="text-sm">No assignment history</p></div>
  const slice = assignments.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead><tr><th>Hunter</th><th>Role</th><th>From</th><th>To</th><th>Current</th><th>Reason</th></tr></thead>
          <tbody>
            {slice.map(a => (
              <tr key={a.assignment_id}>
                <td>{a.hunter_id
                  ? <Link to={`/hunters/${a.hunter_id}`} className="font-semibold text-txt hover:text-gold transition-colors">{a.hunter_name}</Link>
                  : <span className="text-txt-faint">—</span>}
                </td>
                <td><Badge value={a.role_type||'ASSIGNED'} /></td>
                <td className="text-xs text-txt-muted">{a.assigned_from ? fmtDate(a.assigned_from) : '—'}</td>
                <td className="text-xs text-txt-muted">{a.assigned_to ? fmtDate(a.assigned_to) : <span className="text-success text-[11px]">Present</span>}</td>
                <td>{a.is_current ? <span className="text-[11px] text-success font-bold">✓ Current</span> : <span className="text-[11px] text-txt-faint">—</span>}</td>
                <td className="text-xs text-txt-muted max-w-[200px] truncate">{a.reason||'Initial assignment'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginator total={assignments.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Linked Lead Tab ─────────────────────────────────────── */
function LinkedLeadTab({ lead }) {
  if (!lead) return <div className="text-center py-8 text-txt-muted"><TrendingUp size={32} className="mx-auto mb-2 opacity-30"/><p className="text-sm">No linked lead record found</p></div>
  const rows = [
    { label: 'Lead ID',          value: <Link to={`/leads/${lead.party_id}`} className="text-info font-mono font-semibold hover:underline">{lead.party_id}</Link> },
    { label: 'Store Name',       value: lead.party_name },
    { label: 'Source',           value: lead.source ? <Badge value={lead.source}/> : '—' },
    { label: 'Stage at Convert', value: lead.stage ? <Badge value={lead.stage}/> : '—' },
    { label: 'Interest',         value: lead.interest_category || '—' },
    { label: 'Converted On',     value: lead.converted_at ? fmtDate(lead.converted_at) : '—' },
    { label: 'Lead Created',     value: lead.created_at ? fmtDate(lead.created_at) : '—' },
    { label: 'Last Activity',    value: lead.last_activity_at ? `${fmtDate(lead.last_activity_at)} (${timeAgo(lead.last_activity_at)})` : '—' },
  ]
  return (
    <div className="p-6 grid grid-cols-2 gap-3">
      {rows.map(r => (
        <div key={r.label} className="bg-surface-alt border border-border rounded-lg px-4 py-3">
          <div className="text-[11px] text-txt-faint uppercase tracking-[.05em] mb-1">{r.label}</div>
          <div className="text-[14px] font-medium text-txt">{r.value}</div>
        </div>
      ))}
    </div>
  )
}

/* ── Activity Tab ────────────────────────────────────────── */
const ACTIVITY_ICON = {
  ASSIGNED:'🔗', REASSIGNED:'🔄', STAGE_CHANGED:'📊',
  CREATED:'✨', NOTE_ADDED:'📝', APPROVED:'✅', REJECTED:'❌', REWORK:'🔁',
}
function ActivityTab({ activities }) {
  const [page, setPage] = useState(1)
  if (!activities?.length) return <div className="text-center py-8 text-txt-muted"><Activity size={32} className="mx-auto mb-2 opacity-30"/><p className="text-sm">No activity recorded</p></div>
  const slice = activities.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)
  return (
    <div className="p-4">
      {slice.map((a, i) => (
        <div key={a.id||i} className="flex gap-3 py-3 border-b border-border-light">
          <div className="w-8 h-8 rounded-full shrink-0 bg-surface-alt flex items-center justify-center text-sm">{ACTIVITY_ICON[a.action]||'📌'}</div>
          <div className="flex-1">
            <div className="text-[13px] text-txt">
              {a.action.replace(/_/g,' ')}
              {a.actor_name && <span className="text-txt-muted ml-1.5">by {a.actor_name}</span>}
              {a.new_value && <span className="text-success ml-1.5">→ {a.new_value}</span>}
            </div>
            {a.note && <div className="text-xs text-txt-muted italic mt-0.5">"{a.note}"</div>}
          </div>
          <span className="text-[11px] text-txt-faint whitespace-nowrap">{timeAgo(a.timestamp)}</span>
        </div>
      ))}
      <Paginator total={activities.length} page={page} setPage={setPage} />
    </div>
  )
}

/* ── Main CustomerDetail Page ────────────────────────────── */
export default function CustomerDetail({ toast }) {
  const { partyId }  = useParams()
  const navigate     = useNavigate()
  const [cust, setCust]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('orders')

  useEffect(() => {
    getCustomer(partyId)
      .then(setCust)
      .catch(() => toast?.('Failed to load customer', 'error'))
      .finally(() => setLoading(false))
  }, [partyId])

  if (loading) return <Spinner />
  if (!cust) return <div className="text-center py-12 text-txt-muted text-sm">Customer not found</div>

  const stats     = cust.stats || {}
  const creditPct = stats.credit_pct ?? 0
  const creditColor = creditPct>=90 ? '#ef4444' : creditPct>=70 ? '#f59e0b' : '#10b981'
  const initials  = cust.party_name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase() || '??'

  const tabs = [
    { key:'orders',      label:`Orders (${cust.orders?.length||0})`,                  icon:<ShoppingCart size={12}/> },
    { key:'assignments', label:`Assignment History (${cust.assignments?.length||0})`, icon:<UserCheck size={12}/> },
    { key:'lead',        label:'Linked Lead',                                          icon:<TrendingUp size={12}/> },
    { key:'activity',    label:`Activity (${cust.activity_log?.length||0})`,           icon:<Activity size={12}/> },
  ]

  const infoRows = [
    { label:'Contact Person', value:cust.contact_person||'—', icon:<Users size={13} className="text-gold"/> },
    { label:'GST Number',     value:cust.gst_number||'—',      icon:<FileText size={13} className="text-gold"/> },
    { label:'Source',         value:cust.source||'—',          icon:<TrendingUp size={13} className="text-gold"/> },
    { label:'Territory',      value:cust.territory?.name||'—', icon:<MapPin size={13} className="text-gold"/> },
    { label:'Hunter',         value:cust.hunter?.name||'—',    icon:<UserCheck size={13} className="text-gold"/> },
    { label:'Address',        value:cust.address||'—',         icon:<Building2 size={13} className="text-gold"/> },
  ]

  const statRow = [
    { label:'Total Orders',    value:stats.total_orders??0,                     accent:'#6b7280' },
    { label:'Approved Orders', value:stats.approved_orders??0,                  accent:'#10b981' },
    { label:'Order Revenue',   value:formatINRLakhs(stats.total_order_value??0),accent:'#D4AF37' },
    { label:'Credit Limit',    value:formatINRLakhs(stats.credit_limit??0),     accent:'#3b82f6' },
  ]

  return (
    <div>
      <button className="flex items-center gap-1.5 px-3 py-1.5 mb-4 text-sm text-txt-muted hover:text-txt border border-border rounded-sm bg-transparent transition-all"
        onClick={() => navigate(-1)}>
        <ArrowLeft size={16}/> Back to Customers
      </button>

      {/* Profile card */}
      <div className="bg-surface border border-border rounded-lg shadow-card mb-5 overflow-hidden">
        {/* Header band */}
        <div className="flex items-start gap-5 px-7 py-6" style={{ background:'linear-gradient(135deg,#1f2937,#374151)' }}>
          <div className="w-[60px] h-[60px] rounded-xl shrink-0 flex items-center justify-center text-[22px] font-extrabold text-white"
               style={{ background:'linear-gradient(135deg,#D4AF37,#b8962e)' }}>{initials}</div>
          <div className="flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="m-0 text-[22px] font-extrabold text-white">{cust.party_name}</h1>
              <Badge value={cust.status||'ACTIVE'} />
              {cust.customer_type && <Badge value={cust.customer_type} />}
            </div>
            <div className="flex gap-5 mt-2 flex-wrap">
              {cust.party_id  && <span className="text-xs text-[#9ca3af] font-mono">{cust.party_id}</span>}
              {cust.city      && <span className="flex items-center gap-1 text-[13px] text-[#d1d5db]"><MapPin size={12}/> {cust.city}{cust.state?`, ${cust.state}`:''}</span>}
              {cust.phone     && <span className="flex items-center gap-1 text-[13px] text-[#d1d5db]"><Phone size={12}/> {cust.phone}</span>}
              {cust.email     && <span className="flex items-center gap-1 text-[13px] text-[#d1d5db]"><Mail size={12}/> {cust.email}</span>}
            </div>
          </div>
          <div className="text-right min-w-[160px]">
            <div className="text-[11px] text-[#6b7280] uppercase tracking-[.06em] mb-1">Credit Utilization</div>
            <div className="text-[24px] font-extrabold" style={{ color:creditColor }}>{creditPct}%</div>
            <div className="text-xs text-[#9ca3af]">{formatINRLakhs(stats.credit_used)} / {formatINRLakhs(stats.credit_limit)}</div>
            <div className="h-1.5 mt-1.5 rounded-full overflow-hidden" style={{ background:'rgba(255,255,255,.15)' }}>
              <div className="h-full rounded-full" style={{ width:`${Math.min(creditPct,100)}%`, background:creditColor }} />
            </div>
          </div>
        </div>

        {/* Info rows grid */}
        <div className="grid grid-cols-3 border-t border-border">
          {infoRows.map((row, i) => (
            <div key={i} className="px-6 py-3.5"
                 style={{ borderBottom: i<3?'1px solid var(--color-border)':'none', borderRight:(i+1)%3!==0?'1px solid var(--color-border)':'none' }}>
              <div className="flex items-center gap-1.5 text-[11px] text-txt-faint uppercase tracking-[.05em] mb-1">{row.icon} {row.label}</div>
              <div className="text-[13px] font-medium text-txt">{row.value}</div>
            </div>
          ))}
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-4 border-t border-border">
          {statRow.map((s,i) => (
            <div key={i} className="px-5 py-4 text-center" style={{ borderRight:i<3?'1px solid var(--color-border)':'none' }}>
              <div className="text-[11px] text-txt-faint uppercase tracking-[.05em] mb-1">{s.label}</div>
              <div className="text-[20px] font-extrabold" style={{ color:s.accent }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border mb-4">
        {tabs.map(t => (
          <button key={t.key} className={tabBtnCls(activeTab===t.key)} onClick={() => setActiveTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-surface border border-border rounded-lg shadow-card overflow-hidden">
        {activeTab==='orders'      && <OrdersTab orders={cust.orders||[]} />}
        {activeTab==='assignments' && <AssignmentsTab assignments={cust.assignments||[]} />}
        {activeTab==='lead'        && <LinkedLeadTab lead={cust.linked_lead} />}
        {activeTab==='activity'    && <ActivityTab activities={cust.activity_log||[]} />}
      </div>
    </div>
  )
}

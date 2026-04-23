import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { X, UserPlus, RefreshCw, Search, LayoutGrid, List } from 'lucide-react'
import { getLeads, getHunters, assignLead, reassignLead } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, daysAgo, fmtDate } from '../utils'

/* ── Assign/Reassign Modals (same as before) ─────────────────── */
function AssignModal({ lead, hunters, onClose, onSuccess }) {
  const [hunterId, setHunterId] = useState('')
  const [priority, setPriority] = useState(lead.priority)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!hunterId) return
    setLoading(true)
    try {
      await assignLead(lead.lead_id, { hunter_id: hunterId, priority })
      onSuccess('Lead assigned successfully')
    } catch (e) {
      onSuccess(e.response?.data?.detail ?? 'Assignment failed', 'error')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Assign Lead</span>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="info-box">
            <div className="info-box-row"><span className="info-box-label">Store</span><span className="info-box-val">{lead.store_name}</span></div>
            <div className="info-box-row"><span className="info-box-label">City</span><span className="info-box-val">{lead.city}</span></div>
            <div className="info-box-row"><span className="info-box-label">Interest</span><span className="info-box-val">{lead.interest_category}</span></div>
          </div>
          <div className="form-group">
            <label className="form-label">Assign To *</label>
            <select className="form-control" value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Select hunter…</option>
              {hunters.filter(h => h.status === 'ACTIVE').map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} ({h.assigned_area}) — {h.current_load}/{h.capacity}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-control" value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={!hunterId || loading}>
            {loading ? 'Assigning…' : 'Assign Lead'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ReassignModal({ lead, hunters, onClose, onSuccess }) {
  const [hunterId, setHunterId] = useState('')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!hunterId || !reason.trim()) return
    setLoading(true)
    try {
      await reassignLead(lead.lead_id, { new_hunter_id: hunterId, reason })
      onSuccess('Lead reassigned successfully')
    } catch (e) {
      onSuccess(e.response?.data?.detail ?? 'Reassignment failed', 'error')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Reassign Lead</span>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="info-box">
            <div className="info-box-row"><span className="info-box-label">Store</span><span className="info-box-val">{lead.store_name}</span></div>
            <div className="info-box-row"><span className="info-box-label">Current Hunter</span><span className="info-box-val">{lead.assigned_hunter_name || '—'}</span></div>
          </div>
          <div className="form-group">
            <label className="form-label">New Hunter *</label>
            <select className="form-control" value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Select hunter…</option>
              {hunters.filter(h => h.status === 'ACTIVE' && h.hunter_id !== lead.assigned_hunter_id).map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} ({h.assigned_area})</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Reason *</label>
            <textarea className="form-control" rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for reassignment…" />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={!hunterId || !reason.trim() || loading}>
            {loading ? 'Reassigning…' : 'Reassign'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Kanban Column ───────────────────────────────────────────── */
const STAGE_COLOR = {
  NEW: '#94a3b8', QUALIFIED: '#3b82f6',
  NEGOTIATION: '#f59e0b', CONVERTED: '#10b981', LOST: '#ef4444',
}

function KanbanCard({ lead, onAssign, onReassign }) {
  const days = lead.last_activity_at ? daysAgo(lead.last_activity_at) : null
  const stale = days !== null && days > 7 && ['NEW', 'QUALIFIED', 'NEGOTIATION'].includes(lead.stage)
  return (
    <div style={{
      background: '#fff', border: `1px solid ${stale ? '#fca5a5' : 'var(--color-border)'}`,
      borderRadius: 8, padding: 12, marginBottom: 8, cursor: 'pointer',
      borderLeft: `3px solid ${STAGE_COLOR[lead.stage]}`,
      boxShadow: '0 1px 4px rgba(0,0,0,.05)',
      transition: 'transform .15s, box-shadow .15s',
    }}
    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-1px)'}
    onMouseOut={e => e.currentTarget.style.transform = ''}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <Link to={`/leads/${lead.lead_id}`}
          style={{ fontWeight: 600, fontSize: 13, color: '#1f2937', textDecoration: 'none' }}
          onClick={e => e.stopPropagation()}>
          {lead.store_name}
        </Link>
        <Badge value={lead.priority} />
      </div>
      {lead.brand && <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 4 }}>{lead.brand}</div>}
      <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 6 }}>{lead.interest_category}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {lead.assigned_hunter_name
          ? <span style={{ fontSize: 11, color: '#6b7280' }}>👤 {lead.assigned_hunter_name}</span>
          : <span style={{ fontSize: 11, color: '#ef4444' }}>⚠ Unassigned</span>
        }
        {days !== null && (
          <span style={{ fontSize: 10, color: stale ? '#ef4444' : '#9ca3af' }}>
            {days}d ago {stale ? '🔴' : ''}
          </span>
        )}
      </div>
      {lead.estimated_order_value && (
        <div style={{ fontSize: 11, color: '#D4AF37', fontWeight: 600, marginTop: 4 }}>
          ₹{(lead.estimated_order_value / 100000).toFixed(1)}L
        </div>
      )}
      {lead.stage === 'NEW' && (
        <button className="btn btn-primary btn-sm" style={{ marginTop: 8, width: '100%', justifyContent: 'center' }}
          onClick={e => { e.stopPropagation(); onAssign(lead) }}>
          <UserPlus size={11} /> Assign
        </button>
      )}
      {['QUALIFIED', 'NEGOTIATION'].includes(lead.stage) && (
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, width: '100%', justifyContent: 'center' }}
          onClick={e => { e.stopPropagation(); onReassign(lead) }}>
          <RefreshCw size={11} /> Reassign
        </button>
      )}
    </div>
  )
}

function KanbanBoard({ leads, onAssign, onReassign }) {
  const stages = ['NEW', 'QUALIFIED', 'NEGOTIATION', 'CONVERTED', 'LOST']
  const STAGE_LABELS = {
    NEW: 'New', QUALIFIED: 'Qualified',
    NEGOTIATION: 'Negotiation', CONVERTED: 'Converted', LOST: 'Lost'
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 12, overflowX: 'auto' }}>
      {stages.map(stage => {
        const stageLeads = leads.filter(l => l.stage === stage)
        const totalVal = stageLeads.reduce((s, l) => s + (l.estimated_order_value || 0), 0)
        return (
          <div key={stage} style={{ minWidth: 200 }}>
            {/* Column header */}
            <div style={{
              padding: '10px 12px', borderRadius: '8px 8px 0 0',
              background: `${STAGE_COLOR[stage]}18`,
              borderBottom: `2px solid ${STAGE_COLOR[stage]}`,
              marginBottom: 8,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 12, color: STAGE_COLOR[stage] }}>{STAGE_LABELS[stage]}</span>
                <span style={{
                  background: STAGE_COLOR[stage], color: '#fff',
                  borderRadius: 20, padding: '1px 8px', fontSize: 11, fontWeight: 700
                }}>{stageLeads.length}</span>
              </div>
              {totalVal > 0 && (
                <div style={{ fontSize: 10, color: '#6b7280', marginTop: 3 }}>
                  ₹{(totalVal / 100000).toFixed(1)}L est.
                </div>
              )}
            </div>
            {/* Cards */}
            <div style={{ minHeight: 100 }}>
              {stageLeads.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 8px', color: '#9ca3af', fontSize: 12 }}>
                  No leads
                </div>
              ) : (
                stageLeads.map(l => (
                  <KanbanCard key={l.lead_id} lead={l} onAssign={onAssign} onReassign={onReassign} />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ── Main Leads Page ─────────────────────────────────────────── */
const LEADS_PAGE_SIZE = 50

export default function Leads({ toast }) {
  const [leads, setLeads]     = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(1)
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ stage: 'ACTIVE', priority: '', hunter_id: '', city: '' })
  const [modal, setModal]     = useState(null)
  const [viewMode, setViewMode] = useState('table') // 'table' | 'kanban'

  const load = useCallback(async (pg = page) => {
    setLoading(true)
    try {
      const params = { page: pg, limit: LEADS_PAGE_SIZE }
      if (filters.stage)     params.stage = filters.stage
      if (filters.priority)  params.priority = filters.priority
      if (filters.hunter_id) params.hunter_id = filters.hunter_id
      if (filters.city)      params.city = filters.city
      const [data, h] = await Promise.all([getLeads(params), getHunters()])
      const items = data?.items ?? (Array.isArray(data) ? data : [])
      setLeads(items)
      setTotal(data?.total ?? items.length)
      setHunters(h)
    } catch { toast('Failed to load leads', 'error') }
    finally { setLoading(false) }
  }, [filters, page])

  useEffect(() => { setPage(1) }, [filters])
  useEffect(() => { load(page) }, [load])
  useEffect(() => { document.title = 'Leads — StackLogix' }, [])

  const goToPage = (p) => { setPage(p); load(p) }

  const handleSuccess = (msg, type = 'success') => { toast(msg, type); setModal(null); load(page) }
  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v }))
  const reset = () => setFilters({ stage: 'ACTIVE', priority: '', hunter_id: '', city: '' })

  return (
    <div>
      <div className="page-header">
        <h1>Lead Pool</h1>
        <p>Manage, assign and track all sales leads</p>
      </div>

      {/* View toggle + filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        {/* Toggle buttons */}
        <div style={{ display: 'flex', gap: 4, background: 'var(--color-surface-2)', padding: 4, borderRadius: 8, border: '1px solid var(--color-border)' }}>
          <button
            onClick={() => setViewMode('table')}
            style={{
              padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13,
              display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600,
              background: viewMode === 'table' ? '#fff' : 'transparent',
              color: viewMode === 'table' ? '#1f2937' : '#6b7280',
              boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,.1)' : 'none',
            }}>
            <List size={14} /> Table
          </button>
          <button
            onClick={() => setViewMode('kanban')}
            style={{
              padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13,
              display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600,
              background: viewMode === 'kanban' ? '#fff' : 'transparent',
              color: viewMode === 'kanban' ? '#1f2937' : '#6b7280',
              boxShadow: viewMode === 'kanban' ? '0 1px 3px rgba(0,0,0,.1)' : 'none',
            }}>
            <LayoutGrid size={14} /> Pipeline
          </button>
        </div>

        {/* Filters */}
        <div className="filter-bar" style={{ margin: 0, flex: 1, maxWidth: 800 }}>
          <select value={filters.stage} onChange={e => setFilter('stage', e.target.value)}>
            <option value="ACTIVE">Active Leads</option>
            <option value="">All Stages</option>
            {['NEW','QUALIFIED','NEGOTIATION','CONVERTED','LOST'].map(s => (
              <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
            ))}
          </select>
          <select value={filters.priority} onChange={e => setFilter('priority', e.target.value)}>
            <option value="">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select value={filters.hunter_id} onChange={e => setFilter('hunter_id', e.target.value)}>
            <option value="">All Hunters</option>
            {hunters.map(h => <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>)}
          </select>
          <input type="text" placeholder="City…" value={filters.city}
            onChange={e => setFilter('city', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && load()} />
          <button className="btn btn-ghost btn-sm" onClick={reset}>Reset</button>
        </div>
      </div>

      {/* Pagination row */}
      {!loading && total > LEADS_PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
            {(page - 1) * LEADS_PAGE_SIZE + 1}–{Math.min(page * LEADS_PAGE_SIZE, total)} of {total}
          </span>
          <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => goToPage(page - 1)}>← Prev</button>
          <button className="btn btn-ghost btn-sm" disabled={page * LEADS_PAGE_SIZE >= total} onClick={() => goToPage(page + 1)}>Next →</button>
        </div>
      )}

      {/* Content */}
      {loading ? <Spinner /> : viewMode === 'kanban' ? (
        <KanbanBoard
          leads={leads}
          onAssign={lead => setModal({ type: 'assign', lead })}
          onReassign={lead => setModal({ type: 'reassign', lead })}
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            {leads.length === 0 ? (
              <div className="empty-state">
                <UserPlus size={40} />
                <p>No leads found matching filters</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Store Name</th>
                    {/* <th>Brand</th> */}
                    <th>City / Area</th>
                    <th>Contact</th>
                    <th>Interest</th>
                    {/* <th>Est. Value</th> */}
                    <th>Priority</th>
                    <th>Stage</th>
                    <th>Assigned Hunter</th>
                    <th>Last Activity</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map(lead => {
                    const stage = (lead.stage || '').toUpperCase()
                    const days = lead.last_activity_at ? daysAgo(lead.last_activity_at) : null
                    const stale = days !== null && days > 7 && ['NEW','QUALIFIED','NEGOTIATION'].includes(stage)
                    return (
                      <tr key={lead.lead_id} style={{ background: stale ? 'rgba(239,68,68,.04)' : undefined }}>
                        <td>
                          <Link to={`/leads/${lead.lead_id}`}
                            style={{ fontWeight: 600, color: '#1f2937', textDecoration: 'none' }}
                            className="hover-gold">
                            {lead.store_name}
                          </Link>
                        </td>
                        {/* <td style={{ color: '#6b7280' }}>{lead.brand}</td> */}
                        <td>{lead.city}{lead.area ? ` (${lead.area})` : ''}</td>
                        <td style={{ fontSize: 12 }}>{lead.contact_person}</td>
                        <td>{lead.interest_category}</td>
                        {/* <td style={{ fontWeight: 600, color: '#D4AF37' }}>
                          {lead.estimated_order_value ? formatINR(lead.estimated_order_value) : '—'}
                        </td> */}
                        <td><Badge value={lead.priority} /></td>
                        <td><Badge value={lead.stage} /></td>
                        <td>
                          {lead.assigned_hunter_id
                            ? <Link to={`/hunters/${lead.assigned_hunter_id}`}
                                style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 13 }}>
                                {lead.assigned_hunter_name}
                              </Link>
                            : <span style={{ color: '#ef4444', fontSize: 12 }}>⚠ Unassigned</span>
                          }
                        </td>
                        <td style={{ fontSize: 12, color: stale ? '#ef4444' : '#9ca3af' }}>
                          {days !== null ? `${days}d ago${stale ? ' 🔴' : ''}` : '—'}
                        </td>
                        <td>
                          {stage === 'NEW' ? (
                            <button className="btn btn-primary btn-sm"
                              onClick={() => setModal({ type: 'assign', lead })}>
                              <UserPlus size={12} /> Assign
                            </button>
                          ) : ['QUALIFIED','NEGOTIATION'].includes(stage) ? (
                            <button className="btn btn-ghost btn-sm"
                              onClick={() => setModal({ type: 'reassign', lead })}>
                              <RefreshCw size={12} /> Reassign
                            </button>
                          ) : <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>—</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {modal?.type === 'assign' && (
        <AssignModal lead={modal.lead} hunters={hunters}
          onClose={() => setModal(null)} onSuccess={handleSuccess} />
      )}
      {modal?.type === 'reassign' && (
        <ReassignModal lead={modal.lead} hunters={hunters}
          onClose={() => setModal(null)} onSuccess={handleSuccess} />
      )}
    </div>
  )
}

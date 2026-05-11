import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { X, UserPlus, RefreshCw, List, LayoutGrid, Plus } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { getLeads, getHunters, assignLead, reassignLead, getRecommendedHunters } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import AddLeadModal from '../components/AddLeadModal'
import { daysAgo } from '../utils'

/* ── Shared Tailwind class strings ─────────────────────────── */
const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const modalOverlayCls = "fixed inset-0 bg-black/65 flex items-center justify-center z-[100] p-5 animate-fade-in"
const modalCls = "bg-white rounded-[18px] w-full max-w-[480px] animate-slide-up max-h-[90vh] overflow-y-auto"
const modalBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const modalHeaderCls = "flex items-center justify-between px-[24px] py-[20px]"
const modalHeaderBorder = { borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }
const modalBodyCls = "px-[24px] py-[24px] flex flex-col gap-4"
const modalFooterCls = "px-[24px] py-[20px] flex gap-2.5 justify-end"
const modalFooterBorder = { borderTop: '1px solid rgba(0, 0, 0, 0.08)' }
const formGroupCls = "flex flex-col gap-1.5"
const formLabelCls = "text-[14px] font-normal text-[#7a7a7a] tracking-[-0.224px]"
const formControlCls = "bg-white border text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px]"
const formControlBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const btnGhostCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent text-[#ef9121] hover:bg-[#fffbf3] transition-all disabled:opacity-50 tracking-[-0.374px]"
const btnGhostBorder = { border: '1px solid #ef9121' }
const btnPrimaryCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all disabled:opacity-50 tracking-[-0.374px]"
const infoBoxCls = "bg-[#f5f5f7] rounded-[11px] p-[16px]"
const infoBoxBorder = { border: '1px solid rgba(0, 0, 0, 0.06)' }

function InfoRow({ label, val }) {
  return (
    <div className="flex gap-2 text-[14px] mb-1 last:mb-0 tracking-[-0.224px]" style={sfProText}>
      <span className="text-[#7a7a7a] min-w-[110px]">{label}</span>
      <span className="text-[#1d1d1f] font-medium">{val}</span>
    </div>
  )
}

// ── Reason label map ───────────────────────────────────────────
const REASON_LABELS = {
  territory_primary: { label: 'Primary Territory', color: '#ef9121', bg: '#fffbf3' },
  territory_secondary: { label: 'Secondary Territory', color: '#5b21b6', bg: '#ede9fe' },
  city_match: { label: 'City Match', color: '#047857', bg: '#d1fae5' },
  region_match: { label: 'Region Match', color: '#0e7490', bg: '#cffafe' },
  specialization_match: { label: 'Specialization', color: '#c2410c', bg: '#ffedd5' },
  low_workload: { label: 'Low Workload', color: '#166534', bg: '#dcfce7' },
  territory_experience: { label: 'Territory Exp.', color: '#92400e', bg: '#fef3c7' },
  recent_visits: { label: 'Recent Visits', color: '#1d4ed8', bg: '#dbeafe' },
  available: { label: 'Available', color: '#065f46', bg: '#ecfdf5' },
}

function ReasonChip({ reason }) {
  const meta = REASON_LABELS[reason]
  if (!meta) return null
  return (
    <span style={{
      fontSize: 10, fontWeight: 600, letterSpacing: '0.02em',
      padding: '2px 7px', borderRadius: 20,
      color: meta.color, background: meta.bg,
      border: `1px solid ${meta.color}30`,
      whiteSpace: 'nowrap',
    }}>
      {meta.label}
    </span>
  )
}

function HunterOption({ h, selected, onSelect }) {
  const loadPct = h.load_pct ?? Math.round(((h.cur_leads || 0) / (h.capacity || 10)) * 100)
  const barColor = loadPct >= 90 ? '#ef4444' : loadPct >= 65 ? '#f59e0b' : '#10b981'
  const isRec = h.is_recommended

  return (
    <div
      onClick={() => onSelect(h.hunter_id)}
      style={{
        padding: '12px 14px',
        borderRadius: 12,
        cursor: 'pointer',
        border: selected
          ? '2px solid #ef9121'
          : isRec
            ? '1.5px solid #10b98150'
            : '1px solid rgba(0,0,0,0.08)',
        background: selected ? '#fffbf3' : isRec ? '#f0fdf4' : '#fafafa',
        transition: 'all 0.15s',
        position: 'relative',
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#1d1d1f', fontFamily: 'Inter, system-ui, sans-serif' }}>
            {h.name}
          </span>
          {isRec && (
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
              background: 'linear-gradient(90deg,#10b981,#059669)', color: '#fff',
            }}>
              ⭐ Recommended
            </span>
          )}
        </div>
        <span style={{
          fontSize: 13, fontWeight: 700, color: '#ef9121',
          background: '#fffbf3', borderRadius: 8, padding: '2px 8px',
        }}>
          {h.score} pts
        </span>
      </div>

      {/* City / specialization */}
      <div style={{ fontSize: 12, color: '#7a7a7a', marginBottom: 6 }}>
        {[h.primary_city, h.specialization].filter(Boolean).join(' · ')}
      </div>

      {/* Workload bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <div style={{ flex: 1, height: 4, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(loadPct, 100)}%`, height: '100%', background: barColor, borderRadius: 4, transition: 'width 0.4s' }} />
        </div>
        <span style={{ fontSize: 11, color: '#7a7a7a', whiteSpace: 'nowrap' }}>
          {h.cur_leads}/{h.capacity} leads · {loadPct}%
        </span>
      </div>

      {/* Match reason chips */}
      {h.match_reasons?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {h.match_reasons.map(r => <ReasonChip key={r} reason={r} />)}
        </div>
      )}
    </div>
  )
}

function AssignModal({ lead, onClose, onSuccess }) {
  const [hunterId, setHunterId] = useState('')
  const [priority, setPriority] = useState(lead.priority || 'MEDIUM')
  const [loading, setLoading] = useState(false)
  const [recs, setRecs] = useState([])
  const [recLoading, setRecLoading] = useState(true)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    setRecLoading(true)
    getRecommendedHunters(lead.lead_id)
      .then(data => setRecs(data.recommendations || []))
      .catch(() => setRecs([]))
      .finally(() => setRecLoading(false))
  }, [lead.lead_id])

  const displayed = showAll ? recs : recs.slice(0, 5)
  const selectedHunter = recs.find(h => h.hunter_id === hunterId)

  const submit = async () => {
    if (!hunterId) return
    setLoading(true)
    try {
      await assignLead(lead.lead_id, { hunter_id: hunterId, priority })
      onSuccess('Lead assigned successfully')
    } catch (e) { onSuccess(e.response?.data?.detail ?? 'Assignment failed', 'error') }
    finally { setLoading(false) }
  }

  return (
    <div className={modalOverlayCls} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...modalBorder, background: '#fff', borderRadius: 18, width: '100%', maxWidth: 520, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div className={modalHeaderCls} style={modalHeaderBorder}>
          <div>
            <span className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Assign Lead</span>
            <div className="text-[13px] text-[#7a7a7a] mt-0.5" style={sfProText}>{lead.store_name} · {lead.city}</div>
          </div>
          <button className="bg-none border-none text-[#7a7a7a] hover:text-[#1d1d1f] transition-colors" onClick={onClose}><X size={20} /></button>
        </div>

        {/* Lead summary */}
        <div style={{ padding: '12px 24px', background: '#f5f5f7', borderBottom: '1px solid rgba(0,0,0,0.06)', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {[
              { label: 'Interest', val: lead.interest_category || '—' },
              { label: 'Priority', val: lead.priority || '—' },
              { label: 'Source', val: lead.source || '—' },
            ].map(({ label, val }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2 }}>{label}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#1d1d1f' }}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Hunter list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#1d1d1f' }}>Select Hunter</span>
            {recs.length > 5 && (
              <button
                onClick={() => setShowAll(v => !v)}
                style={{ fontSize: 12, color: '#ef9121', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
              >
                {showAll ? 'Show less' : `Show all ${recs.length}`}
              </button>
            )}
          </div>

          {recLoading ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#7a7a7a', fontSize: 14 }}>
              <div style={{ marginBottom: 8 }}>⏳ Loading recommendations…</div>
            </div>
          ) : recs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#7a7a7a', fontSize: 14 }}>No eligible hunters found.</div>
          ) : (
            displayed.map(h => (
              <HunterOption key={h.hunter_id} h={h} selected={hunterId === h.hunter_id} onSelect={setHunterId} />
            ))
          )}
        </div>

        {/* Priority + action */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(0,0,0,0.08)', flexShrink: 0, background: '#fff' }}>
          <div className={formGroupCls} style={{ marginBottom: 14 }}>
            <label className={formLabelCls} style={sfProText}>Priority</label>
            <select className={formControlCls} style={{ ...formControlBorder, ...sfProText }} value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
          {selectedHunter && (
            <div style={{ marginBottom: 12, padding: '8px 12px', background: '#f0fdf4', borderRadius: 10, border: '1px solid #bbf7d0', fontSize: 13, color: '#065f46' }}>
              ✓ <strong>{selectedHunter.name}</strong> selected · score {selectedHunter.score} · {selectedHunter.cur_leads}/{selectedHunter.capacity} leads
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} onClick={onClose}>Cancel</button>
            <button className={btnPrimaryCls} style={sfProText} onClick={submit} disabled={!hunterId || loading}>
              {loading ? 'Assigning…' : 'Assign Lead'}
            </button>
          </div>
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
    } catch (e) { onSuccess(e.response?.data?.detail ?? 'Reassignment failed', 'error') }
    finally { setLoading(false) }
  }

  return (
    <div className={modalOverlayCls} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={modalCls} style={modalBorder}>
        <div className={modalHeaderCls} style={modalHeaderBorder}>
          <span className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Reassign Lead</span>
          <button className="bg-none border-none text-[#7a7a7a] hover:text-[#1d1d1f] transition-colors" onClick={onClose}><X size={20} /></button>
        </div>
        <div className={modalBodyCls}>
          <div className={infoBoxCls} style={infoBoxBorder}>
            <InfoRow label="Store" val={lead.store_name} />
            <InfoRow label="Current Hunter" val={lead.assigned_hunter_name || '—'} />
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls} style={sfProText}>New Hunter *</label>
            <select className={formControlCls} style={{ ...formControlBorder, ...sfProText }} value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Select hunter…</option>
              {hunters.filter(h => h.status === 'ACTIVE' && h.hunter_id !== lead.assigned_hunter_id).map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} ({h.assigned_area})</option>
              ))}
            </select>
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls} style={sfProText}>Reason *</label>
            <textarea className={`${formControlCls} resize-y min-h-[80px]`} style={{ ...formControlBorder, ...sfProText }} rows={2} value={reason}
              onChange={e => setReason(e.target.value)} placeholder="Reason for reassignment…" />
          </div>
        </div>
        <div className={modalFooterCls} style={modalFooterBorder}>
          <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} onClick={onClose}>Cancel</button>
          <button className={btnPrimaryCls} style={sfProText} onClick={submit} disabled={!hunterId || !reason.trim() || loading}>
            {loading ? 'Reassigning…' : 'Reassign'}
          </button>
        </div>
      </div>
    </div>
  )
}

const STAGE_COLOR = { NEW: '#94a3b8', QUALIFIED: '#3b82f6', NEGOTIATION: '#f59e0b', CONVERTED: '#10b981', LOST: '#ef4444' }
const STAGE_LABELS = { NEW: 'New', QUALIFIED: 'Qualified', NEGOTIATION: 'Negotiation', CONVERTED: 'Converted', LOST: 'Lost' }

function KanbanCard({ lead, onAssign, onReassign }) {
  const days = lead.last_activity_at ? daysAgo(lead.last_activity_at) : null
  const stale = days !== null && days > 7 && ['NEW', 'QUALIFIED', 'NEGOTIATION'].includes(lead.stage)

  return (
    <div className="bg-surface rounded-lg p-3 mb-2 cursor-pointer shadow-[0_1px_4px_rgba(0,0,0,.05)]
                    transition-all hover:-translate-y-px"
      style={{ border: `1px solid ${stale ? '#fca5a5' : '#e5e7eb'}`, borderLeft: `3px solid ${STAGE_COLOR[lead.stage]}` }}>
      <div className="flex justify-between items-start mb-1.5">
        <Link to={`/leads/${lead.lead_id}`} onClick={e => e.stopPropagation()}
          className="font-semibold text-[13px] text-txt hover:text-gold transition-colors">{lead.store_name}</Link>
        <Badge value={lead.priority} />
      </div>
      {lead.brand && <div className="text-[11px] text-txt-faint mb-1">{lead.brand}</div>}
      <div className="text-[11px] text-txt-muted mb-1.5">{lead.interest_category}</div>
      <div className="flex justify-between items-center">
        {lead.assigned_hunter_name
          ? <span className="text-[11px] text-txt-muted">👤 {lead.assigned_hunter_name}</span>
          : <span className="text-[11px] text-danger">⚠ Unassigned</span>}
        {days !== null && <span className="text-[10px]" style={{ color: stale ? '#ef4444' : '#c8c8c8' }}>{days}d ago {stale ? '🔴' : ''}</span>}
      </div>
      {lead.stage === 'NEW' && (
        <button className={`${btnPrimaryCls} mt-2 w-full justify-center text-xs py-1`}
          onClick={e => { e.stopPropagation(); onAssign(lead) }}>
          <UserPlus size={11} /> Assign
        </button>
      )}
      {['QUALIFIED', 'NEGOTIATION'].includes(lead.stage) && (
        <button className={`${btnGhostCls} mt-2 w-full justify-center text-xs py-1`}
          onClick={e => { e.stopPropagation(); onReassign(lead) }}>
          <RefreshCw size={11} /> Reassign
        </button>
      )}
    </div>
  )
}

function KanbanBoard({ leads, onAssign, onReassign }) {
  return (
    <div className="grid grid-cols-5 gap-3 overflow-x-auto">
      {['NEW', 'QUALIFIED', 'NEGOTIATION', 'CONVERTED', 'LOST'].map(stage => {
        const stageLeads = leads.filter(l => l.stage === stage)
        return (
          <div key={stage} className="min-w-[200px]">
            <div className="px-3 py-2.5 rounded-t-lg mb-2 border-b-2"
              style={{ background: `${STAGE_COLOR[stage]}18`, borderColor: STAGE_COLOR[stage] }}>
              <div className="flex justify-between items-center">
                <span className="font-bold text-xs" style={{ color: STAGE_COLOR[stage] }}>{STAGE_LABELS[stage]}</span>
                <span className="text-white text-[11px] font-bold px-2 py-px rounded-full"
                  style={{ background: STAGE_COLOR[stage] }}>{stageLeads.length}</span>
              </div>
            </div>
            <div className="min-h-[100px]">
              {stageLeads.length === 0
                ? <div className="text-center py-6 text-txt-faint text-xs">No leads</div>
                : stageLeads.map(l => <KanbanCard key={l.lead_id} lead={l} onAssign={onAssign} onReassign={onReassign} />)
              }
            </div>
          </div>
        )
      })}
    </div>
  )
}

const LEADS_PAGE_SIZE = 50

export default function Leads() {
  const toast = useToast()
  const [leads, setLeads] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ stage: 'ACTIVE', priority: '', hunter_id: '', city: '' })
  const [modal, setModal] = useState(null)
  const [viewMode, setViewMode] = useState('table')
  const [showAddLead, setShowAddLead] = useState(false)

  const load = useCallback(async (pg = page) => {
    setLoading(true)
    try {
      const params = { page: pg, limit: LEADS_PAGE_SIZE }
      if (filters.stage) params.stage = filters.stage
      if (filters.priority) params.priority = filters.priority
      if (filters.hunter_id) params.hunter_id = filters.hunter_id
      if (filters.city) params.city = filters.city
      const [data, h] = await Promise.all([getLeads(params), getHunters()])
      const items = data?.items ?? (Array.isArray(data) ? data : [])
      setLeads(items); setTotal(data?.total ?? items.length); setHunters(h)
    } catch { toast('Failed to load leads', 'error') }
    finally { setLoading(false) }
  }, [filters, page])

  useEffect(() => { setPage(1) }, [filters])
  useEffect(() => { load(page) }, [load])
  useEffect(() => { document.title = 'Leads — StackLogix' }, [])

  const handleSuccess = (msg, type = 'success') => { toast(msg, type); setModal(null); load(page) }
  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v }))
  const reset = () => setFilters({ stage: 'NEW', priority: '', hunter_id: '', city: '' })

  const selCls = "bg-white text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[14px] min-w-[140px] focus:outline-none tracking-[-0.224px]"
  const selBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
  const viewBtnCls = (active) => `flex items-center gap-1.5 px-[16px] py-[8px] rounded-[8px] border-none cursor-pointer text-[14px] font-normal transition-all tracking-[-0.224px] ${active ? 'bg-white text-[#1d1d1f]' : 'bg-transparent text-[#7a7a7a]'}`
  const viewBtnBorder = (active) => active ? { border: '1px solid rgba(0, 0, 0, 0.08)' } : {}

  const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]" style={sfProDisplay}>Lead Pool</h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>Manage, assign and track all sales leads</p>
        </div>
        <button
          onClick={() => setShowAddLead(true)}
          className={btnPrimaryCls}
          style={sfProText}
        >
          <Plus size={16} /> Add Lead
        </button>
      </div>

      <AddLeadModal
        isOpen={showAddLead}
        onClose={() => setShowAddLead(false)}
        onSuccess={(result) => {
          toast(result?.message || 'Lead created successfully', 'success')
          setShowAddLead(false)
          setPage(1)
          load(1)
        }}
      />

      <div className="flex justify-between items-center flex-wrap gap-6 mb-[24px]">
        {/* View toggle */}
        <div className="flex gap-1 bg-[#f5f5f7] p-1 rounded-[11px]" style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}>
          <button onClick={() => setViewMode('table')} className={viewBtnCls(viewMode === 'table')} style={{ ...viewBtnBorder(viewMode === 'table'), ...sfProText }}><List size={14} /> Table</button>
          <button onClick={() => setViewMode('kanban')} className={viewBtnCls(viewMode === 'kanban')} style={{ ...viewBtnBorder(viewMode === 'kanban'), ...sfProText }}><LayoutGrid size={14} /> Pipeline</button>
        </div>

        {/* Filters */}
        <div className="flex items-center justify-end gap-2.5 flex-wrap flex-1 max-w-[900px] ml-auto">
          <select className={selCls} style={{ ...selBorder, ...sfProText }} value={filters.stage} onChange={e => setFilter('stage', e.target.value)}>
            {/* <option value="ACTIVE">Active Leads</option> */}
            <option value="">All Stages</option>
            {['NEW', 'QUALIFIED', 'NEGOTIATION', 'CONVERTED', 'LOST'].map(s => (
              <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
            ))}
            <option value="ACTIVE">Active Leads</option>
          </select>
          <select className={selCls} style={{ ...selBorder, ...sfProText }} value={filters.priority} onChange={e => setFilter('priority', e.target.value)}>
            <option value="">All Priorities</option>
            <option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
          </select>
          <select className={selCls} style={{ ...selBorder, ...sfProText }} value={filters.hunter_id} onChange={e => setFilter('hunter_id', e.target.value)}>
            <option value="">All Hunters</option>
            {hunters.map(h => <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>)}
          </select>
          <input type="text" placeholder="City…" value={filters.city}
            className="bg-white text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[14px] min-w-[120px] focus:outline-none tracking-[-0.224px]"
            style={{ ...selBorder, ...sfProText }}
            onChange={e => setFilter('city', e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
          <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} onClick={reset}>Reset</button>
        </div>
      </div>

      {!loading && total > LEADS_PAGE_SIZE && (
        <div className="flex items-center gap-3 mb-[24px] justify-end">
          <span className="text-[14px] text-[#7a7a7a] tracking-[-0.224px]" style={sfProText}>{(page - 1) * LEADS_PAGE_SIZE + 1}–{Math.min(page * LEADS_PAGE_SIZE, total)} of {total}</span>
          <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} disabled={page === 1} onClick={() => { setPage(p => p - 1); load(page - 1) }}>← Prev</button>
          <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} disabled={page * LEADS_PAGE_SIZE >= total} onClick={() => { setPage(p => p + 1); load(page + 1) }}>Next →</button>
        </div>
      )}

      {loading ? <Spinner /> : viewMode === 'kanban' ? (
        <KanbanBoard leads={leads} onAssign={lead => setModal({ type: 'assign', lead })} onReassign={lead => setModal({ type: 'reassign', lead })} />
      ) : (
        <div className="bg-white rounded-[18px] overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <div className="overflow-x-auto">
            {leads.length === 0 ? (
              <div className="text-center py-12 px-5 text-txt-muted">
                <UserPlus size={40} className="opacity-30 mx-auto mb-3" />
                <p className="text-sm">No leads found matching filters</p>
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th>Store Name</th><th>City / Area</th><th>Contact</th><th>Interest</th>
                    <th>Priority</th><th>Stage</th><th>Assigned Hunter</th><th>Last Activity</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map(lead => {
                    const stage = (lead.stage || '').toUpperCase()
                    const days = lead.last_activity_at ? daysAgo(lead.last_activity_at) : null
                    const stale = days !== null && days > 7 && ['NEW', 'QUALIFIED', 'NEGOTIATION'].includes(stage)
                    return (
                      <tr key={lead.lead_id} style={{ background: stale ? 'rgba(239,68,68,.04)' : undefined }}>
                        <td>
                          <Link to={`/leads/${lead.lead_id}`} className="font-semibold text-txt hover:text-gold transition-colors">{lead.store_name}</Link>
                        </td>
                        <td>{lead.city}{lead.area ? ` (${lead.area})` : ''}</td>
                        <td className="text-xs">{lead.contact_person}</td>
                        <td>{lead.interest_category}</td>
                        <td><Badge value={lead.priority} /></td>
                        <td><Badge value={lead.stage} /></td>
                        <td>
                          {lead.assigned_hunter_id
                            ? <Link to={`/hunters/${lead.assigned_hunter_id}`} className="text-info text-[13px] hover:underline">{lead.assigned_hunter_name}</Link>
                            : <span className="text-danger text-xs">⚠ Unassigned</span>}
                        </td>
                        <td className="text-xs" style={{ color: stale ? '#ef4444' : '#c8c8c8' }}>
                          {days !== null ? `${days}d ago${stale ? ' 🔴' : ''}` : '—'}
                        </td>
                        <td>
                          {stage === 'NEW' ? (
                            <button className={`${btnPrimaryCls} text-xs py-1 px-2`} onClick={() => setModal({ type: 'assign', lead })}>
                              <UserPlus size={12} /> Assign
                            </button>
                          ) : ['QUALIFIED', 'NEGOTIATION'].includes(stage) ? (
                            <button className={`${btnGhostCls} text-xs py-1 px-2`} onClick={() => setModal({ type: 'reassign', lead })}>
                              <RefreshCw size={12} /> Reassign
                            </button>
                          ) : <span className="text-[11px] text-txt-muted">—</span>}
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
        <AssignModal lead={modal.lead} onClose={() => setModal(null)} onSuccess={handleSuccess} />
      )}
      {modal?.type === 'reassign' && (
        <ReassignModal lead={modal.lead} hunters={hunters} onClose={() => setModal(null)} onSuccess={handleSuccess} />
      )}
    </div>
  )
}

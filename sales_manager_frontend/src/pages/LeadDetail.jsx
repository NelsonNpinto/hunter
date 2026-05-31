import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, UserPlus, RefreshCw, TrendingUp, XCircle,
  CheckCircle, AlertTriangle, MapPin, Phone,
  FileText, Activity, Info, ChevronRight, X
} from 'lucide-react'
import {
  getLead, getHunters, assignLead, reassignLead,
  changeLeadStage, addNote, getNotes, getRecommendedHunters, getLeadStageHistory
} from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, timeAgo, fmtDate, daysAgo } from '../utils'
import { useToast } from '../components/common/Toast';


/* ── Shared class strings ──────────────────────────── */
const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }
const modalOverlayCls = "fixed inset-0 bg-black/65 flex items-center justify-center z-[100] p-5"
const modalCls = "bg-white rounded-[18px] w-full max-w-[480px] max-h-[90vh] overflow-y-auto"
const modalBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const modalHeaderCls = "flex items-center justify-between px-[24px] py-[20px]"
const modalHeaderBorder = { borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }
const modalBodyCls = "px-[24px] py-[24px] flex flex-col gap-4"
const modalFooterCls = "px-[24px] py-[20px] flex gap-2.5 justify-end"
const modalFooterBorder = { borderTop: '1px solid rgba(0, 0, 0, 0.08)' }
const formGroupCls = "flex flex-col gap-1.5"
const formLabelCls = "text-[14px] font-normal text-[#7a7a7a] tracking-[-0.224px]"
const formCtrlCls = "bg-white text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px]"
const formCtrlBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const btnGhostCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent text-[#ef9121] hover:bg-[#fffbf3] transition-all disabled:opacity-50 tracking-[-0.374px]"
const btnGhostBorder = { border: '1px solid #ef9121' }
const btnPrimaryCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all disabled:opacity-50 tracking-[-0.374px]"
const tabBtnCls = (active) =>
  `flex items-center gap-1.5 px-4 py-2.5 border-none rounded-sm cursor-pointer text-[14px] font-normal transition-all tracking-[-0.224px] ${active ? 'bg-[#ef9121]/10 text-[#ef9121]' : 'bg-transparent text-[#7a7a7a] hover:text-[#1d1d1f]'}`

/* ── Action colours ──────────────────────────────────────── */
const ACTION_COLOR = {
  CREATED:'#a3a3a3', ASSIGNED:'#3b82f6', REASSIGNED:'#f59e0b', STAGE_CHANGED:'#8b5cf6',
  CONVERTED:'#10b981', LOST:'#ef4444', NOTE_ADDED:'#ef9121', ESCALATED:'#ef4444',
  APPROVED:'#10b981', REJECTED:'#ef4444',
}

/* ── Reason label map ───────────────────────────────────────────── */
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
          {h.match_reasons.map((r, i) => <ReasonChip key={`${r}-${i}`} reason={r} />)}
        </div>
      )}
    </div>
  )
}

/* ── SLA chip ────────────────────────────────────────────── */
function SLAChip({ label, value, overdue }) {
  return (
    <div className="px-3.5 py-2 rounded-lg border"
         style={{
           background: overdue ? 'rgba(239,68,68,.08)' : 'rgba(16,185,129,.08)',
           borderColor: overdue ? '#fca5a5' : '#a7f3d0',
         }}>
      <div className="text-[10px] font-semibold text-txt-muted uppercase tracking-[.05em]">{label}</div>
      <div className="text-[13px] font-bold mt-0.5" style={{ color: overdue ? '#ef4444' : '#10b981' }}>{value}</div>
    </div>
  )
}

/* ── Timeline entry ──────────────────────────────────────── */
function TimelineEntry({ entry }) {
  const color = ACTION_COLOR[entry.action] || '#a3a3a3'
  return (
    <div className="flex gap-3 pb-5 relative">
      {/* connector line */}
      <div className="absolute left-[15px] top-7 bottom-0 w-px bg-border" />
      <div className="w-[30px] h-[30px] rounded-full shrink-0 flex items-center justify-center"
           style={{ background:`${color}18`, border:`1.5px solid ${color}`, color }}>
        <Activity size={14} />
      </div>
      <div className="flex-1 pt-1">
        <div className="flex justify-between items-start">
          <span className="font-semibold text-[13px] text-txt">{entry.action.replace(/_/g,' ')}</span>
          <span className="text-[11px] text-txt-faint">{timeAgo(entry.timestamp)}</span>
        </div>
        {(entry.old_value || entry.new_value) && (
          <div className="text-xs text-txt-muted mt-0.5">
            {entry.old_value && <span className="line-through mr-1.5">{entry.old_value}</span>}
            {entry.new_value && <span className="text-txt font-semibold">→ {entry.new_value}</span>}
          </div>
        )}
        {entry.note && <div className="text-xs text-txt-muted mt-1 italic">"{entry.note}"</div>}
        <div className="text-[11px] text-txt-faint mt-0.5">by {entry.actor_name}</div>
      </div>
    </div>
  )
}

/* ── Notes Tab ───────────────────────────────────────────── */
const NOTE_TYPE_COLOR = { GENERAL:'#a3a3a3', COACHING:'#3b82f6', ESCALATION:'#ef4444', REVIEW:'#ef9121' }

function NotesTab({ leadId, toast }) {
  const [notes, setNotes]     = useState([])
  const [text, setText]       = useState('')
  const [noteType, setNoteType] = useState('GENERAL')
  const [saving, setSaving]   = useState(false)

  const load = () => getNotes({ entity_type:'LEAD', entity_id: leadId }).then(setNotes)
  useEffect(() => { load() }, [leadId])

  const save = async () => {
    if (!text.trim()) return
    setSaving(true)
    try {
      await addNote({ entity_type:'LEAD', entity_id: leadId, note_text: text, note_type: noteType })
      setText(''); load(); toast('Note added')
    } catch { toast('Failed to add note', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div>
      <div className="bg-surface-alt border border-border rounded-lg p-4 mb-5">
        <div className="flex gap-2.5 mb-2.5">
          <select className={`${formCtrlCls} w-40`} value={noteType} onChange={e => setNoteType(e.target.value)}>
            <option value="GENERAL">General</option>
            <option value="COACHING">Coaching</option>
            <option value="ESCALATION">Escalation</option>
            <option value="REVIEW">Review</option>
          </select>
        </div>
        <textarea className={`${formCtrlCls} resize-y min-h-[80px]`} placeholder="Add a note…" rows={3}
          value={text} onChange={e => setText(e.target.value)} />
        <div className="mt-2.5 flex justify-end">
          <button className={btnPrimaryCls} onClick={save} disabled={!text.trim() || saving}>
            {saving ? 'Saving…' : 'Add Note'}
          </button>
        </div>
      </div>
      {notes.length === 0
        ? <div className="text-center py-8 text-txt-muted text-sm">No notes yet</div>
        : notes.map(n => (
          <div key={n.note_id} className="px-4 py-3.5 mb-2.5 rounded-lg bg-surface border border-border"
               style={{ borderLeft:`4px solid ${NOTE_TYPE_COLOR[n.note_type]||'#a3a3a3'}` }}>
            <div className="flex justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-[.05em]"
                    style={{ color: NOTE_TYPE_COLOR[n.note_type]||'#a3a3a3' }}>{n.note_type}</span>
              <span className="text-[11px] text-txt-faint">{timeAgo(n.created_at)} · {n.created_by}</span>
            </div>
            <p className="text-[13px] text-txt m-0 leading-relaxed">{n.note_text}</p>
          </div>
        ))
      }
    </div>
  )
}

/* ── Stage Change Modal ──────────────────────────────────── */
const STAGE_TRANSITIONS = {
  NEW:['QUALIFIED','NEGOTIATION','LOST'], QUALIFIED:['NEGOTIATION','LOST'],
  NEGOTIATION:['CONVERTED','LOST'], CONVERTED:[], LOST:[],
}
function StageModal({ lead, onClose, onSuccess }) {
  const options = STAGE_TRANSITIONS[lead.stage] || []
  const [newStage, setNewStage] = useState(options[0] || '')
  const [note, setNote]         = useState('')
  const [lostReason, setLostReason] = useState('')
  const [loading, setLoading]   = useState(false)

  const submit = async () => {
    if (!newStage || (newStage === 'LOST' && !lostReason.trim())) return
    setLoading(true)
    try {
      await changeLeadStage(lead.lead_id, { new_stage: newStage, note, lost_reason: lostReason||undefined })
      onSuccess(`Stage changed to ${newStage}`)
    } catch (e) { onSuccess(e.response?.data?.detail||'Failed', 'error') }
    finally { setLoading(false) }
  }

  return (
    <div className={modalOverlayCls} onClick={e => e.target===e.currentTarget && onClose()}>
      <div className={modalCls}>
        <div className={modalHeaderCls} style={modalHeaderBorder}>
          <span className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Change Lead Stage</span>
          <button className="text-[#7a7a7a] hover:text-[#1d1d1f] transition-colors" onClick={onClose}><X size={20}/></button>
        </div>
        <div className={modalBodyCls}>
          <div className={formGroupCls}>
            <label className={formLabelCls} style={sfProText}>Move to Stage</label>
            <select className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={newStage} onChange={e => setNewStage(e.target.value)}>
              {options.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
            </select>
          </div>
          {newStage === 'LOST' && (
            <div className={formGroupCls}>
              <label className={formLabelCls} style={sfProText}>Lost Reason *</label>
              <textarea className={`${formCtrlCls} resize-y min-h-[64px]`} style={{ ...formCtrlBorder, ...sfProText }} rows={2}
                placeholder="Reason for losing this lead…" value={lostReason} onChange={e => setLostReason(e.target.value)} />
            </div>
          )}
          <div className={formGroupCls}>
            <label className={formLabelCls} style={sfProText}>Note (optional)</label>
            <textarea className={`${formCtrlCls} resize-y min-h-[64px]`} style={{ ...formCtrlBorder, ...sfProText }} rows={2}
              placeholder="Add context…" value={note} onChange={e => setNote(e.target.value)} />
          </div>
        </div>
        <div className={modalFooterCls}>
          <button className={btnGhostCls} onClick={onClose}>Cancel</button>
          <button className={btnPrimaryCls} onClick={submit}
            disabled={!newStage || loading || (newStage==='LOST' && !lostReason.trim())}>
            {loading ? 'Saving…' : 'Change Stage'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Assign / Reassign Modal ─────────────────────────────── */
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
            <select className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={priority} onChange={e => setPriority(e.target.value)}>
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
          <div className={formGroupCls}>
            <label className={formLabelCls} style={sfProText}>New Hunter *</label>
            <select className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Select hunter…</option>
              {hunters.filter(h => h.status === 'ACTIVE' && h.hunter_id !== lead.assigned_hunter_id).map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} ({h.assigned_area})</option>
              ))}
            </select>
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls} style={sfProText}>Reason *</label>
            <textarea className={`${formCtrlCls} resize-y min-h-[80px]`} style={{ ...formCtrlBorder, ...sfProText }} rows={2} value={reason}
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

/* ── Detail row helper ───────────────────────────────────── */
function DR({ label, value }) {
  return (
    <div className="flex gap-2 py-1.5 border-b border-border-light last:border-b-0 text-sm">
      <span className="text-txt-muted min-w-[110px] shrink-0">{label}</span>
      <span className="text-txt font-medium">{value || '—'}</span>
    </div>
  )
}

/* ── Main Lead Detail ────────────────────────────────────── */
export default function LeadDetail() {
  const { leadId } = useParams()
  const navigate   = useNavigate()
  const toast      = useToast()
  const [lead, setLead]           = useState(null)
  const [hunters, setHunters]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [activeTab, setActiveTab] = useState('timeline')
  const [modal, setModal]         = useState(null)
  const [stageHistory, setStageHistory] = useState([])

  const load = async () => {
    try {
      const [l, h] = await Promise.all([getLead(leadId), getHunters()])
      setLead(l); setHunters(h)
    } catch { toast('Failed to load lead', 'error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [leadId])
  useEffect(() => {
    if (activeTab === 'stage-history') {
      getLeadStageHistory(leadId).then(setStageHistory).catch(() => {})
    }
  }, [leadId, activeTab])

  if (loading) return <Spinner />
  if (!lead)   return <div className="text-center py-12 text-txt-muted text-sm">Lead not found.</div>

  document.title = `${lead.store_name} — StackLogix`

  const followUpDate     = lead.follow_up_by ? new Date(lead.follow_up_by) : null
  const followUpOverdue  = followUpDate && followUpDate < new Date()
  const daysInStage      = lead.last_activity_at ? daysAgo(lead.last_activity_at) : null
  const canAct           = !['CONVERTED','LOST'].includes(lead.stage)
  const isUnassigned     = lead.stage === 'NEW'
  const isAssigned       = ['QUALIFIED','NEGOTIATION'].includes(lead.stage)

  const handleModalSuccess = (msg, type='success') => { toast(msg, type); setModal(null); load() }

  const tabs = [
    { key:'timeline',      label:'Activity Timeline', icon:<Activity size={13}/> },
    { key:'stage-history', label:'Stage Journey',     icon:<TrendingUp size={13}/> },
    { key:'notes',         label:'Manager Notes',     icon:<FileText size={13}/> },
    { key:'related',       label:'Related Info',      icon:<Info size={13}/> },
  ]

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-[13px] text-txt-faint mb-4">
        <Link to="/" className="hover:text-txt transition-colors">Dashboard</Link>
        <ChevronRight size={12}/>
        <Link to="/leads" className="hover:text-txt transition-colors">Leads</Link>
        <ChevronRight size={12}/>
        <span className="text-txt font-semibold">{lead.store_name}</span>
      </div>

      <button className="flex items-center gap-1.5 px-3 py-1.5 mb-4 text-sm text-txt-muted hover:text-txt border border-border rounded-sm bg-transparent transition-all"
        onClick={() => navigate(-1)}>
        <ArrowLeft size={14}/> Back
      </button>

      {/* Header card */}
      <div className="bg-surface border border-border rounded-lg shadow-card mb-5 p-6">
        <div className="flex justify-between items-start flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-[24px] font-bold m-0 text-txt">{lead.store_name}</h1>
              {lead.brand && <span className="text-[13px] text-txt-muted bg-surface-alt px-2.5 py-0.5 rounded-full">{lead.brand}</span>}
              <Badge value={lead.priority}/><Badge value={lead.stage}/>
            </div>
            <div className="flex gap-5 mt-2.5 flex-wrap">
              <span className="text-[13px] text-txt-muted flex items-center gap-1"><MapPin size={13}/> {lead.city}{lead.area?` (${lead.area})`:''}</span>
              {lead.contact_person && <span className="text-[13px] text-txt-muted">👤 {lead.contact_person}</span>}
              {lead.phone          && <span className="text-[13px] text-txt-muted flex items-center gap-1"><Phone size={13}/> {lead.phone}</span>}
              {lead.territory_name && <span className="text-[13px] text-txt-muted">🗺 {lead.territory_name}</span>}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-txt-faint uppercase tracking-[.05em]">Estimated Value</div>
            <div className="text-[22px] font-bold text-gold">{lead.estimated_order_value ? formatINR(lead.estimated_order_value) : '—'}</div>
            {lead.assigned_hunter_name ? (
              <div className="text-[13px] text-txt-muted mt-1">
                Hunter: <Link to={`/hunters/${lead.assigned_hunter_id}`} className="text-info font-semibold hover:underline">{lead.assigned_hunter_name}</Link>
              </div>
            ) : <div className="text-[13px] text-danger mt-1">⚠ Unassigned</div>}
          </div>
        </div>

        {/* SLA chips */}
        <div className="flex gap-3 mt-5 flex-wrap">
          {followUpDate && (
            <SLAChip label="Follow Up By"
              value={followUpOverdue ? `⚠ Overdue (${fmtDate(lead.follow_up_by)})` : fmtDate(lead.follow_up_by)}
              overdue={followUpOverdue} />
          )}
          <SLAChip label="First Response"
            value={lead.first_activity_at ? timeAgo(lead.first_activity_at) : '⚠ No activity yet'}
            overdue={!lead.first_activity_at} />
          {daysInStage !== null && (
            <SLAChip label="Days in Stage" value={`${daysInStage} day${daysInStage!==1?'s':''}`} overdue={daysInStage>7} />
          )}
          {lead.converted_at && <SLAChip label="Converted" value={fmtDate(lead.converted_at)} overdue={false}/>}
          {lead.lost_reason && (
            <div className="px-3.5 py-2 rounded-lg border border-[#fca5a5] bg-[rgba(239,68,68,.08)] flex-1 min-w-[200px]">
              <div className="text-[10px] font-bold text-danger uppercase tracking-[.05em]">Lost Reason</div>
              <div className="text-[13px] text-danger mt-0.5">{lead.lost_reason}</div>
            </div>
          )}
        </div>

        {/* Action bar */}
        {canAct && (
          <div className="flex gap-2.5 mt-5 pt-4 border-t border-border">
            {isUnassigned && (
              <button className={btnPrimaryCls} onClick={() => setModal('assign')}>
                <UserPlus size={14}/> Assign Hunter
              </button>
            )}
            {isAssigned && (
              <>
                <button className={btnGhostCls} onClick={() => setModal('reassign')}><RefreshCw size={14}/> Reassign</button>
                <button className={btnPrimaryCls} onClick={() => setModal('stage')}><TrendingUp size={14}/> Change Stage</button>
                <button className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium text-white bg-danger border-none hover:brightness-90 transition-all ml-auto"
                  onClick={() => setModal('stage')}>
                  <XCircle size={14}/> Mark as Lost
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border mb-5">
        {tabs.map(t => (
          <button key={t.key} className={tabBtnCls(activeTab===t.key)} onClick={() => setActiveTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bg-surface border border-border rounded-lg shadow-card p-6">
        {activeTab === 'timeline' && (
          <div>
            {!lead.activity_log?.length
              ? <div className="text-center py-8 text-txt-muted text-sm">No activity recorded yet</div>
              : lead.activity_log.map(a => <TimelineEntry key={a.activity_id} entry={a}/>)
            }
          </div>
        )}
        {activeTab === 'stage-history' && (
          <div>
            {stageHistory.length === 0 ? (
              <div className="text-center py-8 text-txt-muted text-sm">No stage transitions recorded yet</div>
            ) : (
              <div className="relative">
                {/* vertical spine */}
                <div className="absolute left-[19px] top-0 bottom-0 w-[2px] bg-border" />
                {stageHistory.map((s, i) => {
                  const stageColor = { NEW:'#a3a3a3', QUALIFIED:'#3b82f6', NEGOTIATION:'#f59e0b', CONVERTED:'#10b981', LOST:'#ef4444' }
                  const color = stageColor[s.to_stage] || '#a3a3a3'
                  return (
                    <div key={s.id} className="flex gap-4 pb-6 relative">
                      <div className="w-[38px] h-[38px] rounded-full shrink-0 flex items-center justify-center z-10"
                           style={{ background:`${color}18`, border:`2px solid ${color}` }}>
                        <TrendingUp size={15} style={{ color }} />
                      </div>
                      <div className="flex-1 pt-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          {s.from_stage && (
                            <span className="text-[12px] px-2.5 py-0.5 rounded-full bg-surface-alt text-txt-muted">{s.from_stage}</span>
                          )}
                          {s.from_stage && <span className="text-txt-muted text-xs">→</span>}
                          <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-full" style={{ background:`${color}18`, color }}>{s.to_stage}</span>
                          {i === stageHistory.length - 1 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">CURRENT</span>
                          )}
                        </div>
                        <div className="flex gap-4 mt-1.5 text-[12px] text-txt-muted">
                          {s.changed_by && <span>by <span className="font-semibold text-txt">{s.changed_by}</span></span>}
                          {s.changed_by_role && <span className="capitalize">{s.changed_by_role.toLowerCase()}</span>}
                          {s.transitioned_at && <span>{new Date(s.transitioned_at).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' })}</span>}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
        {activeTab === 'notes' && <NotesTab leadId={leadId} toast={toast}/>}
        {activeTab === 'related' && (
          <div className="grid grid-cols-2 gap-5">
            <div>
              <p className="text-xs font-semibold text-txt-muted uppercase mb-3">Lead Details</p>
              <DR label="Lead ID"   value={lead.lead_id}/>
              <DR label="Source"    value={lead.source}/>
              <DR label="Interest"  value={lead.interest_category}/>
              <DR label="Territory" value={lead.territory_name}/>
              <DR label="Created"   value={fmtDate(lead.created_at)}/>
            </div>
            {lead.hunter_detail && (
              <div>
                <p className="text-xs font-semibold text-txt-muted uppercase mb-3">Assigned Hunter</p>
                <DR label="Name"  value={lead.hunter_detail.name}/>
                <DR label="Area"  value={lead.hunter_detail.assigned_area}/>
                <DR label="Phone" value={lead.hunter_detail.phone}/>
                <div className="mt-4">
                  <Link to={`/hunters/${lead.hunter_detail.hunter_id}`} className={btnGhostCls}>
                    View Hunter Profile →
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {modal==='assign'   && <AssignModal lead={lead} onClose={() => setModal(null)} onSuccess={handleModalSuccess}/>}
      {modal==='reassign' && <ReassignModal lead={lead} hunters={hunters} onClose={() => setModal(null)} onSuccess={handleModalSuccess}/>}
      {modal==='stage'    && <StageModal  lead={lead}                                    onClose={() => setModal(null)} onSuccess={handleModalSuccess}/>}
    </div>
  )
}

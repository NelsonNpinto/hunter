import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, UserPlus, RefreshCw, TrendingUp, XCircle,
  Clock, CheckCircle, AlertTriangle, MapPin, Phone,
  FileText, Activity, Info, ChevronRight
} from 'lucide-react'
import {
  getLead, getHunters, assignLead, reassignLead,
  changeLeadStage, addNote, getNotes
} from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, timeAgo, fmtDate, daysAgo } from '../utils'

/* ── Action icons per activity type ─────────────────────────── */
const ACTION_ICON = {
  CREATED:       <FileText size={14} />,
  ASSIGNED:      <UserPlus size={14} />,
  REASSIGNED:    <RefreshCw size={14} />,
  STAGE_CHANGED: <TrendingUp size={14} />,
  CONVERTED:     <CheckCircle size={14} />,
  LOST:          <XCircle size={14} />,
  NOTE_ADDED:    <FileText size={14} />,
  ESCALATED:     <AlertTriangle size={14} />,
  APPROVED:      <CheckCircle size={14} />,
  REJECTED:      <XCircle size={14} />,
}
const ACTION_COLOR = {
  CREATED: '#6b7280',       ASSIGNED: '#3b82f6',
  REASSIGNED: '#f59e0b',    STAGE_CHANGED: '#8b5cf6',
  CONVERTED: '#10b981',     LOST: '#ef4444',
  NOTE_ADDED: '#D4AF37',    ESCALATED: '#ef4444',
  APPROVED: '#10b981',      REJECTED: '#ef4444',
}

/* ── SLA chip ────────────────────────────────────────────────── */
function SLAChip({ label, value, overdue }) {
  return (
    <div style={{
      padding: '8px 14px', borderRadius: 8,
      background: overdue ? 'rgba(239,68,68,.08)' : 'rgba(16,185,129,.08)',
      border: `1px solid ${overdue ? '#fca5a5' : '#a7f3d0'}`,
    }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: overdue ? '#ef4444' : '#10b981', marginTop: 2 }}>{value}</div>
    </div>
  )
}

/* ── Timeline entry ──────────────────────────────────────────── */
function TimelineEntry({ entry }) {
  const icon = ACTION_ICON[entry.action] || <Activity size={14} />
  const color = ACTION_COLOR[entry.action] || '#6b7280'
  return (
    <div style={{ display: 'flex', gap: 12, paddingBottom: 20, position: 'relative' }}>
      {/* line */}
      <div style={{ position: 'absolute', left: 15, top: 28, bottom: 0, width: 1, background: 'var(--color-border)' }} />
      <div style={{
        width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
        background: `${color}18`, border: `1.5px solid ${color}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color,
      }}>{icon}</div>
      <div style={{ flex: 1, paddingTop: 4 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{entry.action.replace(/_/g, ' ')}</span>
          <span style={{ fontSize: 11, color: '#9ca3af' }}>{timeAgo(entry.timestamp)}</span>
        </div>
        {(entry.old_value || entry.new_value) && (
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
            {entry.old_value && <span style={{ textDecoration: 'line-through', marginRight: 6 }}>{entry.old_value}</span>}
            {entry.new_value && <span style={{ color: '#1f2937', fontWeight: 600 }}>→ {entry.new_value}</span>}
          </div>
        )}
        {entry.note && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4, fontStyle: 'italic' }}>"{entry.note}"</div>}
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>by {entry.actor_name}</div>
      </div>
    </div>
  )
}

/* ── Notes Tab ───────────────────────────────────────────────── */
const NOTE_TYPE_COLOR = {
  GENERAL: '#6b7280', COACHING: '#3b82f6', ESCALATION: '#ef4444', REVIEW: '#D4AF37'
}
function NotesTab({ leadId, toast }) {
  const [notes, setNotes] = useState([])
  const [text, setText] = useState('')
  const [noteType, setNoteType] = useState('GENERAL')
  const [saving, setSaving] = useState(false)

  const load = () => getNotes({ entity_type: 'LEAD', entity_id: leadId }).then(setNotes)
  useEffect(() => { load() }, [leadId])

  const save = async () => {
    if (!text.trim()) return
    setSaving(true)
    try {
      await addNote({ entity_type: 'LEAD', entity_id: leadId, note_text: text, note_type: noteType })
      setText(''); load()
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
        <textarea className="form-control" placeholder="Add a note…" rows={3} value={text} onChange={e => setText(e.target.value)} />
        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={!text.trim() || saving}>
            {saving ? 'Saving…' : 'Add Note'}
          </button>
        </div>
      </div>
      {notes.length === 0 ? (
        <div className="empty-state"><p>No notes yet</p></div>
      ) : (
        notes.map(n => (
          <div key={n.note_id} style={{
            padding: 14, marginBottom: 10, borderRadius: 8,
            background: '#fff', border: '1px solid var(--color-border)',
            borderLeft: `4px solid ${NOTE_TYPE_COLOR[n.note_type] || '#6b7280'}`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{
                fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                color: NOTE_TYPE_COLOR[n.note_type] || '#6b7280', letterSpacing: '.05em'
              }}>{n.note_type}</span>
              <span style={{ fontSize: 11, color: '#9ca3af' }}>{timeAgo(n.created_at)} · {n.created_by}</span>
            </div>
            <p style={{ fontSize: 13, color: '#1f2937', margin: 0, lineHeight: 1.6 }}>{n.note_text}</p>
          </div>
        ))
      )}
    </div>
  )
}

/* ── Stage Change Modal ──────────────────────────────────────── */
const STAGE_TRANSITIONS = {
  NEW: ['QUALIFIED', 'NEGOTIATION', 'LOST'],
  QUALIFIED: ['NEGOTIATION', 'LOST'],
  NEGOTIATION: ['CONVERTED', 'LOST'],
  CONVERTED: [], LOST: [],
}
function StageModal({ lead, onClose, onSuccess }) {
  const options = STAGE_TRANSITIONS[lead.stage] || []
  const [newStage, setNewStage] = useState(options[0] || '')
  const [note, setNote] = useState('')
  const [lostReason, setLostReason] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!newStage) return
    if (newStage === 'LOST' && !lostReason.trim()) return
    setLoading(true)
    try {
      await changeLeadStage(lead.lead_id, { new_stage: newStage, note, lost_reason: lostReason || undefined })
      onSuccess(`Stage changed to ${newStage}`)
    } catch (e) {
      onSuccess(e.response?.data?.detail || 'Failed', 'error')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Change Lead Stage</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Move to Stage</label>
            <select className="form-control" value={newStage} onChange={e => setNewStage(e.target.value)}>
              {options.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          {newStage === 'LOST' && (
            <div className="form-group">
              <label className="form-label">Lost Reason *</label>
              <textarea className="form-control" rows={2} placeholder="Reason for losing this lead…"
                value={lostReason} onChange={e => setLostReason(e.target.value)} />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Note (optional)</label>
            <textarea className="form-control" rows={2} placeholder="Add context…"
              value={note} onChange={e => setNote(e.target.value)} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}
            disabled={!newStage || loading || (newStage === 'LOST' && !lostReason.trim())}>
            {loading ? 'Saving…' : 'Change Stage'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Assign / Reassign Modals ────────────────────────────────── */
function AssignModal({ lead, hunters, reassign, onClose, onSuccess }) {
  const [hunterId, setHunterId] = useState('')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const filtered = hunters.filter(h => h.status === 'ACTIVE' && (!reassign || h.hunter_id !== lead.assigned_hunter_id))

  const submit = async () => {
    if (!hunterId) return
    if (reassign && !reason.trim()) return
    setLoading(true)
    try {
      if (reassign) await reassignLead(lead.lead_id, { new_hunter_id: hunterId, reason })
      else await assignLead(lead.lead_id, { hunter_id: hunterId })
      onSuccess(reassign ? 'Lead reassigned' : 'Lead assigned')
    } catch (e) {
      onSuccess(e.response?.data?.detail || 'Failed', 'error')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{reassign ? 'Reassign' : 'Assign'} Lead</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">{reassign ? 'New Hunter' : 'Assign To'} *</label>
            <select className="form-control" value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Select hunter…</option>
              {filtered.map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>
                  {h.name} — {h.assigned_area} ({h.current_load}/{h.capacity})
                </option>
              ))}
            </select>
          </div>
          {reassign && (
            <div className="form-group">
              <label className="form-label">Reason *</label>
              <textarea className="form-control" rows={2} value={reason} onChange={e => setReason(e.target.value)} />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}
            disabled={!hunterId || loading || (reassign && !reason.trim())}>
            {loading ? 'Saving…' : reassign ? 'Reassign' : 'Assign'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Main Lead Detail Page ───────────────────────────────────── */
export default function LeadDetail({ toast }) {
  const { leadId } = useParams()
  const navigate = useNavigate()
  const [lead, setLead] = useState(null)
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('timeline')
  const [modal, setModal] = useState(null) // 'assign' | 'reassign' | 'stage'

  const load = async () => {
    try {
      const [l, h] = await Promise.all([getLead(leadId), getHunters()])
      setLead(l); setHunters(h)
    } catch { toast('Failed to load lead', 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [leadId])

  document.title = lead ? `${lead.store_name} — StackLogix` : 'Lead — StackLogix'

  if (loading) return <Spinner />
  if (!lead) return <div className="page-content"><p>Lead not found.</p></div>

  const followUpDate = lead.follow_up_by ? new Date(lead.follow_up_by) : null
  const followUpOverdue = followUpDate && followUpDate < new Date()
  const daysInStage = lead.last_activity_at ? daysAgo(lead.last_activity_at) : null
  const canAct = !['CONVERTED', 'LOST'].includes(lead.stage)
  const isUnassigned = lead.stage === 'NEW'
  const isAssigned = ['QUALIFIED', 'NEGOTIATION'].includes(lead.stage)

  const handleModalSuccess = (msg, type = 'success') => {
    toast(msg, type)
    setModal(null)
    load()
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#9ca3af', marginBottom: 16 }}>
        <Link to="/" style={{ color: '#9ca3af', textDecoration: 'none' }}>Dashboard</Link>
        <ChevronRight size={12} />
        <Link to="/leads" style={{ color: '#9ca3af', textDecoration: 'none' }}>Leads</Link>
        <ChevronRight size={12} />
        <span style={{ color: '#1f2937', fontWeight: 600 }}>{lead.store_name}</span>
      </div>

      {/* Back button */}
      <button className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate(-1)}>
        <ArrowLeft size={14} /> Back
      </button>

      {/* Header card */}
      <div className="card" style={{ marginBottom: 20, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: '#1f2937' }}>{lead.store_name}</h1>
              {lead.brand && <span style={{ fontSize: 13, color: '#6b7280', background: '#f3f4f6', padding: '2px 10px', borderRadius: 20 }}>{lead.brand}</span>}
              <Badge value={lead.priority} />
              <Badge value={lead.stage} />
            </div>
            <div style={{ display: 'flex', gap: 20, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={13} /> {lead.city}{lead.area ? ` (${lead.area})` : ''}
              </span>
              {lead.contact_person && (
                <span style={{ fontSize: 13, color: '#6b7280' }}>👤 {lead.contact_person}</span>
              )}
              {lead.phone && (
                <span style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Phone size={13} /> {lead.phone}
                </span>
              )}
              {lead.territory_name && (
                <span style={{ fontSize: 13, color: '#6b7280' }}>🗺 {lead.territory_name}</span>
              )}
            </div>
          </div>

          {/* Right: estimated value */}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>Estimated Value</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#D4AF37' }}>
              {lead.estimated_order_value ? formatINR(lead.estimated_order_value) : '—'}
            </div>
            {lead.assigned_hunter_name ? (
              <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
                Hunter: <Link to={`/hunters/${lead.assigned_hunter_id}`}
                  style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>
                  {lead.assigned_hunter_name}
                </Link>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: '#ef4444', marginTop: 4 }}>⚠ Unassigned</div>
            )}
          </div>
        </div>

        {/* SLA Indicators */}
        <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
          {followUpDate && (
            <SLAChip
              label="Follow Up By"
              value={followUpOverdue ? `⚠ Overdue (${fmtDate(lead.follow_up_by)})` : fmtDate(lead.follow_up_by)}
              overdue={followUpOverdue}
            />
          )}
          <SLAChip
            label="First Response"
            value={lead.first_activity_at ? timeAgo(lead.first_activity_at) : '⚠ No activity yet'}
            overdue={!lead.first_activity_at}
          />
          {daysInStage !== null && (
            <SLAChip
              label="Days in Stage"
              value={`${daysInStage} day${daysInStage !== 1 ? 's' : ''}`}
              overdue={daysInStage > 7}
            />
          )}
          {lead.converted_at && (
            <SLAChip label="Converted" value={fmtDate(lead.converted_at)} overdue={false} />
          )}
          {lead.lost_reason && (
            <div style={{ padding: '8px 14px', borderRadius: 8, background: 'rgba(239,68,68,.08)', border: '1px solid #fca5a5', flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: '#ef4444', textTransform: 'uppercase', letterSpacing: '.05em' }}>Lost Reason</div>
              <div style={{ fontSize: 13, color: '#ef4444', marginTop: 2 }}>{lead.lost_reason}</div>
            </div>
          )}
        </div>

        {/* Action bar */}
        {canAct && (
          <div style={{ display: 'flex', gap: 10, marginTop: 20, borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
            {isUnassigned && (
              <button className="btn btn-primary" onClick={() => setModal('assign')}>
                <UserPlus size={14} /> Assign Hunter
              </button>
            )}
            {isAssigned && (
              <>
                <button className="btn btn-ghost" onClick={() => setModal('reassign')}>
                  <RefreshCw size={14} /> Reassign
                </button>
                <button className="btn btn-primary" onClick={() => setModal('stage')}>
                  <TrendingUp size={14} /> Change Stage
                </button>
                <button className="btn btn-danger" style={{ marginLeft: 'auto' }} onClick={() => setModal('stage')}>
                  <XCircle size={14} /> Mark as Lost
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: 20 }}>
        {[
          { key: 'timeline', label: 'Activity Timeline', icon: <Activity size={13} /> },
          { key: 'notes',    label: 'Manager Notes',     icon: <FileText size={13} /> },
          { key: 'related',  label: 'Related Info',      icon: <Info size={13} /> },
        ].map(t => (
          <button key={t.key} className={`tab-btn${activeTab === t.key ? ' active' : ''}`}
            onClick={() => setActiveTab(t.key)}
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="card" style={{ padding: 24 }}>
        {activeTab === 'timeline' && (
          <div>
            {!lead.activity_log?.length ? (
              <div className="empty-state"><p>No activity recorded yet</p></div>
            ) : (
              lead.activity_log.map(a => <TimelineEntry key={a.activity_id} entry={a} />)
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <NotesTab leadId={leadId} toast={toast} />
        )}

        {activeTab === 'related' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Lead Info */}
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', marginBottom: 12 }}>Lead Details</p>
              {[
                { label: 'Lead ID', value: lead.lead_id },
                { label: 'Source', value: lead.source },
                { label: 'Interest', value: lead.interest_category },
                { label: 'Territory', value: lead.territory_name },
                { label: 'Created', value: fmtDate(lead.created_at) },
              ].map(row => (
                <div key={row.label} className="detail-row">
                  <span className="detail-label" style={{minWidth: 90}}>{row.label}</span>
                  <span className="detail-val">{row.value || '—'}</span>
                </div>
              ))}
            </div>

            {/* Hunter Info */}
            {lead.hunter_detail && (
              <div>
                <p style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', marginBottom: 12 }}>Assigned Hunter</p>
                {[
                  { label: 'Name', value: lead.hunter_detail.name },
                  { label: 'Area', value: lead.hunter_detail.assigned_area },
                  { label: 'Phone', value: lead.hunter_detail.phone },
                ].map(row => (
                  <div key={row.label} className="detail-row">
                    <span className="detail-label" style={{minWidth: 90}}>{row.label}</span>
                    <span className="detail-val">{row.value || '—'}</span>
                  </div>
                ))}
                <div style={{ marginTop: 12 }}>
                  <Link to={`/hunters/${lead.hunter_detail.hunter_id}`}
                    className="btn btn-ghost btn-sm">
                    View Hunter Profile →
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {modal === 'assign' && (
        <AssignModal lead={lead} hunters={hunters} reassign={false}
          onClose={() => setModal(null)} onSuccess={handleModalSuccess} />
      )}
      {modal === 'reassign' && (
        <AssignModal lead={lead} hunters={hunters} reassign={true}
          onClose={() => setModal(null)} onSuccess={handleModalSuccess} />
      )}
      {modal === 'stage' && (
        <StageModal lead={lead}
          onClose={() => setModal(null)} onSuccess={handleModalSuccess} />
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, AlertTriangle, Map as MapIcon, X, Pencil } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { getTerritories, getTerritory, getHunters, createAssignment, removeAssignment, updateTerritory } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import TerritoryMap from '../components/TerritoryMap'

const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

const REGION_COLOR = { WEST:'#6366f1', NORTH:'#0ea5e9', SOUTH:'#10b981', EAST:'#f59e0b' }
const APPLE_BLUE = '#ef9121'
const APPLE_BLUE_HOVER = '#db8310'
const PARCHMENT = '#f5f5f7'
const INK = '#1d1d1f'
const INK_MUTED = '#7a7a7a'
const HAIRLINE = '#e0e0e0'

function groupAssignmentsByHunter(assignments = []) {
  const groups = new Map()
  for (const a of assignments) {
    const key = a.hunter_id || a.hunter_name || a.assignment_id
    if (!groups.has(key)) groups.set(key, { hunter_id: a.hunter_id, hunter_name: a.hunter_name, assignments: [] })
    groups.get(key).assignments.push(a)
  }
  return Array.from(groups.values())
    .map(g => ({ ...g, assignments: [...g.assignments].sort((a,b) => new Date(b.effective_from||0) - new Date(a.effective_from||0)) }))
    .sort((a,b) => (a.hunter_name||'').localeCompare(b.hunter_name||''))
}
const fmtDate = v => v?.split('T')[0] || '-'

/* ── Shared class strings ────────────────────────────────────────────── */
const modalOverlayCls = "fixed inset-0 flex items-center justify-center z-[100] p-5"
const modalBackdrop = { background: 'rgba(0, 0, 0, 0.48)', backdropFilter: 'blur(8px)' }
const modalCls = "bg-white rounded-[18px] w-full max-w-[480px] max-h-[90vh] overflow-y-auto"
const modalBorder = { border: `1px solid ${HAIRLINE}` }
const modalHeaderCls = "flex items-center justify-between px-6 py-5"
const modalHeaderBorder = { borderBottom: `1px solid ${HAIRLINE}` }
const modalBodyCls = "px-6 py-6 flex flex-col gap-5"
const modalFooterCls = "px-6 py-4 flex gap-3 justify-end"
const modalFooterBorder = { borderTop: `1px solid ${HAIRLINE}` }
const formGroupCls = "flex flex-col gap-2"
const formLabelCls = "text-[14px] font-normal tracking-[-0.224px]"
const formControlCls = "bg-white px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px] transition-all"
const formControlBorder = { border: `1px solid ${HAIRLINE}`, color: INK }
const formControlFocus = { outline: `2px solid ${APPLE_BLUE}`, outlineOffset: '2px' }
const btnGhostCls = "inline-flex items-center justify-center gap-2 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent transition-all disabled:opacity-50 tracking-[-0.374px] active:scale-95"
const btnGhostStyle = { border: `1px solid ${APPLE_BLUE}`, color: APPLE_BLUE }
const btnPrimaryCls = "inline-flex items-center justify-center gap-2 px-[22px] py-[11px] rounded-full text-[17px] font-normal text-white border-none transition-all disabled:opacity-50 tracking-[-0.374px] active:scale-95"
const btnPrimaryStyle = { background: APPLE_BLUE }
const btnDangerCls = "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[14px] font-normal bg-[#ef4444] text-white border-none transition-all tracking-[-0.224px] active:scale-95"

/* ── TerCard ───────────────────────────────────────────── */
function TerCard({ ter, onClick, selected }) {
  const rc = REGION_COLOR[ter.region] || '#a3a3a3'
  return (
    <div onClick={() => onClick(ter)}
      className="bg-white rounded-[18px] overflow-hidden cursor-pointer transition-all duration-200"
      style={{
        border: `1px solid ${selected ? APPLE_BLUE : HAIRLINE}`,
        transform: selected ? 'scale(0.98)' : 'scale(1)',
        boxShadow: selected ? `0 0 0 4px ${APPLE_BLUE}15` : 'none',
      }}>
      <div className="h-[3px]" style={{ background: rc }} />
      <div className="px-6 py-5">
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="text-[21px] font-semibold tracking-[0.231px]" style={{ ...sfProDisplay, color: INK }}>{ter.territory_name}</div>
            <div className="text-[14px] tracking-[-0.224px] mt-1 flex items-center gap-1.5" style={{ color: INK_MUTED }}>
              <MapPin size={13} strokeWidth={1.5} /> {ter.city}
            </div>
          </div>
          <Badge value={ter.region} />
        </div>
        <div className="text-[14px] tracking-[-0.224px] mb-4" style={{ color: INK_MUTED }}>
          Primary Hunter:{' '}
          {ter.primary_hunter_name
            ? <span style={{ color: INK, fontWeight: 600 }}>{ter.primary_hunter_name}</span>
            : <span style={{ color: '#ef4444' }}>None assigned</span>}
        </div>
        <div className="flex gap-6 pt-3" style={{ borderTop: `1px solid ${HAIRLINE}` }}>
          <div>
            <div className="text-[28px] font-semibold" style={{ ...sfProDisplay, color: rc, lineHeight: 1.14 }}>{ter.lead_count}</div>
            <div className="text-[12px] tracking-[-0.12px]" style={{ color: INK_MUTED }}>Leads</div>
          </div>
          <div>
            <div className="text-[28px] font-semibold" style={{ ...sfProDisplay, color: '#10b981', lineHeight: 1.14 }}>{ter.store_count || '-'}</div>
            <div className="text-[12px] tracking-[-0.12px]" style={{ color: INK_MUTED }}>Stores</div>
          </div>
          <div className="ml-auto flex items-center">
            <span className="text-[12px] font-semibold tracking-[-0.12px]" style={{ color: ter.status === 'ACTIVE' ? '#10b981' : '#ef4444' }}>
              {ter.status === 'ACTIVE' ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Edit Territory Modal ─────────────────────────────── */
function EditTerritoryModal({ territory, hunters, onClose, onSuccess }) {
  const [form, setForm] = useState({
    name: territory.territory_name || territory.name || '',
    primary_hunter: territory.primary_hunter || '',
    secondary_hunter: territory.secondary_hunter || '',
    status: territory.status || 'ACTIVE',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    setLoading(true); setError('')
    try {
      await updateTerritory(territory.territory_id, {
        name: form.name.trim() || undefined,
        primary_hunter: form.primary_hunter || null,
        secondary_hunter: form.secondary_hunter || null,
        status: form.status,
      })
      onSuccess('Territory updated')
    } catch (e) { setError(e.response?.data?.detail || 'Failed to update territory') }
    finally { setLoading(false) }
  }

  const activeHunters = hunters.filter(h => h.status === 'ACTIVE')

  return (
    <div className={modalOverlayCls} style={modalBackdrop} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={modalCls} style={modalBorder}>
        <div className={modalHeaderCls} style={modalHeaderBorder}>
          <span className="text-[21px] font-semibold tracking-[0.231px]" style={sfProDisplay}>Edit Territory</span>
          <button className="bg-none border-none transition-colors" style={{ color: INK_MUTED }} onClick={onClose}><X size={20} strokeWidth={1.5} /></button>
        </div>
        <div className={modalBodyCls}>
          {error && <div className="px-4 py-3 rounded-[11px] text-[14px]" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626' }}>{error}</div>}

          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Territory Name</label>
            <input className={formControlCls} style={formControlBorder} value={form.name}
              onChange={e => set('name', e.target.value)} placeholder="e.g. Chennai Territory" />
          </div>

          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Primary Hunter</label>
            <select className={formControlCls} style={formControlBorder} value={form.primary_hunter} onChange={e => set('primary_hunter', e.target.value)}>
              <option value="">None</option>
              {activeHunters.map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} — {h.primary_city}</option>
              ))}
            </select>
          </div>

          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Secondary Hunter</label>
            <select className={formControlCls} style={formControlBorder} value={form.secondary_hunter} onChange={e => set('secondary_hunter', e.target.value)}>
              <option value="">None</option>
              {activeHunters.filter(h => h.hunter_id !== form.primary_hunter).map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} — {h.primary_city}</option>
              ))}
            </select>
          </div>

          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Status</label>
            <select className={formControlCls} style={formControlBorder} value={form.status} onChange={e => set('status', e.target.value)}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="px-4 py-3 rounded-[11px] text-[13px] tracking-[-0.224px]" style={{ background: '#f5f5f7', border: `1px solid ${HAIRLINE}`, color: INK_MUTED }}>
            <strong style={{ color: INK }}>City:</strong> {territory.city} &nbsp;·&nbsp; <strong style={{ color: INK }}>Region:</strong> {territory.region}
          </div>
        </div>
        <div className={modalFooterCls} style={modalFooterBorder}>
          <button className={btnGhostCls} style={btnGhostStyle} onClick={onClose}>Cancel</button>
          <button className={btnPrimaryCls} style={btnPrimaryStyle} onClick={submit} disabled={loading}>
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Add Assignment Modal ──────────────────────────────── */
function AddAssignmentModal({ territory, hunters, onClose, onSuccess }) {
  const [hunterId, setHunterId] = useState('')
  const [mode, setMode]         = useState('EXCLUSIVE')
  const [reason, setReason]     = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const submit = async () => {
    if (!hunterId) { setError('Please select a hunter'); return }
    setLoading(true); setError('')
    try {
      await createAssignment({ hunter_id: hunterId, entity_type: 'TERRITORY', entity_id: territory.territory_id,
        assignment_mode: mode, effective_from: new Date().toISOString().split('T')[0], reason })
      onSuccess('Assignment created')
    } catch (e) { setError(e.response?.data?.detail || 'Failed to create assignment') }
    finally { setLoading(false) }
  }

  return (
    <div className={modalOverlayCls} style={modalBackdrop} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={modalCls} style={modalBorder}>
        <div className={modalHeaderCls} style={modalHeaderBorder}>
          <span className="text-[21px] font-semibold tracking-[0.231px]" style={sfProDisplay}>Add Hunter to {territory.territory_name}</span>
          <button className="bg-none border-none transition-colors active:scale-95" style={{ color: INK_MUTED }} onClick={onClose}><X size={20} strokeWidth={1.5} /></button>
        </div>
        <div className={modalBodyCls}>
          {error && <div className="px-4 py-3 rounded-[11px] text-[14px] tracking-[-0.224px]" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626' }}>{error}</div>}
          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Select Hunter *</label>
            <select className={formControlCls} style={formControlBorder} value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Choose hunter...</option>
              {hunters.filter(h => h.status === 'ACTIVE').map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} ({h.assigned_area}) - {h.current_load}/{h.capacity}</option>
              ))}
            </select>
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Assignment Mode</label>
            <select className={formControlCls} style={formControlBorder} value={mode} onChange={e => setMode(e.target.value)}>
              <option value="EXCLUSIVE">Exclusive - only this hunter</option>
              <option value="SHARED">Shared - multiple hunters allowed</option>
              <option value="BACKUP">Backup - fallback coverage</option>
            </select>
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls} style={{ color: INK_MUTED }}>Reason (optional)</label>
            <textarea className={`${formControlCls} resize-y min-h-[80px]`} rows={3}
              style={formControlBorder}
              placeholder="Why is this hunter being assigned?"
              value={reason} onChange={e => setReason(e.target.value)} />
          </div>
        </div>
        <div className={modalFooterCls} style={modalFooterBorder}>
          <button className={btnGhostCls} style={btnGhostStyle} onClick={onClose}>Cancel</button>
          <button className={btnPrimaryCls} style={btnPrimaryStyle} onClick={submit} disabled={loading || !hunterId}
            onMouseEnter={e => !loading && !hunterId ? null : e.target.style.background = APPLE_BLUE_HOVER}
            onMouseLeave={e => e.target.style.background = APPLE_BLUE}>
            {loading ? 'Assigning...' : 'Add Assignment'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Territory Detail Panel ────────────────────────────── */
function TerritoryPanel({ terId, hunters, toast, onRefresh }) {
  const [detail, setDetail]       = useState(null)
  const [loading, setLoading]     = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showEdit, setShowEdit]   = useState(false)

  const load = async () => {
    setLoading(true)
    try { setDetail(await getTerritory(terId)) }
    catch { toast('Failed to load territory', 'error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [terId])

  if (loading) return <div className="p-8"><Spinner /></div>
  if (!detail)  return null

  const rc = REGION_COLOR[detail.region] || '#a3a3a3'
  const activeAssignments  = detail.assigned_hunters?.filter(a => a.is_active) || []
  const historyAssignments = detail.assigned_hunters?.filter(a => !a.is_active) || []
  const activeHunterGroups  = groupAssignmentsByHunter(activeAssignments)
  const historyHunterGroups = groupAssignmentsByHunter(historyAssignments)

  const handleRemove = async (assignmentId) => {
    try { await removeAssignment(assignmentId, 'Removed via territory management'); toast('Assignment removed'); load(); onRefresh() }
    catch (e) { toast(e.response?.data?.detail || 'Failed', 'error') }
  }

  return (
    <div className="overflow-y-auto h-full px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-3 h-3 rounded-full" style={{ background: rc }} />
          <h2 className="text-[28px] font-semibold m-0 tracking-[0.196px]" style={{ ...sfProDisplay, color: INK, lineHeight: 1.14 }}>{detail.territory_name}</h2>
          <Badge value={detail.region} />
        </div>
        <div className="flex items-center justify-between mt-1">
          <div className="text-[14px] tracking-[-0.224px] flex items-center gap-1.5" style={{ color: INK_MUTED }}><MapPin size={13} strokeWidth={1.5} /> {detail.city}</div>
          <button className={btnGhostCls} style={{ ...btnGhostStyle, fontSize: '13px', padding: '6px 14px' }} onClick={() => setShowEdit(true)}>
            <Pencil size={13} strokeWidth={1.5} /> Edit
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5">
          {[{ label:'Total Leads', value: detail.lead_count, color: rc },
            { label:'Active Hunters', value: activeHunterGroups.length, color:'#10b981' }].map(s => (
            <div key={s.label} className="bg-white rounded-[18px] px-5 py-4 text-center" style={{ border: `1px solid ${HAIRLINE}` }}>
              <div className="text-[34px] font-semibold" style={{ ...sfProDisplay, color: s.color, lineHeight: 1.1 }}>{s.value}</div>
              <div className="text-[12px] tracking-[-0.12px] mt-1" style={{ color: INK_MUTED }}>{s.label}</div>
            </div>
          ))}
        </div>

        {detail.has_conflict && (
          <div className="mt-4 px-4 py-3 rounded-[11px] flex gap-2.5 items-center" style={{ background: '#fef3c7', border: '1px solid #fbbf24' }}>
            <AlertTriangle size={16} color="#d97706" strokeWidth={1.5} />
            <span className="text-[14px] font-medium tracking-[-0.224px]" style={{ color: '#92400e' }}>Conflict: Multiple EXCLUSIVE assignments detected</span>
          </div>
        )}
      </div>

      {/* Active hunters */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[14px] font-semibold tracking-[-0.224px]" style={{ color: INK }}>
            Active Hunters ({activeHunterGroups.length})
          </span>
          <button className={btnPrimaryCls} style={{ ...btnPrimaryStyle, fontSize: '14px', padding: '8px 16px' }}
            onMouseEnter={e => e.target.style.background = APPLE_BLUE_HOVER}
            onMouseLeave={e => e.target.style.background = APPLE_BLUE}
            onClick={() => setShowModal(true)}>+ Add Hunter</button>
        </div>
        {activeHunterGroups.length === 0 ? (
          <div className="text-center py-6 text-[14px] tracking-[-0.224px]" style={{ color: INK_MUTED }}>No hunters assigned to this territory</div>
        ) : activeHunterGroups.map(group => (
          <div key={group.hunter_id || group.hunter_name}
               className="mb-3 px-5 py-4 bg-white rounded-[18px]" style={{ border: `1px solid ${HAIRLINE}` }}>
            <div className="flex justify-between items-start gap-3 mb-3">
              <div>
                <div className="text-[17px] font-semibold mb-1 tracking-[-0.374px]" style={{ ...sfProText, color: INK }}>
                  {group.hunter_id
                    ? <Link to={`/hunters/${group.hunter_id}`} style={{ color: APPLE_BLUE, textDecoration: 'none' }}>{group.hunter_name || group.hunter_id}</Link>
                    : group.hunter_name || 'Unknown hunter'}
                </div>
                <div className="flex gap-2.5 items-center flex-wrap">
                  {group.hunter_id && <span className="text-[12px] font-mono tracking-[-0.12px]" style={{ color: INK_MUTED }}>{group.hunter_id}</span>}
                  <span className="text-[12px] tracking-[-0.12px]" style={{ color: INK_MUTED }}>Active since {fmtDate(group.assignments[0]?.effective_from)}</span>
                </div>
              </div>
              <span className="text-[12px] tracking-[-0.12px] whitespace-nowrap" style={{ color: INK_MUTED }}>
                {group.assignments.length} assignment{group.assignments.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid gap-2.5">
              {group.assignments.map(a => (
                <div key={a.assignment_id}
                     className="px-4 py-3 rounded-[11px] flex justify-between gap-3 items-start" style={{ background: PARCHMENT, border: `1px solid ${HAIRLINE}` }}>
                  <div>
                    <div className="flex gap-2.5 items-center flex-wrap mb-1.5">
                      <Badge value={a.assignment_mode} />
                      <span className="text-[12px] font-mono tracking-[-0.12px]" style={{ color: INK_MUTED }}>{a.assignment_id}</span>
                    </div>
                    <div className="text-[12px] tracking-[-0.12px]" style={{ color: INK_MUTED }}>From {fmtDate(a.effective_from)}</div>
                    {a.reason && <div className="text-[12px] tracking-[-0.12px] mt-1.5" style={{ color: INK }}>{a.reason}</div>}
                    {a.effective_to && <div className="text-[12px] tracking-[-0.12px] mt-1" style={{ color: INK_MUTED }}>Ends on {fmtDate(a.effective_to)}</div>}
                  </div>
                  <button className={btnDangerCls} onClick={() => handleRemove(a.assignment_id)}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Leads */}
      {detail.leads?.length > 0 && (
        <div className="mb-6">
          <p className="text-[14px] font-semibold tracking-[-0.224px] mb-3" style={{ color: INK }}>
            Leads in Territory ({detail.leads.length})
          </p>
          {detail.leads.slice(0, 5).map(l => (
            <div key={l.lead_id} className="flex justify-between items-center py-3 text-[14px] tracking-[-0.224px]" style={{ borderBottom: `1px solid ${HAIRLINE}` }}>
              <Link to={`/leads/${l.lead_id}`} style={{ ...sfProText, color: INK, fontWeight: 600, textDecoration: 'none' }}>{l.store_name}</Link>
              <Badge value={l.stage} />
            </div>
          ))}
          {detail.leads.length > 5 && (
            <div className="text-center mt-3">
              <Link to={`/leads?territory_id=${detail.territory_id}`} className="text-[14px] tracking-[-0.224px]" style={{ color: APPLE_BLUE, textDecoration: 'none' }}>
                View all {detail.leads.length} leads
              </Link>
            </div>
          )}
        </div>
      )}

      {/* History */}
      {historyHunterGroups.length > 0 && (
        <div>
          <p className="text-[14px] font-semibold tracking-[-0.224px] mb-3" style={{ color: INK_MUTED }}>History ({historyHunterGroups.length})</p>
          {historyHunterGroups.map(group => (
            <div key={group.hunter_id || group.hunter_name}
                 className="mb-3 px-4 py-3 bg-white rounded-[11px]" style={{ border: `1px solid ${HAIRLINE}` }}>
              <div className="text-[14px] font-semibold tracking-[-0.224px] mb-2" style={{ color: INK_MUTED }}>{group.hunter_name || group.hunter_id}</div>
              {group.assignments.map(a => (
                <div key={a.assignment_id} className="flex justify-between gap-3 py-2 text-[12px] tracking-[-0.12px] last:border-b-0" style={{ color: INK_MUTED, borderBottom: `1px solid ${HAIRLINE}` }}>
                  <span>{a.assignment_mode} - {a.assignment_id}</span>
                  <span>{fmtDate(a.effective_from)} to {fmtDate(a.effective_to)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <AddAssignmentModal territory={detail} hunters={hunters} onClose={() => setShowModal(false)}
          onSuccess={msg => { toast(msg); setShowModal(false); load(); onRefresh() }} />
      )}
      {showEdit && (
        <EditTerritoryModal territory={detail} hunters={hunters} onClose={() => setShowEdit(false)}
          onSuccess={msg => { toast(msg); setShowEdit(false); load(); onRefresh() }} />
      )}
    </div>
  )
}

/* ── Main Territories Page ─────────────────────────────── */
export default function Territories() {
  const toast = useToast()
  const [territories, setTerritories] = useState([])
  const [hunters, setHunters]         = useState([])
  const [loading, setLoading]         = useState(true)
  const [selected, setSelected]       = useState(null)
  const [regionFilter, setRegionFilter] = useState('')
  const [viewMode, setViewMode]       = useState('list')

  const load = async () => {
    try {
      const [t, h] = await Promise.all([getTerritories(), getHunters()])
      setTerritories(t); setHunters(h)
    } catch { toast('Failed to load territories', 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => { document.title = 'Territories - StackLogix'; load() }, [])

  const filtered = territories.filter(t => !regionFilter || t.region === regionFilter)
  const regions  = [...new Set(territories.map(t => t.region))]

  if (viewMode === 'map') {
    return (
      <div style={{ height: 'calc(100vh - 120px)', margin: '-24px' }}>
        <TerritoryMap toast={toast} onBack={() => setViewMode('list')} />
      </div>
    )
  }

  return (
    <div className="flex overflow-hidden" style={{ height: 'calc(100vh - 120px)', margin: '-24px', gap: 0, background: PARCHMENT }}>
      {/* Left panel */}
      <div className="flex flex-col overflow-hidden transition-[width] duration-300"
           style={{ width: selected ? 420 : '100%', flexShrink: 0, background: '#fff', borderRight: `1px solid ${HAIRLINE}` }}>
        {/* Toolbar */}
        <div className="px-8 py-6 shrink-0" style={{ borderBottom: `1px solid ${HAIRLINE}` }}>
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-[34px] font-semibold m-0 tracking-[-0.374px]" style={{ ...sfProText, color: INK, lineHeight: 1.1 }}>Territories</h1>
              <p className="text-[14px] tracking-[-0.224px] mt-1" style={{ color: INK_MUTED }}>Manage geographic zones and hunter assignments</p>
            </div>
            <button className={btnPrimaryCls} style={btnPrimaryStyle}
              onMouseEnter={e => e.target.style.background = APPLE_BLUE_HOVER}
              onMouseLeave={e => e.target.style.background = APPLE_BLUE}
              onClick={() => setViewMode('map')}>
              <MapIcon size={16} strokeWidth={1.5} /> Map View
            </button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {['', ...regions].map(r => (
              <button key={r} onClick={() => setRegionFilter(r)}
                className="px-4 py-2 rounded-full text-[14px] font-semibold cursor-pointer transition-all tracking-[-0.224px] active:scale-95"
                style={{
                  background: regionFilter === r ? (REGION_COLOR[r] || INK) : 'transparent',
                  color: regionFilter === r ? '#fff' : (REGION_COLOR[r] || INK),
                  border: `1.5px solid ${regionFilter === r ? (REGION_COLOR[r] || INK) : HAIRLINE}`,
                }}>
                {r || 'All Regions'}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {loading ? <Spinner /> : (
            <div className={selected ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4'}>
              {filtered.map(ter => (
                <TerCard key={ter.territory_id} ter={ter}
                  selected={selected?.territory_id === ter.territory_id}
                  onClick={t => setSelected(t.territory_id === selected?.territory_id ? null : t)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right panel */}
      {selected && (
        <div className="flex-1 overflow-y-auto" style={{ background: PARCHMENT }}>
          <div className="px-6 py-4 flex justify-between items-center bg-white sticky top-0 z-10" style={{ borderBottom: `1px solid ${HAIRLINE}` }}>
            <span className="text-[17px] font-semibold tracking-[-0.374px]" style={{ ...sfProText, color: INK }}>Territory Detail</span>
            <button className={btnGhostCls} style={btnGhostStyle} onClick={() => setSelected(null)}>
              <X size={16} strokeWidth={1.5} /> Close
            </button>
          </div>
          <TerritoryPanel terId={selected.territory_id} hunters={hunters} toast={toast} onRefresh={load} />
        </div>
      )}
    </div>
  )
}

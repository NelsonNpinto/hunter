import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, AlertTriangle, Map as MapIcon, X } from 'lucide-react'
import { getTerritories, getTerritory, getHunters, createAssignment, removeAssignment } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import TerritoryMap from '../components/TerritoryMap'

const REGION_COLOR = { WEST:'#6366f1', NORTH:'#0ea5e9', SOUTH:'#10b981', EAST:'#f59e0b' }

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

/* ── Shared class strings ──────────────────────────────── */
const modalOverlayCls = "fixed inset-0 bg-black/65 flex items-center justify-center z-[100] p-5"
const modalCls = "bg-surface border border-border rounded-xl shadow-modal w-full max-w-[480px] max-h-[90vh] overflow-y-auto"
const modalHeaderCls = "flex items-center justify-between px-[22px] py-[18px] border-b border-border"
const modalBodyCls = "px-[22px] py-[22px] flex flex-col gap-4"
const modalFooterCls = "px-[22px] py-4 border-t border-border flex gap-2.5 justify-end"
const formGroupCls = "flex flex-col gap-1.5"
const formLabelCls = "text-xs font-semibold text-txt-muted uppercase tracking-[0.04em]"
const formControlCls = "bg-surface-alt border border-border text-txt px-3 py-2 rounded-sm text-sm w-full focus:outline-none focus:border-gold"
const btnGhostCls = "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium border border-border bg-transparent text-txt-muted hover:bg-surface-alt hover:text-txt transition-all disabled:opacity-50"
const btnPrimaryCls = "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium bg-gold text-white border-none hover:bg-gold-dim transition-all disabled:opacity-50"
const btnDangerCls = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-danger text-white border-none hover:brightness-90 transition-all"

/* ── TerCard ───────────────────────────────────────────── */
function TerCard({ ter, onClick, selected }) {
  const rc = REGION_COLOR[ter.region] || '#6b7280'
  return (
    <div onClick={() => onClick(ter)}
      className="bg-surface rounded-xl overflow-hidden cursor-pointer transition-all duration-150"
      style={{
        border: `1.5px solid ${selected ? rc : '#e5e7eb'}`,
        boxShadow: selected ? `0 0 0 3px ${rc}22` : '0 2px 8px rgba(0,0,0,.05)',
      }}>
      <div className="h-1" style={{ background: rc }} />
      <div className="px-4.5 p-4">
        <div className="flex justify-between items-start mb-2.5">
          <div>
            <div className="font-bold text-[15px] text-txt">{ter.territory_name}</div>
            <div className="text-xs text-txt-muted mt-0.5 flex items-center gap-1"><MapPin size={11} /> {ter.city}</div>
          </div>
          <Badge value={ter.region} />
        </div>
        <div className="text-xs text-txt-muted mb-2.5">
          Primary Hunter:{' '}
          {ter.primary_hunter_name
            ? <span className="text-txt font-semibold">{ter.primary_hunter_name}</span>
            : <span className="text-danger">None assigned</span>}
        </div>
        <div className="flex gap-5 border-t border-gray-100 pt-2.5 mt-1">
          <div>
            <div className="text-lg font-extrabold" style={{ color: rc }}>{ter.lead_count}</div>
            <div className="text-[10px] text-txt-faint uppercase tracking-[.05em]">Leads</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-success">{ter.store_count || '-'}</div>
            <div className="text-[10px] text-txt-faint uppercase tracking-[.05em]">Stores</div>
          </div>
          <div className="ml-auto flex items-center">
            <span className="text-[11px] font-semibold" style={{ color: ter.status === 'ACTIVE' ? '#10b981' : '#ef4444' }}>
              {ter.status === 'ACTIVE' ? 'Active' : 'Inactive'}
            </span>
          </div>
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
    <div className={modalOverlayCls} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={modalCls}>
        <div className={modalHeaderCls}>
          <span className="text-[15px] font-semibold">Add Hunter to {territory.territory_name}</span>
          <button className="bg-none border-none text-txt-muted hover:text-txt transition-colors" onClick={onClose}><X size={18} /></button>
        </div>
        <div className={modalBodyCls}>
          {error && <div className="px-3 py-2 bg-danger-bg border border-danger/20 rounded-md text-danger text-[13px]">{error}</div>}
          <div className={formGroupCls}>
            <label className={formLabelCls}>Select Hunter *</label>
            <select className={formControlCls} value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Choose hunter...</option>
              {hunters.filter(h => h.status === 'ACTIVE').map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name} ({h.assigned_area}) - {h.current_load}/{h.capacity}</option>
              ))}
            </select>
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls}>Assignment Mode</label>
            <select className={formControlCls} value={mode} onChange={e => setMode(e.target.value)}>
              <option value="EXCLUSIVE">Exclusive - only this hunter</option>
              <option value="SHARED">Shared - multiple hunters allowed</option>
              <option value="BACKUP">Backup - fallback coverage</option>
            </select>
          </div>
          <div className={formGroupCls}>
            <label className={formLabelCls}>Reason (optional)</label>
            <textarea className={`${formControlCls} resize-y min-h-[64px]`} rows={2}
              placeholder="Why is this hunter being assigned?"
              value={reason} onChange={e => setReason(e.target.value)} />
          </div>
        </div>
        <div className={modalFooterCls}>
          <button className={btnGhostCls} onClick={onClose}>Cancel</button>
          <button className={btnPrimaryCls} onClick={submit} disabled={loading || !hunterId}>
            {loading ? 'Assigning...' : 'Add Assignment'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Territory Detail Panel ────────────────────────────── */
function TerritoryPanel({ terId, hunters, toast, onRefresh }) {
  const [detail, setDetail]     = useState(null)
  const [loading, setLoading]   = useState(true)
  const [showModal, setShowModal] = useState(false)

  const load = async () => {
    setLoading(true)
    try { setDetail(await getTerritory(terId)) }
    catch { toast('Failed to load territory', 'error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [terId])

  if (loading) return <div className="p-8"><Spinner /></div>
  if (!detail)  return null

  const rc = REGION_COLOR[detail.region] || '#6b7280'
  const activeAssignments  = detail.assigned_hunters?.filter(a => a.is_active) || []
  const historyAssignments = detail.assigned_hunters?.filter(a => !a.is_active) || []
  const activeHunterGroups  = groupAssignmentsByHunter(activeAssignments)
  const historyHunterGroups = groupAssignmentsByHunter(historyAssignments)

  const handleRemove = async (assignmentId) => {
    try { await removeAssignment(assignmentId, 'Removed via territory management'); toast('Assignment removed'); load(); onRefresh() }
    catch (e) { toast(e.response?.data?.detail || 'Failed', 'error') }
  }

  return (
    <div className="overflow-y-auto h-full px-5 py-6">
      {/* Header */}
      <div className="mb-5">
        <div className="flex items-center gap-2.5 mb-1.5">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: rc }} />
          <h2 className="text-lg font-bold m-0 text-txt">{detail.territory_name}</h2>
          <Badge value={detail.region} />
        </div>
        <div className="text-[13px] text-txt-muted flex items-center gap-1"><MapPin size={12} /> {detail.city}</div>

        <div className="grid grid-cols-2 gap-2.5 mt-3.5">
          {[{ label:'Total Leads', value: detail.lead_count, color: rc },
            { label:'Active Hunters', value: activeHunterGroups.length, color:'#10b981' }].map(s => (
            <div key={s.label} className="bg-surface-alt rounded-lg px-3.5 py-2.5 border border-border text-center">
              <div className="text-[22px] font-extrabold" style={{ color: s.color }}>{s.value}</div>
              <div className="text-[11px] text-txt-faint uppercase tracking-[.05em]">{s.label}</div>
            </div>
          ))}
        </div>

        {detail.has_conflict && (
          <div className="mt-3 px-3 py-2 bg-warning-bg rounded-lg border border-[#fbbf24] flex gap-2 items-center">
            <AlertTriangle size={14} color="#d97706" />
            <span className="text-xs text-warning font-medium">Conflict: Multiple EXCLUSIVE assignments detected</span>
          </div>
        )}
      </div>

      {/* Active hunters */}
      <div className="mb-5">
        <div className="flex justify-between items-center mb-2.5">
          <span className="text-xs font-bold text-[#374151] uppercase tracking-[.05em]">
            Active Hunters ({activeHunterGroups.length})
          </span>
          <button className={`${btnPrimaryCls} text-xs py-1 px-2.5`} onClick={() => setShowModal(true)}>+ Add Hunter</button>
        </div>
        {activeHunterGroups.length === 0 ? (
          <div className="text-center py-4 text-txt-faint text-[13px]">No hunters assigned to this territory</div>
        ) : activeHunterGroups.map(group => (
          <div key={group.hunter_id || group.hunter_name}
               className="mb-2.5 px-3.5 py-3 bg-surface border border-border rounded-xl shadow-[0_4px_14px_rgba(15,23,42,.04)]">
            <div className="flex justify-between items-start gap-3 mb-2.5">
              <div>
                <div className="font-bold text-sm text-txt mb-1">
                  {group.hunter_id
                    ? <Link to={`/hunters/${group.hunter_id}`} className="text-info hover:underline">{group.hunter_name || group.hunter_id}</Link>
                    : group.hunter_name || 'Unknown hunter'}
                </div>
                <div className="flex gap-2 items-center flex-wrap">
                  {group.hunter_id && <span className="text-[11px] text-txt-muted font-mono">{group.hunter_id}</span>}
                  <span className="text-[11px] text-txt-muted">Active since {fmtDate(group.assignments[0]?.effective_from)}</span>
                </div>
              </div>
              <span className="text-[11px] text-txt-faint whitespace-nowrap">
                {group.assignments.length} assignment{group.assignments.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid gap-2">
              {group.assignments.map(a => (
                <div key={a.assignment_id}
                     className="px-3 py-2.5 rounded-lg bg-surface-alt border border-[#eef2f7] flex justify-between gap-3 items-start">
                  <div>
                    <div className="flex gap-2 items-center flex-wrap mb-1">
                      <Badge value={a.assignment_mode} />
                      <span className="text-[11px] text-txt-faint font-mono">{a.assignment_id}</span>
                    </div>
                    <div className="text-[11px] text-txt-muted">From {fmtDate(a.effective_from)}</div>
                    {a.reason && <div className="text-[11px] text-[#4b5563] mt-1">{a.reason}</div>}
                    {a.effective_to && <div className="text-[11px] text-txt-faint mt-1">Ends on {fmtDate(a.effective_to)}</div>}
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
        <div className="mb-5">
          <p className="text-xs font-bold text-[#374151] uppercase tracking-[.05em] mb-2.5">
            Leads in Territory ({detail.leads.length})
          </p>
          {detail.leads.slice(0, 5).map(l => (
            <div key={l.lead_id} className="flex justify-between items-center py-2 border-b border-gray-100 text-[13px]">
              <Link to={`/leads/${l.lead_id}`} className="font-medium text-txt hover:text-gold transition-colors">{l.store_name}</Link>
              <Badge value={l.stage} />
            </div>
          ))}
          {detail.leads.length > 5 && (
            <div className="text-center mt-2">
              <Link to={`/leads?territory_id=${detail.territory_id}`} className="text-xs text-info hover:underline">
                View all {detail.leads.length} leads
              </Link>
            </div>
          )}
        </div>
      )}

      {/* History */}
      {historyHunterGroups.length > 0 && (
        <div>
          <p className="text-xs font-bold text-txt-faint uppercase tracking-[.05em] mb-2">History ({historyHunterGroups.length})</p>
          {historyHunterGroups.map(group => (
            <div key={group.hunter_id || group.hunter_name}
                 className="mb-2.5 px-3 py-2.5 bg-surface border border-[#eef2f7] rounded-lg">
              <div className="text-xs font-semibold text-txt-muted mb-1">{group.hunter_name || group.hunter_id}</div>
              {group.assignments.map(a => (
                <div key={a.assignment_id} className="flex justify-between gap-3 py-1.5 text-xs text-txt-faint border-b border-gray-50 last:border-b-0">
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
    </div>
  )
}

/* ── Main Territories Page ─────────────────────────────── */
export default function Territories({ toast }) {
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
    <div className="flex overflow-hidden" style={{ height: 'calc(100vh - 120px)', margin: '-24px', gap: 0 }}>
      {/* Left panel */}
      <div className="flex flex-col border-r border-border overflow-hidden transition-[width] duration-200"
           style={{ width: selected ? 400 : '100%', flexShrink: 0 }}>
        {/* Toolbar */}
        <div className="px-6 py-5 border-b border-border shrink-0">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h1 className="text-xl font-bold text-txt m-0">Territories</h1>
              <p className="text-[13px] text-txt-muted mt-0.5">Manage geographic zones and hunter assignments</p>
            </div>
            <button className={`${btnPrimaryCls}`} onClick={() => setViewMode('map')}>
              <MapIcon size={14} /> Map View
            </button>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {['', ...regions].map(r => (
              <button key={r} onClick={() => setRegionFilter(r)}
                className="px-3.5 py-1 rounded-full border-[1.5px] text-xs font-semibold cursor-pointer transition-all"
                style={{
                  background: regionFilter === r ? (REGION_COLOR[r] || '#1f2937') : 'transparent',
                  color: regionFilter === r ? '#fff' : (REGION_COLOR[r] || '#6b7280'),
                  borderColor: REGION_COLOR[r] || '#d1d5db',
                }}>
                {r || 'All Regions'}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? <Spinner /> : (
            <div className={selected ? 'grid grid-cols-1 gap-3.5' : 'grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5'}>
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
        <div className="flex-1 overflow-y-auto bg-[#fafafa]">
          <div className="px-5 py-3.5 border-b border-border flex justify-between items-center bg-surface sticky top-0 z-10">
            <span className="font-semibold text-[13px] text-[#374151]">Territory Detail</span>
            <button className={btnGhostCls} onClick={() => setSelected(null)}>
              <X size={14} /> Close
            </button>
          </div>
          <TerritoryPanel terId={selected.territory_id} hunters={hunters} toast={toast} onRefresh={load} />
        </div>
      )}
    </div>
  )
}

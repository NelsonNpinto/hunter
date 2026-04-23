import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, AlertTriangle, Map as MapIcon, List } from 'lucide-react'
import { getTerritories, getTerritory, getHunters, createAssignment, removeAssignment } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import TerritoryMap from '../components/TerritoryMap'

const REGION_COLOR = {
  WEST: '#6366f1',
  NORTH: '#0ea5e9',
  SOUTH: '#10b981',
  EAST: '#f59e0b',
}

function groupAssignmentsByHunter(assignments = []) {
  const groups = new Map()

  for (const assignment of assignments) {
    const key = assignment.hunter_id || assignment.hunter_name || assignment.assignment_id
    if (!groups.has(key)) {
      groups.set(key, {
        hunter_id: assignment.hunter_id,
        hunter_name: assignment.hunter_name,
        assignments: [],
      })
    }
    groups.get(key).assignments.push(assignment)
  }

  return Array.from(groups.values())
    .map(group => ({
      ...group,
      assignments: [...group.assignments].sort((a, b) => {
        const aDate = a.effective_from ? new Date(a.effective_from).getTime() : 0
        const bDate = b.effective_from ? new Date(b.effective_from).getTime() : 0
        return bDate - aDate
      }),
    }))
    .sort((a, b) => (a.hunter_name || a.hunter_id || '').localeCompare(b.hunter_name || b.hunter_id || ''))
}

function formatDate(value) {
  return value?.split('T')[0] || '-'
}

function TerCard({ ter, onClick, selected }) {
  const rc = REGION_COLOR[ter.region] || '#6b7280'

  return (
    <div
      onClick={() => onClick(ter)}
      style={{
        background: '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        border: `1.5px solid ${selected ? rc : 'var(--color-border)'}`,
        boxShadow: selected ? `0 0 0 3px ${rc}22` : '0 2px 8px rgba(0,0,0,.05)',
        cursor: 'pointer',
        transition: 'all .18s',
      }}
    >
      <div style={{ height: 4, background: rc }} />
      <div style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#1f2937' }}>{ter.territory_name}</div>
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={11} /> {ter.city}
            </div>
          </div>
          <Badge value={ter.region} />
        </div>

        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>
          Primary Hunter:{' '}
          {ter.primary_hunter_name ? (
            <span style={{ color: '#1f2937', fontWeight: 600 }}>{ter.primary_hunter_name}</span>
          ) : (
            <span style={{ color: '#ef4444' }}>None assigned</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 20, borderTop: '1px solid #f3f4f6', paddingTop: 10, marginTop: 4 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: rc }}>{ter.lead_count}</div>
            <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>Leads</div>
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#10b981' }}>{ter.store_count || '-'}</div>
            <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>Stores</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
            {ter.status === 'ACTIVE' ? (
              <span style={{ fontSize: 11, color: '#10b981', fontWeight: 600 }}>Active</span>
            ) : (
              <span style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}>Inactive</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function AddAssignmentModal({ territory, hunters, onClose, onSuccess }) {
  const [hunterId, setHunterId] = useState('')
  const [mode, setMode] = useState('EXCLUSIVE')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!hunterId) {
      setError('Please select a hunter')
      return
    }

    setLoading(true)
    setError('')

    try {
      await createAssignment({
        hunter_id: hunterId,
        entity_type: 'TERRITORY',
        entity_id: territory.territory_id,
        assignment_mode: mode,
        effective_from: new Date().toISOString().split('T')[0],
        reason,
      })
      onSuccess('Assignment created')
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to create assignment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Add Hunter to {territory.territory_name}</span>
          <button className="modal-close" onClick={onClose}>x</button>
        </div>
        <div className="modal-body">
          {error && (
            <div style={{ padding: '8px 12px', background: '#fee2e2', borderRadius: 6, color: '#b91c1c', fontSize: 13 }}>
              {error}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Select Hunter *</label>
            <select className="form-control" value={hunterId} onChange={e => setHunterId(e.target.value)}>
              <option value="">Choose hunter...</option>
              {hunters.filter(h => h.status === 'ACTIVE').map(h => (
                <option key={h.hunter_id} value={h.hunter_id}>
                  {h.name} ({h.assigned_area}) - {h.current_load}/{h.capacity}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Assignment Mode</label>
            <select className="form-control" value={mode} onChange={e => setMode(e.target.value)}>
              <option value="EXCLUSIVE">Exclusive - only this hunter</option>
              <option value="SHARED">Shared - multiple hunters allowed</option>
              <option value="BACKUP">Backup - fallback coverage</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Reason (optional)</label>
            <textarea
              className="form-control"
              rows={2}
              placeholder="Why is this hunter being assigned?"
              value={reason}
              onChange={e => setReason(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading || !hunterId}>
            {loading ? 'Assigning...' : 'Add Assignment'}
          </button>
        </div>
      </div>
    </div>
  )
}

function TerritoryPanel({ terId, hunters, toast, onRefresh }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setDetail(await getTerritory(terId))
    } catch {
      toast('Failed to load territory', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [terId])

  if (loading) return <div style={{ padding: 32 }}><Spinner /></div>
  if (!detail) return null

  const rc = REGION_COLOR[detail.region] || '#6b7280'
  const activeAssignments = detail.assigned_hunters?.filter(a => a.is_active) || []
  const historyAssignments = detail.assigned_hunters?.filter(a => !a.is_active) || []
  const activeHunterGroups = groupAssignmentsByHunter(activeAssignments)
  const historyHunterGroups = groupAssignmentsByHunter(historyAssignments)

  const handleRemove = async (assignmentId) => {
    try {
      await removeAssignment(assignmentId, 'Removed via territory management')
      toast('Assignment removed')
      load()
      onRefresh()
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed', 'error')
    }
  }

  return (
    <div style={{ overflowY: 'auto', height: '100%', padding: '24px 20px' }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: rc }} />
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{detail.territory_name}</h2>
          <Badge value={detail.region} />
        </div>

        <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
          <MapPin size={12} /> {detail.city}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
          {[
            { label: 'Total Leads', value: detail.lead_count, color: rc },
            { label: 'Active Hunters', value: activeHunterGroups.length, color: '#10b981' },
          ].map(s => (
            <div key={s.label} style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 14px', border: '1px solid #e5e7eb', textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {detail.has_conflict && (
          <div style={{ marginTop: 12, padding: '8px 12px', background: '#fef3c7', borderRadius: 8, border: '1px solid #fbbf24', display: 'flex', gap: 8, alignItems: 'center' }}>
            <AlertTriangle size={14} color="#d97706" />
            <span style={{ fontSize: 12, color: '#92400e', fontWeight: 500 }}>Conflict: Multiple EXCLUSIVE assignments detected</span>
          </div>
        )}
      </div>

      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '.05em' }}>
            Active Hunters ({activeHunterGroups.length})
          </span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Add Hunter</button>
        </div>

        {activeHunterGroups.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '16px 0', color: '#9ca3af', fontSize: 13 }}>
            No hunters assigned to this territory
          </div>
        ) : (
          activeHunterGroups.map(group => (
            <div
              key={group.hunter_id || group.hunter_name}
              style={{
                padding: '14px 14px 12px',
                background: '#fff',
                borderRadius: 12,
                border: '1px solid #e5e7eb',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1f2937', marginBottom: 4 }}>
                    {group.hunter_id ? (
                      <Link to={`/hunters/${group.hunter_id}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>
                        {group.hunter_name || group.hunter_id}
                      </Link>
                    ) : (
                      group.hunter_name || 'Unknown hunter'
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    {group.hunter_id && (
                      <span style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace' }}>
                        {group.hunter_id}
                      </span>
                    )}
                    <span style={{ fontSize: 11, color: '#6b7280' }}>
                      Active since {formatDate(group.assignments[0]?.effective_from)}
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                  {group.assignments.length} assignment{group.assignments.length > 1 ? 's' : ''}
                </span>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                {group.assignments.map(a => (
                  <div
                    key={a.assignment_id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: '#f9fafb',
                      border: '1px solid #eef2f7',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                        <Badge value={a.assignment_mode} />
                        <span style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>{a.assignment_id}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        From {formatDate(a.effective_from)}
                      </div>
                      {a.reason && (
                        <div style={{ fontSize: 11, color: '#4b5563', marginTop: 4 }}>
                          {a.reason}
                        </div>
                      )}
                      {a.effective_to && (
                        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                          Ends on {formatDate(a.effective_to)}
                        </div>
                      )}
                    </div>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemove(a.assignment_id)}
                      style={{ fontSize: 11, whiteSpace: 'nowrap' }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {detail.leads?.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 10 }}>
            Leads in Territory ({detail.leads.length})
          </p>
          {detail.leads.slice(0, 5).map(l => (
            <div
              key={l.lead_id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 0',
                borderBottom: '1px solid #f3f4f6',
                fontSize: 13,
              }}
            >
              <Link to={`/leads/${l.lead_id}`} style={{ fontWeight: 500, color: '#1f2937', textDecoration: 'none' }} className="hover-gold">
                {l.store_name}
              </Link>
              <Badge value={l.stage} />
            </div>
          ))}
          {detail.leads.length > 5 && (
            <div style={{ textAlign: 'center', marginTop: 8 }}>
              <Link to={`/leads?territory_id=${detail.territory_id}`} style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>
                View all {detail.leads.length} leads 
              </Link>
            </div>
          )}
        </div>
      )}

      {historyHunterGroups.length > 0 && (
        <div>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>
            History ({historyHunterGroups.length})
          </p>
          {historyHunterGroups.map(group => (
            <div
              key={group.hunter_id || group.hunter_name}
              style={{
                marginBottom: 10,
                padding: '10px 12px',
                background: '#fff',
                borderRadius: 10,
                border: '1px solid #eef2f7',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 4 }}>
                {group.hunter_name || group.hunter_id}
              </div>
              {group.assignments.map(a => (
                <div
                  key={a.assignment_id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '6px 0',
                    fontSize: 12,
                    color: '#9ca3af',
                    borderBottom: '1px solid #f9fafb',
                  }}
                >
                  <span>{a.assignment_mode} - {a.assignment_id}</span>
                  <span>{formatDate(a.effective_from)} to {formatDate(a.effective_to)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <AddAssignmentModal
          territory={detail}
          hunters={hunters}
          onClose={() => setShowModal(false)}
          onSuccess={(msg) => {
            toast(msg)
            setShowModal(false)
            load()
            onRefresh()
          }}
        />
      )}
    </div>
  )
}

export default function Territories({ toast }) {
  const [territories, setTerritories] = useState([])
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [regionFilter, setRegionFilter] = useState('')
  const [viewMode, setViewMode] = useState('list') // 'list' or 'map'

  const load = async () => {
    try {
      const [t, h] = await Promise.all([getTerritories(), getHunters()])
      setTerritories(t)
      setHunters(h)
    } catch {
      toast('Failed to load territories', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    document.title = 'Territories - StackLogix'
    load()
  }, [])

  const filtered = territories.filter(t => !regionFilter || t.region === regionFilter)
  const regions = [...new Set(territories.map(t => t.region))]

  // Map view - full screen (header/toolbar handled inside TerritoryMap)
  if (viewMode === 'map') {
    return (
      <div style={{ height: 'calc(100vh - 120px)', margin: '-24px' }}>
        <TerritoryMap toast={toast} onBack={() => setViewMode('list')} />
      </div>
    )
  }

  // List view - original layout
  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 120px)', gap: 0, margin: '-24px', overflow: 'hidden' }}>
      <div
        style={{
          width: selected ? 400 : '100%',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          borderRight: selected ? '1px solid var(--color-border)' : 'none',
          transition: 'width .2s ease',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Territories</h1>
              <p style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>Manage geographic zones and hunter assignments</p>
            </div>
            <button
              onClick={() => setViewMode('map')}
              className="btn btn-primary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <MapIcon size={14} /> Map View
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['', ...regions].map(r => (
              <button
                key={r}
                onClick={() => setRegionFilter(r)}
                style={{
                  padding: '4px 14px',
                  borderRadius: 20,
                  border: '1.5px solid',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: regionFilter === r ? (REGION_COLOR[r] || '#1f2937') : 'transparent',
                  color: regionFilter === r ? '#fff' : (REGION_COLOR[r] || '#6b7280'),
                  borderColor: REGION_COLOR[r] || '#d1d5db',
                  transition: 'all .15s',
                }}
              >
                {r || 'All Regions'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {loading ? (
            <Spinner />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr' : 'repeat(auto-fill, minmax(280px,1fr))', gap: 14 }}>
              {filtered.map(ter => (
                <TerCard
                  key={ter.territory_id}
                  ter={ter}
                  selected={selected?.territory_id === ter.territory_id}
                  onClick={t => setSelected(t.territory_id === selected?.territory_id ? null : t)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div style={{ flex: 1, overflowY: 'auto', background: '#fafafa' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', position: 'sticky', top: 0, zIndex: 2 }}>
            <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>Territory Detail</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>x Close</button>
          </div>
          <TerritoryPanel
            terId={selected.territory_id}
            hunters={hunters}
            toast={toast}
            onRefresh={load}
          />
        </div>
      )}
    </div>
  )
}

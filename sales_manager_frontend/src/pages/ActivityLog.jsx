import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Clock, Filter, Search, Download, ChevronLeft, ChevronRight,
  UserPlus, RefreshCw, TrendingUp, CheckCircle, XCircle,
  FileText, AlertTriangle, Star, Activity
} from 'lucide-react'
import { getActivityLog } from '../api'
import { timeAgo, fmtDate } from '../utils'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'

/* ── Action metadata ─────────────────────────────────────────── */
const ACTION_META = {
  CREATED:      { icon: '✨', color: '#6b7280',  label: 'Created' },
  ASSIGNED:     { icon: '🔗', color: '#3b82f6',  label: 'Assigned' },
  REASSIGNED:   { icon: '🔄', color: '#f59e0b',  label: 'Reassigned' },
  STAGE_CHANGED:{ icon: '📊', color: '#8b5cf6',  label: 'Stage Changed' },
  CONVERTED:    { icon: '✅', color: '#10b981',  label: 'Converted' },
  LOST:         { icon: '❌', color: '#ef4444',  label: 'Lost' },
  NOTE_ADDED:   { icon: '📝', color: '#D4AF37',  label: 'Note Added' },
  ESCALATED:    { icon: '🚨', color: '#ef4444',  label: 'Escalated' },
  APPROVED:     { icon: '✅', color: '#10b981',  label: 'Approved' },
  REJECTED:     { icon: '❌', color: '#ef4444',  label: 'Rejected' },
  REWORK:       { icon: '🔁', color: '#f59e0b',  label: 'Rework' },
  SUBMITTED:    { icon: '📤', color: '#3b82f6',  label: 'Submitted' },
  REMOVED:      { icon: '🗑️', color: '#ef4444',  label: 'Removed' },
}

/* ── Entity → route map ──────────────────────────────────────── */
function entityLink(type, id) {
  if (type === 'LEAD')   return `/leads/${id}`
  if (type === 'ORDER')  return `/orders/${id}`
  if (type === 'HUNTER') return `/hunters/${id}`
  return null
}

/* ── Row ─────────────────────────────────────────────────────── */
function LogRow({ entry, compact }) {
  const meta = ACTION_META[entry.action] || { icon: '📌', color: '#6b7280', label: entry.action }
  const link = entityLink(entry.entity_type, entry.entity_id)
  const roleColor = {
    SALES_MANAGER: '#D4AF37', HUNTER: '#3b82f6', SYSTEM: '#9ca3af',
  }[entry.actor_role] || '#6b7280'

  if (compact) {
    return (
      <tr>
        <td style={{ paddingLeft: 16, paddingRight: 4 }}>
          <span style={{ fontSize: 16 }}>{meta.icon}</span>
        </td>
        <td>
          <span style={{ fontSize: 12, fontWeight: 600, color: meta.color }}>{meta.label}</span>
        </td>
        <td>
          <span style={{ fontSize: 11, background: 'rgba(107,114,128,.1)', padding: '2px 8px', borderRadius: 20, color: '#374151' }}>
            {entry.entity_type}
          </span>
        </td>
        <td>
          {link
            ? <Link to={link} style={{ fontFamily: 'monospace', fontSize: 12, color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>{entry.entity_id}</Link>
            : <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>{entry.entity_id}</span>
          }
        </td>
        <td>
          <span style={{ fontSize: 12, fontWeight: 500, color: '#1f2937' }}>{entry.actor_name}</span>
          <span style={{ fontSize: 10, color: roleColor, marginLeft: 6 }}>({entry.actor_role?.replace('_', ' ')})</span>
        </td>
        <td style={{ maxWidth: 240 }}>
          {(entry.old_value || entry.new_value) && (
            <span style={{ fontSize: 11, color: '#6b7280' }}>
              {entry.old_value && <span style={{ textDecoration: 'line-through', marginRight: 4 }}>{entry.old_value}</span>}
              {entry.new_value && <span style={{ color: '#10b981', fontWeight: 600 }}>→ {entry.new_value}</span>}
            </span>
          )}
          {entry.note && <span style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic', marginLeft: 4 }}>"{entry.note}"</span>}
        </td>
        <td style={{ fontSize: 11, color: '#9ca3af', whiteSpace: 'nowrap' }}>
          <span title={new Date(entry.timestamp).toLocaleString('en-IN')}>
            {timeAgo(entry.timestamp)}
          </span>
        </td>
      </tr>
    )
  }

  return (
    <div style={{
      display: 'flex', gap: 14, padding: '14px 20px',
      borderBottom: '1px solid var(--color-border-light)',
      transition: 'background .15s',
    }}
    onMouseOver={e => e.currentTarget.style.background = '#f9fafb'}
    onMouseOut={e => e.currentTarget.style.background = '#fff'}
    >
      {/* Icon */}
      <div style={{
        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
        background: `${meta.color}12`, border: `1.5px solid ${meta.color}40`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15,
      }}>{meta.icon}</div>

      {/* Text block */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: meta.color }}>{meta.label}</span>
            <span style={{ fontSize: 11, background: '#f3f4f6', padding: '1px 8px', borderRadius: 20, color: '#374151' }}>
              {entry.entity_type}
            </span>
            {link
              ? <Link to={link} style={{ fontFamily: 'monospace', fontSize: 12, color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>{entry.entity_id}</Link>
              : <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>{entry.entity_id}</span>
            }
          </div>
          <span style={{ fontSize: 11, color: '#9ca3af', flexShrink: 0 }} title={new Date(entry.timestamp).toLocaleString('en-IN')}>
            {timeAgo(entry.timestamp)}
          </span>
        </div>
        <div style={{ fontSize: 13, color: '#374151' }}>
          <span style={{ fontWeight: 600 }}>{entry.actor_name}</span>
          <span style={{ fontSize: 11, color: roleColor, marginLeft: 6, fontWeight: 500 }}>({entry.actor_role?.replace('_', ' ')})</span>
          {(entry.old_value || entry.new_value) && (
            <span style={{ marginLeft: 10, fontSize: 12, color: '#6b7280' }}>
              {entry.old_value && <span style={{ textDecoration: 'line-through', marginRight: 4 }}>{entry.old_value}</span>}
              {entry.new_value && <span style={{ color: '#10b981', fontWeight: 600 }}>→ {entry.new_value}</span>}
            </span>
          )}
        </div>
        {entry.note && (
          <div style={{ marginTop: 5, fontSize: 12, color: '#6b7280', fontStyle: 'italic', paddingLeft: 8, borderLeft: '2px solid #e5e7eb' }}>
            "{entry.note}"
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Pagination ──────────────────────────────────────────────── */
function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  const pages = []
  const start = Math.max(1, page - 2)
  const end   = Math.min(totalPages, page + 2)
  for (let i = start; i <= end; i++) pages.push(i)

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, padding: '16px 0' }}>
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={14} />
      </button>
      {start > 1 && <><span style={{ padding: '0 4px', fontSize: 13 }}>1</span><span style={{ color: '#9ca3af' }}>…</span></>}
      {pages.map(p => (
        <button key={p} onClick={() => onChange(p)}
          style={{
            width: 32, height: 32, borderRadius: 6, border: 'none', cursor: 'pointer',
            fontWeight: p === page ? 700 : 400, fontSize: 13,
            background: p === page ? '#D4AF37' : 'transparent',
            color: p === page ? '#fff' : '#374151',
            transition: 'all .15s',
          }}>
          {p}
        </button>
      ))}
      {end < totalPages && <><span style={{ color: '#9ca3af' }}>…</span><span style={{ padding: '0 4px', fontSize: 13 }}>{totalPages}</span></>}
      <button className="btn btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        <ChevronRight size={14} />
      </button>
    </div>
  )
}

/* ── Main Activity Log Page ──────────────────────────────────── */
const LIMIT = 25

export default function ActivityLog({ toast }) {
  const [items, setItems]       = useState([])
  const [total, setTotal]       = useState(0)
  const [loading, setLoading]   = useState(true)
  const [page, setPage]         = useState(1)
  const [viewMode, setViewMode] = useState('cards') // 'cards' | 'table'
  const [filters, setFilters]   = useState({
    entity_type: '', action: '', search: '',
  })

  const totalPages = Math.ceil(total / LIMIT)

  const load = useCallback(async (pg = 1) => {
    setLoading(true)
    try {
      const params = { limit: LIMIT, offset: (pg - 1) * LIMIT }
      if (filters.entity_type) params.entity_type = filters.entity_type
      if (filters.action)      params.action = filters.action
      const res = await getActivityLog(params)
      setItems(res.items || [])
      setTotal(res.total || 0)
      setPage(pg)
    } catch { toast('Failed to load activity log', 'error') }
    finally { setLoading(false) }
  }, [filters])

  useEffect(() => { document.title = 'Activity Log — StackLogix'; load(1) }, [load])

  const handlePage = (pg) => { load(pg); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const ENTITY_TYPES = ['LEAD', 'ORDER', 'HUNTER', 'TERRITORY', 'ASSIGNMENT']
  const ACTIONS = ['CREATED','ASSIGNED','REASSIGNED','STAGE_CHANGED','APPROVED','REJECTED','REWORK','NOTE_ADDED','SUBMITTED','ESCALATED','REMOVED']

  /* Summary counts */
  const countByActor = {}
  items.forEach(i => { countByActor[i.actor_name] = (countByActor[i.actor_name] || 0) + 1 })
  const topActors = Object.entries(countByActor).sort((a, b) => b[1] - a[1]).slice(0, 3)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={22} style={{ color: '#D4AF37' }} /> Activity Log
          </h1>
          <p>System-wide audit trail — all actions across leads, orders, and assignments</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* View toggle */}
          <div style={{ display: 'flex', background: 'var(--color-surface-2)', borderRadius: 8, padding: 3, border: '1px solid var(--color-border)', gap: 3 }}>
            {[{ mode: 'cards', label: 'Feed' }, { mode: 'table', label: 'Table' }].map(v => (
              <button key={v.mode} onClick={() => setViewMode(v.mode)} style={{
                padding: '5px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: viewMode === v.mode ? '#fff' : 'transparent',
                color: viewMode === v.mode ? '#1f2937' : '#9ca3af',
                boxShadow: viewMode === v.mode ? '0 1px 3px rgba(0,0,0,.1)' : 'none',
              }}>{v.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters row */}
      <div className="filter-bar" style={{ marginBottom: 16 }}>
        <select value={filters.entity_type} onChange={e => setFilters(f => ({ ...f, entity_type: e.target.value }))}>
          <option value="">All Entities</option>
          {ENTITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.action} onChange={e => setFilters(f => ({ ...f, action: e.target.value }))}>
          <option value="">All Actions</option>
          {ACTIONS.map(a => <option key={a} value={a}>{ACTION_META[a]?.label || a}</option>)}
        </select>
        <button className="btn btn-ghost btn-sm"
          onClick={() => setFilters({ entity_type: '', action: '', search: '' })}>
          Reset
        </button>
      </div>

      {/* Stats strip */}
      {!loading && total > 0 && (
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, fontSize: 12, color: '#6b7280', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, color: '#1f2937' }}>{total} total events</span>
          <span>Page {page} of {totalPages}</span>
          {topActors.map(([name, cnt]) => (
            <span key={name} style={{ background: '#f3f4f6', padding: '3px 10px', borderRadius: 20, color: '#374151', fontWeight: 500 }}>
              {name}: {cnt}
            </span>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40 }}><Spinner /></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <Clock size={40} />
            <p>No activity entries found{filters.entity_type || filters.action ? ' for selected filters' : ''}</p>
          </div>
        ) : viewMode === 'table' ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 36 }}></th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>ID</th>
                  <th>Actor</th>
                  <th>Value Change / Note</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {items.map(e => <LogRow key={e.activity_id} entry={e} compact />)}
              </tbody>
            </table>
          </div>
        ) : (
          <div>
            {items.map(e => <LogRow key={e.activity_id} entry={e} />)}
          </div>
        )}
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={totalPages} onChange={handlePage} />
    </div>
  )
}

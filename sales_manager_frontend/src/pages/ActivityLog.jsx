import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import { getActivityLog } from '../api'
import { timeAgo } from '../utils'
import Spinner from '../components/Spinner'
import { useToast } from '../components/common/Toast';


const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

const ACTION_META = {
  CREATED:      { icon: '✨', color: '#a3a3a3',  label: 'Created' },
  ASSIGNED:     { icon: '🔗', color: '#3b82f6',  label: 'Assigned' },
  REASSIGNED:   { icon: '🔄', color: '#f59e0b',  label: 'Reassigned' },
  STAGE_CHANGED:{ icon: '📊', color: '#8b5cf6',  label: 'Stage Changed' },
  CONVERTED:    { icon: '✅', color: '#10b981',  label: 'Converted' },
  LOST:         { icon: '❌', color: '#ef4444',  label: 'Lost' },
  NOTE_ADDED:   { icon: '📝', color: '#ef9121',  label: 'Note Added' },
  ESCALATED:    { icon: '🚨', color: '#ef4444',  label: 'Escalated' },
  APPROVED:     { icon: '✅', color: '#10b981',  label: 'Approved' },
  REJECTED:     { icon: '❌', color: '#ef4444',  label: 'Rejected' },
  REWORK:       { icon: '🔁', color: '#f59e0b',  label: 'Rework' },
  SUBMITTED:    { icon: '📤', color: '#3b82f6',  label: 'Submitted' },
  REMOVED:      { icon: '🗑️', color: '#ef4444',  label: 'Removed' },
}

function entityLink(type, id) {
  if (type === 'LEAD')   return `/leads/${id}`
  if (type === 'ORDER')  return `/orders/${id}`
  if (type === 'HUNTER') return `/hunters/${id}`
  return null
}

function LogRow({ entry, compact }) {
  const meta = ACTION_META[entry.action] || { icon: '📌', color: '#a3a3a3', label: entry.action }
  const link = entityLink(entry.entity_type, entry.entity_id)
  const roleColor = { SALES_MANAGER: '#ef9121', HUNTER: '#3b82f6', SYSTEM: '#c8c8c8' }[entry.actor_role] || '#a3a3a3'

  if (compact) {
    return (
      <tr>
        <td className="pl-4 pr-1"><span className="text-base">{meta.icon}</span></td>
        <td><span className="text-xs font-semibold" style={{ color: meta.color }}>{meta.label}</span></td>
        <td>
          <span className="text-[11px] bg-gray-100 px-2 py-0.5 rounded-full text-gray-700">{entry.entity_type}</span>
        </td>
        <td>
          {link
            ? <Link to={link} className="font-mono text-xs text-[#ef9121] font-semibold hover:underline">{entry.entity_id}</Link>
            : <span className="font-mono text-xs text-txt-muted">{entry.entity_id}</span>
          }
        </td>
        <td>
          <span className="text-xs font-medium text-txt">{entry.actor_name}</span>
          <span className="text-[10px] ml-1.5" style={{ color: roleColor }}>({entry.actor_role?.replace('_', ' ')})</span>
        </td>
        <td className="max-w-[240px]">
          {(entry.old_value || entry.new_value) && (
            <span className="text-[11px] text-txt-muted">
              {entry.old_value && <span className="line-through mr-1">{entry.old_value}</span>}
              {entry.new_value && <span className="text-success font-semibold">→ {entry.new_value}</span>}
            </span>
          )}
          {entry.note && <span className="text-[11px] text-txt-faint italic ml-1">"{entry.note}"</span>}
        </td>
        <td className="text-[11px] text-txt-faint whitespace-nowrap">
          <span title={new Date(entry.timestamp).toLocaleString('en-IN')}>{timeAgo(entry.timestamp)}</span>
        </td>
      </tr>
    )
  }

  return (
    <div
      className="flex gap-3.5 px-5 py-3.5 border-b border-border-light transition-colors duration-150 hover:bg-surface-alt"
    >
      <div
        className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-[15px] border-[1.5px]"
        style={{ background: `${meta.color}12`, borderColor: `${meta.color}40` }}
      >{meta.icon}</div>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between mb-1">
          <div className="flex gap-2 items-center flex-wrap">
            <span className="text-[13px] font-bold" style={{ color: meta.color }}>{meta.label}</span>
            <span className="text-[11px] bg-gray-100 px-2 py-px rounded-full text-gray-700">{entry.entity_type}</span>
            {link
              ? <Link to={link} className="font-mono text-xs text-[#ef9121] font-semibold hover:underline">{entry.entity_id}</Link>
              : <span className="font-mono text-xs text-txt-muted">{entry.entity_id}</span>
            }
          </div>
          <span className="text-[11px] text-txt-faint shrink-0" title={new Date(entry.timestamp).toLocaleString('en-IN')}>
            {timeAgo(entry.timestamp)}
          </span>
        </div>
        <div className="text-[13px] text-[#374151]">
          <span className="font-semibold">{entry.actor_name}</span>
          <span className="text-[11px] ml-1.5 font-medium" style={{ color: roleColor }}>({entry.actor_role?.replace('_', ' ')})</span>
          {(entry.old_value || entry.new_value) && (
            <span className="ml-2.5 text-xs text-txt-muted">
              {entry.old_value && <span className="line-through mr-1">{entry.old_value}</span>}
              {entry.new_value && <span className="text-success font-semibold">→ {entry.new_value}</span>}
            </span>
          )}
        </div>
        {entry.note && (
          <div className="mt-1 text-xs text-txt-muted italic pl-2 border-l-2 border-border">{entry.note}</div>
        )}
      </div>
    </div>
  )
}

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  const pages = []
  const start = Math.max(1, page - 2)
  const end   = Math.min(totalPages, page + 2)
  for (let i = start; i <= end; i++) pages.push(i)

  return (
    <div className="flex justify-center items-center gap-1.5 py-4">
      <button
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium border border-border bg-transparent text-txt-muted transition-all disabled:opacity-50"
        disabled={page <= 1} onClick={() => onChange(page - 1)}
      ><ChevronLeft size={14} /></button>
      {start > 1 && <><span className="px-1 text-[13px]">1</span><span className="text-txt-faint">…</span></>}
      {pages.map(p => (
        <button key={p} onClick={() => onChange(p)}
          className="w-8 h-8 rounded-md border-none cursor-pointer text-[13px] transition-all"
          style={{
            fontWeight: p === page ? 700 : 400,
            background: p === page ? '#ef9121' : 'transparent',
            color: p === page ? '#fff' : '#374151',
          }}>
          {p}
        </button>
      ))}
      {end < totalPages && <><span className="text-txt-faint">…</span><span className="px-1 text-[13px]">{totalPages}</span></>}
      <button
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium border border-border bg-transparent text-txt-muted transition-all disabled:opacity-50"
        disabled={page >= totalPages} onClick={() => onChange(page + 1)}
      ><ChevronRight size={14} /></button>
    </div>
  )
}

const LIMIT = 25
const ENTITY_TYPES = ['LEAD', 'ORDER', 'HUNTER', 'TERRITORY', 'ASSIGNMENT']
const ACTIONS = ['CREATED','ASSIGNED','REASSIGNED','STAGE_CHANGED','APPROVED','REJECTED','REWORK','NOTE_ADDED','SUBMITTED','ESCALATED','REMOVED']

export default function ActivityLog() {
  const [items, setItems]       = useState([])
  const [total, setTotal]       = useState(0)
  const [loading, setLoading]   = useState(true)
  const [page, setPage]         = useState(1)
  const [viewMode, setViewMode] = useState('cards')
  const [filters, setFilters]   = useState({ entity_type: '', action: '' })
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

  const countByActor = {}
  items.forEach(i => { countByActor[i.actor_name] = (countByActor[i.actor_name] || 0) + 1 })
  const topActors = Object.entries(countByActor).sort((a, b) => b[1] - a[1]).slice(0, 3)

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1] flex items-center gap-2" style={sfProDisplay}>
            <Clock size={32} className="text-[#ef9121]" /> Activity Log
          </h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>System-wide audit trail — all actions across leads, orders, and assignments</p>
        </div>
        <div className="flex gap-2.5 items-center">
          <div className="flex bg-surface-alt border border-border rounded-md p-0.5 gap-0.5">
            {[{ mode: 'cards', label: 'Feed' }, { mode: 'table', label: 'Table' }].map(v => (
              <button key={v.mode} onClick={() => setViewMode(v.mode)}
                className="px-3.5 py-1 rounded border-none cursor-pointer text-xs font-semibold transition-all"
                style={{
                  background: viewMode === v.mode ? '#fff' : 'transparent',
                  color: viewMode === v.mode ? '#1f2937' : '#c8c8c8',
                  boxShadow: viewMode === v.mode ? '0 1px 3px rgba(0,0,0,.1)' : 'none',
                }}>{v.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2.5 flex-wrap mb-4">
        <select
          className="bg-surface border border-border text-txt px-3 py-1.5 rounded-sm text-[13px] min-w-[140px] focus:outline-none focus:border-gold"
          value={filters.entity_type} onChange={e => setFilters(f => ({ ...f, entity_type: e.target.value }))}
        >
          <option value="">All Entities</option>
          {ENTITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="bg-surface border border-border text-txt px-3 py-1.5 rounded-sm text-[13px] min-w-[140px] focus:outline-none focus:border-gold"
          value={filters.action} onChange={e => setFilters(f => ({ ...f, action: e.target.value }))}
        >
          <option value="">All Actions</option>
          {ACTIONS.map(a => <option key={a} value={a}>{ACTION_META[a]?.label || a}</option>)}
        </select>
        <button
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium border border-border bg-transparent text-txt-muted hover:bg-surface-alt hover:text-txt transition-all"
          onClick={() => setFilters({ entity_type: '', action: '' })}
        >Reset</button>
      </div>

      {/* Stats strip */}
      {!loading && total > 0 && (
        <div className="flex gap-4 mb-4 text-xs text-txt-muted flex-wrap items-center">
          <span className="font-semibold text-txt">{total} total events</span>
          <span>Page {page} of {totalPages}</span>
          {topActors.map(([name, cnt]) => (
            <span key={name} className="bg-gray-100 px-2.5 py-0.5 rounded-full text-gray-700 font-medium">{name}: {cnt}</span>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="bg-surface border border-border rounded-lg shadow-card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : items.length === 0 ? (
          <div className="text-center py-12 px-5 text-txt-muted">
            <Clock size={40} className="opacity-30 mx-auto mb-3" />
            <p className="text-sm">No activity entries found{filters.entity_type || filters.action ? ' for selected filters' : ''}</p>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="w-9"></th>
                  <th>Action</th><th>Entity</th><th>ID</th><th>Actor</th><th>Value Change / Note</th><th>Time</th>
                </tr>
              </thead>
              <tbody>{items.map(e => <LogRow key={e.activity_id} entry={e} compact />)}</tbody>
            </table>
          </div>
        ) : (
          <div>{items.map(e => <LogRow key={e.activity_id} entry={e} />)}</div>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={pg => { load(pg); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
    </div>
  )
}

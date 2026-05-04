import { useEffect, useState, useCallback } from 'react'
import { Bell, AlertCircle, AlertTriangle, Info, CheckCheck, RefreshCw, Eye } from 'lucide-react'
import { getNotifications, getUnreadCount, markRead, markAllRead } from '../api'
import Spinner from '../components/Spinner'
import { timeAgo } from '../utils'

const SEV = {
  URGENT:  { icon: AlertCircle,   color: '#ef4444', bg: 'rgba(239,68,68,.05)',  border: '#fca5a5', label: 'Urgent' },
  WARNING: { icon: AlertTriangle, color: '#f59e0b', bg: 'rgba(245,158,11,.05)', border: '#fcd34d', label: 'Warning' },
  INFO:    { icon: Info,          color: '#3b82f6', bg: 'rgba(59,130,246,.05)', border: '#bfdbfe', label: 'Info' },
}

const TYPE_EMOJI = {
  LEAD_UNASSIGNED: '⚠️', LEAD_STALE: '🕐', LEAD_CONVERTED: '✅',
  APPROVAL_PENDING: '🟡', APPROVAL_OVERDUE: '🔴', ORDER_APPROVED: '✅',
  ORDER_REJECTED: '❌', REWORK_REQUESTED: '🔁', REASSIGNMENT_DONE: '🔄',
  HUNTER_OVERLOADED: '⚡',
}

function NotifRow({ n, onMark }) {
  const sev = SEV[n.severity] || SEV.INFO
  return (
    <div
      className="flex gap-3.5 px-5 py-3.5 border-b border-border-light transition-colors"
      style={{
        background: n.is_read ? '#fff' : sev.bg,
        borderLeft: `3px solid ${n.is_read ? 'transparent' : sev.color}`,
      }}
    >
      <div
        className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-[15px] border-[1.5px]"
        style={{ background: n.is_read ? '#f3f4f6' : `${sev.color}18`, borderColor: n.is_read ? '#e5e7eb' : sev.border }}
      >{TYPE_EMOJI[n.type] || '📌'}</div>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-3 mb-1">
          <div className="flex gap-2 items-center flex-wrap">
            <span className="text-[13px] text-txt" style={{ fontWeight: n.is_read ? 500 : 700 }}>{n.title}</span>
            <span className="text-[10px] font-semibold px-1.5 py-px rounded-full uppercase"
                  style={{ background: `${sev.color}18`, color: sev.color }}>{sev.label}</span>
          </div>
          <span className="text-[11px] text-txt-faint shrink-0 whitespace-nowrap">{timeAgo(n.created_at)}</span>
        </div>
        {n.message && <p className="text-xs text-txt-muted m-0 mb-1.5 leading-relaxed">{n.message}</p>}
        <div className="flex gap-2.5 items-center">
          {n.entity_id && <span className="text-[11px] text-txt-faint font-mono">{n.entity_type} · {n.entity_id}</span>}
          {!n.is_read && (
            <button
              onClick={() => onMark(n.notification_id)}
              className="bg-none border border-gray-300 rounded-md text-[11px] text-txt-muted px-2 py-0.5 cursor-pointer flex items-center gap-1 hover:bg-surface-alt transition-colors"
            ><Eye size={10} /> Mark read</button>
          )}
        </div>
      </div>
      {!n.is_read && <div className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: sev.color }} />}
    </div>
  )
}

export default function Notifications({ toast }) {
  const [items, setItems]     = useState([])
  const [total, setTotal]     = useState(0)
  const [loading, setLoading] = useState(true)
  const [unread, setUnread]   = useState(0)
  const [filter, setFilter]   = useState('all')
  const [offset, setOffset]   = useState(0)
  const LIMIT = 20

  const load = useCallback(async (off = 0) => {
    setLoading(true)
    try {
      const params = { limit: LIMIT, offset: off }
      if (filter === 'unread') params.is_read = false
      else if (['URGENT','WARNING','INFO'].includes(filter)) params.severity = filter
      const [res, cnt] = await Promise.all([getNotifications(params), getUnreadCount()])
      setItems(off === 0 ? res.items : prev => [...prev, ...res.items])
      setTotal(res.total); setUnread(cnt.count); setOffset(off)
    } catch { toast('Failed to load', 'error') }
    finally { setLoading(false) }
  }, [filter])

  useEffect(() => { document.title = 'Notifications — StackLogix'; load(0) }, [load])

  const handleMark = async (id) => {
    await markRead(id)
    setItems(it => it.map(n => n.notification_id === id ? { ...n, is_read: true } : n))
    setUnread(c => Math.max(0, c - 1))
  }
  const handleMarkAll = async () => {
    await markAllRead()
    setItems(it => it.map(n => ({ ...n, is_read: true }))); setUnread(0)
    toast('All marked as read')
  }

  const FILTERS = [
    { key: 'all', label: 'All' }, { key: 'unread', label: `Unread (${unread})` },
    { key: 'URGENT', label: '🔴 Urgent' }, { key: 'WARNING', label: '🟡 Warning' }, { key: 'INFO', label: '🔵 Info' },
  ]
  const urgentCount = items.filter(n => !n.is_read && n.severity === 'URGENT').length
  const warnCount   = items.filter(n => !n.is_read && n.severity === 'WARNING').length

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold text-txt flex items-center gap-2.5">
            <Bell size={22} /> Notifications
            {unread > 0 && (
              <span className="bg-danger text-white rounded-full px-2.5 py-0.5 text-sm font-bold">{unread}</span>
            )}
          </h1>
          <p className="text-[13px] text-txt-muted mt-0.5">System alerts, approvals, lead status changes</p>
        </div>
        <div className="flex gap-2.5">
          <button className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium border border-border bg-transparent text-txt-muted hover:bg-surface-alt transition-all"
            onClick={() => load(0)}><RefreshCw size={14} /> Refresh</button>
          {unread > 0 && (
            <button className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium bg-gold text-white border-none hover:bg-gold-dim transition-all"
              onClick={handleMarkAll}><CheckCheck size={14} /> Mark All Read</button>
          )}
        </div>
      </div>

      {(urgentCount > 0 || warnCount > 0) && (
        <div className="flex gap-2.5 mb-4 flex-wrap">
          {urgentCount > 0 && (
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[1.5px] border-[#fca5a5] bg-danger-bg text-danger text-[13px] font-semibold">
              <AlertCircle size={13} /> {urgentCount} Urgent
            </div>
          )}
          {warnCount > 0 && (
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[1.5px] border-[#fcd34d] bg-warning-bg text-warning text-[13px] font-semibold">
              <AlertTriangle size={13} /> {warnCount} Warning
            </div>
          )}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 bg-surface-alt border border-border rounded-sm p-1 mb-0 w-fit">
        {FILTERS.map(f => (
          <button key={f.key}
            className="px-3.5 py-1.5 rounded border-none cursor-pointer text-[13px] font-medium transition-all whitespace-nowrap"
            style={{
              background: filter === f.key ? '#fff' : 'transparent',
              color: filter === f.key ? '#D4AF37' : '#6b7280',
              boxShadow: filter === f.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
            onClick={() => { setFilter(f.key); setItems([]) }}
          >{f.label}</button>
        ))}
      </div>

      {/* List */}
      <div className="bg-surface border border-border rounded-lg shadow-card mt-0 rounded-tl-none overflow-hidden">
        {loading && items.length === 0 ? (
          <Spinner />
        ) : items.length === 0 ? (
          <div className="text-center py-12 px-5 text-txt-muted">
            <Bell size={40} className="opacity-30 mx-auto mb-3" />
            <p className="text-sm">No notifications</p>
          </div>
        ) : (
          <>
            <div className="px-5 py-2 border-b border-border flex justify-between text-xs text-txt-muted bg-[#fafafa]">
              <span>Showing {items.length} of {total}</span>
              <span>{unread} unread</span>
            </div>
            {items.map(n => <NotifRow key={n.notification_id} n={n} onMark={handleMark} />)}
            {items.length < total && (
              <div className="p-4 text-center border-t border-border">
                <button
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium border border-border bg-transparent text-txt-muted hover:bg-surface-alt transition-all disabled:opacity-50"
                  onClick={() => load(offset + LIMIT)} disabled={loading}
                >
                  {loading ? 'Loading…' : `Load More (${total - items.length} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

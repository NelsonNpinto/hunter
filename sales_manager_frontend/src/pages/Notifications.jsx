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
    <div style={{
      display: 'flex', gap: 14, padding: '14px 20px',
      borderBottom: '1px solid var(--color-border-light)',
      background: n.is_read ? '#fff' : sev.bg,
      borderLeft: `3px solid ${n.is_read ? 'transparent' : sev.color}`,
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
        background: n.is_read ? '#f3f4f6' : `${sev.color}18`,
        border: `1.5px solid ${n.is_read ? '#e5e7eb' : sev.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15,
      }}>{TYPE_EMOJI[n.type] || '📌'}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 4 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: n.is_read ? 500 : 700, fontSize: 13, color: '#1f2937' }}>{n.title}</span>
            <span style={{ fontSize: 10, fontWeight: 600, padding: '1px 7px', borderRadius: 20, background: `${sev.color}18`, color: sev.color, textTransform: 'uppercase' }}>{sev.label}</span>
          </div>
          <span style={{ fontSize: 11, color: '#9ca3af', flexShrink: 0, whiteSpace: 'nowrap' }}>{timeAgo(n.created_at)}</span>
        </div>
        {n.message && <p style={{ fontSize: 12, color: '#6b7280', margin: '0 0 6px', lineHeight: 1.5 }}>{n.message}</p>}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {n.entity_id && <span style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>{n.entity_type} · {n.entity_id}</span>}
          {!n.is_read && (
            <button onClick={() => onMark(n.notification_id)} style={{
              background: 'none', border: '1px solid #d1d5db', borderRadius: 6,
              fontSize: 11, color: '#6b7280', padding: '2px 8px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 4,
            }}><Eye size={10} /> Mark read</button>
          )}
        </div>
      </div>
      {!n.is_read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: sev.color, flexShrink: 0, marginTop: 6 }} />}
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

  const urgentCount  = items.filter(n => !n.is_read && n.severity === 'URGENT').length
  const warnCount    = items.filter(n => !n.is_read && n.severity === 'WARNING').length

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={22} /> Notifications
            {unread > 0 && <span style={{ background: '#ef4444', color: '#fff', borderRadius: 20, padding: '2px 10px', fontSize: 14, fontWeight: 700 }}>{unread}</span>}
          </h1>
          <p>System alerts, approvals, lead status changes</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => load(0)}><RefreshCw size={14} /> Refresh</button>
          {unread > 0 && <button className="btn btn-primary" onClick={handleMarkAll}><CheckCheck size={14} /> Mark All Read</button>}
        </div>
      </div>

      {/* Summary chips */}
      {(urgentCount > 0 || warnCount > 0) && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          {urgentCount > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, border: '1.5px solid #fca5a5', background: 'rgba(239,68,68,.06)', color: '#ef4444', fontSize: 13, fontWeight: 600 }}>
              <AlertCircle size={13} /> {urgentCount} Urgent
            </div>
          )}
          {warnCount > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, border: '1.5px solid #fcd34d', background: 'rgba(245,158,11,.06)', color: '#f59e0b', fontSize: 13, fontWeight: 600 }}>
              <AlertTriangle size={13} /> {warnCount} Warning
            </div>
          )}
        </div>
      )}

      {/* Filter tabs */}
      <div className="tab-bar" style={{ marginBottom: 0 }}>
        {FILTERS.map(f => (
          <button key={f.key} className={`tab-btn${filter === f.key ? ' active' : ''}`}
            onClick={() => { setFilter(f.key); setItems([]) }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="card" style={{ padding: 0, marginTop: 0, borderTopLeftRadius: 0, overflow: 'hidden' }}>
        {loading && items.length === 0 ? (
          <div style={{ padding: 40 }}><Spinner /></div>
        ) : items.length === 0 ? (
          <div className="empty-state"><Bell size={40} /><p>No notifications</p></div>
        ) : (
          <>
            <div style={{ padding: '8px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6b7280', background: '#fafafa' }}>
              <span>Showing {items.length} of {total}</span>
              <span>{unread} unread</span>
            </div>
            {items.map(n => <NotifRow key={n.notification_id} n={n} onMark={handleMark} />)}
            {items.length < total && (
              <div style={{ padding: 16, textAlign: 'center', borderTop: '1px solid var(--color-border)' }}>
                <button className="btn btn-ghost" onClick={() => load(offset + LIMIT)} disabled={loading}>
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

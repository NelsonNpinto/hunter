import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, AlertCircle, AlertTriangle, Info, CheckCheck } from 'lucide-react'
import { getUnreadCount, getNotifications, markRead, markAllRead } from '../api'
import { timeAgo } from '../utils'

const SEV_ICON = {
  URGENT:  <AlertCircle size={14} color="#ef4444" />,
  WARNING: <AlertTriangle size={14} color="#f59e0b" />,
  INFO:    <Info size={14} color="#3b82f6" />,
}

const ENTITY_PATH = {
  LEAD: (id) => `/leads/${id}`,
  ORDER: (id) => `/orders`,
  HUNTER: (id) => `/hunters/${id}`,
}

export default function NotificationBell() {
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)
  const ref = useRef(null)
  const nav = useNavigate()

  const loadCount = () => getUnreadCount().then(r => setCount(r.count)).catch(() => {})

  useEffect(() => {
    loadCount()
    const interval = setInterval(loadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const openPanel = async () => {
    if (!open) {
      setLoading(true)
      try {
        const res = await getNotifications({ limit: 15 })
        setNotifications(res.items || [])
      } catch {}
      finally { setLoading(false) }
    }
    setOpen(o => !o)
  }

  const handleClick = async (n) => {
    if (!n.is_read) {
      await markRead(n.notification_id)
      loadCount()
      setNotifications(ns => ns.map(x => x.notification_id === n.notification_id ? { ...x, is_read: true } : x))
    }
    const path = n.entity_type && n.entity_id ? ENTITY_PATH[n.entity_type]?.(n.entity_id) : null
    if (path) { nav(path); setOpen(false) }
  }

  const handleMarkAll = async () => {
    await markAllRead()
    setCount(0)
    setNotifications(ns => ns.map(n => ({ ...n, is_read: true })))
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={openPanel}
        style={{
          background: 'transparent', border: '1px solid var(--color-border)',
          borderRadius: 8, padding: '6px 10px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 6, position: 'relative',
          color: '#6b7280', transition: 'all .15s'
        }}
        title="Notifications"
      >
        <Bell size={16} />
        {count > 0 && (
          <span style={{
            position: 'absolute', top: -4, right: -4,
            background: '#ef4444', color: '#fff',
            borderRadius: '50%', width: 18, height: 18,
            fontSize: 10, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{count > 9 ? '9+' : count}</span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: '100%', marginTop: 8,
          width: 380, maxHeight: 480, overflowY: 'auto',
          background: '#fff', border: '1px solid var(--color-border)',
          borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,.12)',
          zIndex: 1000,
        }}>
          {/* Header */}
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
            <div style={{ display: 'flex', gap: 12 }}>
              {count > 0 && (
                <button onClick={handleMarkAll} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#3b82f6', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
              <button onClick={() => { nav('/notifications'); setOpen(false) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#6b7280' }}>
                View All
              </button>
            </div>
          </div>

          {/* Items */}
          {loading ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#9ca3af' }}>Loading…</div>
          ) : notifications.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#9ca3af' }}>
              <Bell size={28} style={{ marginBottom: 8, opacity: .3 }} /><br />All caught up!
            </div>
          ) : (
            notifications.map(n => (
              <div key={n.notification_id}
                onClick={() => handleClick(n)}
                style={{
                  padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'flex-start',
                  cursor: 'pointer', borderBottom: '1px solid var(--color-border-light)',
                  background: n.is_read ? '#fff' : 'rgba(59,130,246,.04)',
                  transition: 'background .15s',
                }}
                onMouseOver={e => e.currentTarget.style.background = '#f9fafb'}
                onMouseOut={e => e.currentTarget.style.background = n.is_read ? '#fff' : 'rgba(59,130,246,.04)'}
              >
                <div style={{ paddingTop: 2, flexShrink: 0 }}>{SEV_ICON[n.severity] || <Info size={14} />}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: n.is_read ? 400 : 600, color: '#1f2937', marginBottom: 2 }}>
                    {n.title}
                  </div>
                  {n.message && (
                    <div style={{ fontSize: 11, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {n.message}
                    </div>
                  )}
                  <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>{timeAgo(n.created_at)}</div>
                </div>
                {!n.is_read && (
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#3b82f6', flexShrink: 0, marginTop: 5 }} />
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, AlertTriangle, Clock, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { getFollowups } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'

const sfPro = { fontFamily: 'Inter, system-ui, sans-serif' }

const PRIORITY_COLOR = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#a3a3a3' }
const STAGE_COLOR = { NEW: '#a3a3a3', QUALIFIED: '#3b82f6', NEGOTIATION: '#f59e0b', CONVERTED: '#10b981', LOST: '#ef4444' }

function groupByDate(items) {
  const map = {}
  for (const item of items) {
    const key = item.followup_date || 'Unknown'
    if (!map[key]) map[key] = []
    map[key].push(item)
  }
  return map
}

function formatDateLabel(dateStr) {
  if (!dateStr || dateStr === 'Unknown') return 'Unknown Date'
  const d = new Date(dateStr)
  const today = new Date()
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1)
  today.setHours(0, 0, 0, 0); tomorrow.setHours(0, 0, 0, 0); d.setHours(0, 0, 0, 0)
  if (d.getTime() === today.getTime()) return 'Today'
  if (d.getTime() === tomorrow.getTime()) return 'Tomorrow'
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function FollowUpCard({ item }) {
  const overdue = item.overdue
  const priorityColor = PRIORITY_COLOR[item.priority] || '#a3a3a3'
  const stageColor = STAGE_COLOR[item.stage] || '#a3a3a3'
  return (
    <div className="flex gap-3 p-3.5 rounded-[12px] border bg-white transition-all hover:shadow-sm"
         style={{ borderColor: overdue ? '#fca5a5' : 'rgba(0,0,0,0.08)', ...sfPro }}>
      {/* Priority dot */}
      <div className="w-1.5 rounded-full shrink-0 self-stretch" style={{ background: priorityColor }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/leads/${item.party_id}`}
            className="text-[14px] font-semibold text-[#1d1d1f] hover:text-[#ef9121] transition-colors truncate">
            {item.party_name}
          </Link>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                style={{ background: `${stageColor}18`, color: stageColor }}>{item.stage}</span>
        </div>
        <div className="flex gap-3 mt-1 flex-wrap text-[12px] text-[#7a7a7a]">
          {item.hunter_name && <span>👤 {item.hunter_name}</span>}
          {item.territory_name && <span>🗺 {item.territory_name}</span>}
          {item.city && <span>📍 {item.city}</span>}
        </div>
        {item.visit_outcome && (
          <div className="mt-1.5 text-[11px] text-[#7a7a7a]">
            Last visit outcome: <span className={`font-semibold ${item.visit_outcome === 'POSITIVE' ? 'text-green-600' : item.visit_outcome === 'NEGATIVE' ? 'text-red-500' : 'text-[#f59e0b]'}`}>{item.visit_outcome}</span>
          </div>
        )}
      </div>
      {overdue && (
        <div className="shrink-0 flex items-center">
          <AlertTriangle size={15} className="text-red-400" />
        </div>
      )}
    </div>
  )
}

function DateGroup({ dateKey, items, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen)
  const overdue = items.some(i => i.overdue)
  const label = formatDateLabel(dateKey)
  return (
    <div className="mb-4">
      <button onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 rounded-[10px] border text-left transition-all"
        style={{ background: overdue ? '#fef2f2' : '#f5f5f7', borderColor: overdue ? '#fca5a5' : 'rgba(0,0,0,0.08)', ...sfPro }}>
        <div className="flex items-center gap-2.5">
          {overdue ? <AlertTriangle size={14} className="text-red-500" /> : <Calendar size={14} className="text-[#ef9121]" />}
          <span className="text-[14px] font-semibold" style={{ color: overdue ? '#ef4444' : '#1d1d1f' }}>{label}</span>
          {overdue && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">OVERDUE</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-[#7a7a7a]">{items.length} follow-up{items.length !== 1 ? 's' : ''}</span>
          {open ? <ChevronUp size={14} className="text-[#7a7a7a]" /> : <ChevronDown size={14} className="text-[#7a7a7a]" />}
        </div>
      </button>
      {open && (
        <div className="mt-2 space-y-2 pl-1">
          {items.map(item => <FollowUpCard key={item.visit_id} item={item} />)}
        </div>
      )}
    </div>
  )
}

export default function FollowUpCalendar() {
  const [data, setData]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [daysAhead, setDaysAhead] = useState(30)
  const [filter, setFilter]     = useState('ALL')

  const load = () => {
    setLoading(true)
    getFollowups({ days_ahead: daysAhead })
      .then(setData)
      .catch(() => setData([]))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [daysAhead])

  const filtered = filter === 'OVERDUE' ? data.filter(d => d.overdue)
    : filter === 'TODAY' ? data.filter(d => d.days_until === 0)
    : filter === 'UPCOMING' ? data.filter(d => !d.overdue)
    : data

  const grouped = groupByDate(filtered)
  const sortedKeys = Object.keys(grouped).sort((a, b) => {
    if (a === 'Unknown') return 1
    if (b === 'Unknown') return -1
    return new Date(a) - new Date(b)
  })

  const overdueCount = data.filter(d => d.overdue).length
  const todayCount   = data.filter(d => d.days_until === 0).length
  const upcomingCount = data.filter(d => !d.overdue && d.days_until > 0).length

  return (
    <div style={sfPro}>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-[28px] font-semibold text-[#1d1d1f] m-0 tracking-[-0.5px]">Follow-up Calendar</h1>
          <p className="text-[14px] text-[#7a7a7a] mt-1 m-0">Scheduled follow-ups from visit logs</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[13px] text-[#7a7a7a]">Show next</span>
          <select value={daysAhead} onChange={e => setDaysAhead(Number(e.target.value))}
            className="text-[13px] border rounded-[8px] px-3 py-1.5 bg-white"
            style={{ border: '1px solid rgba(0,0,0,0.12)' }}>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={30}>30 days</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
        </div>
      </div>

      {/* Summary chips */}
      <div className="flex gap-3 mb-5 flex-wrap">
        {[
          { key: 'ALL',      label: 'All',      count: data.length,    icon: Calendar,       color: '#ef9121' },
          { key: 'OVERDUE',  label: 'Overdue',  count: overdueCount,   icon: AlertTriangle,  color: '#ef4444' },
          { key: 'TODAY',    label: 'Today',    count: todayCount,     icon: Clock,          color: '#3b82f6' },
          { key: 'UPCOMING', label: 'Upcoming', count: upcomingCount,  icon: CheckCircle,    color: '#10b981' },
        ].map(({ key, label, count, icon: Icon, color }) => (
          <button key={key} onClick={() => setFilter(key)}
            className="flex items-center gap-2 px-4 py-2 rounded-full border text-[13px] transition-all"
            style={{
              background: filter === key ? `${color}12` : '#fff',
              borderColor: filter === key ? color : 'rgba(0,0,0,0.10)',
              color: filter === key ? color : '#7a7a7a',
              fontWeight: filter === key ? 600 : 400,
            }}>
            <Icon size={13} />
            {label}
            <span className="ml-0.5 font-bold">{count}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : sortedKeys.length === 0 ? (
        <div className="text-center py-16 text-[#7a7a7a]">
          <Calendar size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-[15px] font-medium">No follow-ups found</p>
          <p className="text-[13px] mt-1">Try extending the time range or check visit logs</p>
        </div>
      ) : (
        <div>
          {sortedKeys.map((key, i) => (
            <DateGroup
              key={key}
              dateKey={key}
              items={grouped[key]}
              defaultOpen={i < 3}
            />
          ))}
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, TrendingUp, ShoppingCart, MapPin, Phone, Users, AlertTriangle, CheckCircle, FileText, Activity, BarChart2, Award, Edit3, X } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { getHunter, addNote, updateHunter } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, formatINRLakhs, timeAgo, fmtDate, daysAgo } from '../utils'
import { useToast } from '../components/common/Toast';


const STAGE_COLORS = { NEW:'#94a3b8', QUALIFIED:'#3b82f6', NEGOTIATION:'#f59e0b', CONVERTED:'#10b981', LOST:'#ef4444' }
const ORDER_STATUS_COLORS = { APPROVED:'#10b981', REJECTED:'#ef4444', PENDING_APPROVAL:'#f59e0b', REWORK:'#8b5cf6', DRAFT:'#94a3b8' }
const NOTE_TYPE_COLOR = { GENERAL:'#a3a3a3', COACHING:'#3b82f6', ESCALATION:'#ef4444', REVIEW:'#ef9121' }
const ACTIVITY_ICON = { ASSIGNED:'🔗', REASSIGNED:'🔄', STAGE_CHANGED:'📊', CREATED:'✨', NOTE_ADDED:'📝', ESCALATED:'🚨', APPROVED:'✅', REJECTED:'❌', REWORK:'🔁' }

const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }
const PAGE_SIZE = 15
const formCtrlCls = "bg-white text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px]"
const formCtrlBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const btnPrimaryCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all disabled:opacity-50 tracking-[-0.374px]"
const btnGhostCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-white text-[#ef9121] hover:bg-[#fffbf3] transition-all disabled:opacity-50 tracking-[-0.374px]"
const tabBtnCls = (a) => `flex items-center gap-1.5 px-4 py-2.5 border-none rounded-sm cursor-pointer text-[14px] font-normal transition-all whitespace-nowrap tracking-[-0.224px] ${a ? 'bg-[#ef9121]/10 text-[#ef9121]' : 'bg-transparent text-[#7a7a7a] hover:text-[#1d1d1f]'}`

function toDateInput(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function Paginator({ total, page, setPage }) {
  const tp = Math.ceil(total / PAGE_SIZE)
  if (tp <= 1) return null
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-border text-[13px]">
      <span className="text-txt-muted">{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,total)} of {total}</span>
      <div className="flex gap-1.5">
        <button className="p-1 rounded border border-border text-txt-muted hover:bg-surface-alt disabled:opacity-40" disabled={page===1} onClick={() => setPage(p=>p-1)}><ChevronLeft size={14}/></button>
        <span className="px-2.5 py-1 font-semibold text-txt">{page}/{tp}</span>
        <button className="p-1 rounded border border-border text-txt-muted hover:bg-surface-alt disabled:opacity-40" disabled={page===tp} onClick={() => setPage(p=>p+1)}><ChevronRight size={14}/></button>
      </div>
    </div>
  )
}

function EditHunterModal({ hunter, onClose, onSaved, toast }) {
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: hunter.name || '',
    region: hunter.region || '',
    specialization: hunter.specialization || '',
    capacity: hunter.capacity || '',
    phone: hunter.phone || '',
    email: hunter.email || '',
    join_date: toDateInput(hunter.join_date),
    primary_city: hunter.primary_city || hunter.assigned_area || '',
    availability_status: hunter.availability_status || 'AVAILABLE',
    status: hunter.status !== false ? 'true' : 'false',
  })

  const set = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) return toast('Hunter name is required', 'error')
    if (!form.capacity || Number(form.capacity) < 1) return toast('Capacity must be at least 1', 'error')

    setSaving(true)
    try {
      await updateHunter(hunter.hunter_id, {
        name: form.name.trim(),
        region: form.region.trim() || null,
        specialization: form.specialization.trim() || null,
        capacity: Number(form.capacity),
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        join_date: form.join_date || null,
        primary_city: form.primary_city.trim() || null,
        availability_status: form.availability_status || null,
        status: form.status === 'true',
      })
      toast('Hunter details updated', 'success')
      await onSaved()
      onClose()
    } catch (err) {
      toast(err?.response?.data?.detail || 'Failed to update hunter', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-[18px] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        <div className="flex items-center justify-between px-[24px] py-[20px]" style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <div>
            <h2 className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Edit Hunter</h2>
            <p className="text-[14px] text-[#7a7a7a] mt-1 tracking-[-0.224px]" style={sfProText}>{hunter.hunter_id}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#fffbf3] text-[#7a7a7a] transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-[24px] py-[24px] space-y-4 flex-1">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Name</span>
              <input className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.name} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Capacity</span>
              <input type="number" min="1" className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.capacity} onChange={(e) => set('capacity', e.target.value)} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Region</span>
              <input className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.region} onChange={(e) => set('region', e.target.value)} />
            </label>
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Primary City</span>
              <input className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.primary_city} onChange={(e) => set('primary_city', e.target.value)} />
            </label>
          </div>

          <label className="block">
            <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Specialization</span>
            <input className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.specialization} onChange={(e) => set('specialization', e.target.value)} />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Phone</span>
              <input className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            </label>
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Email</span>
              <input type="email" className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.email} onChange={(e) => set('email', e.target.value)} />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Join Date</span>
              <input type="date" className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.join_date} onChange={(e) => set('join_date', e.target.value)} />
            </label>
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Availability</span>
              <select className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.availability_status} onChange={(e) => set('availability_status', e.target.value)}>
                <option value="AVAILABLE">Available</option>
                <option value="ON_FIELD">On Field</option>
                <option value="BUSY">Busy</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-[14px] text-[#7a7a7a] mb-1.5" style={sfProText}>Status</span>
              <select className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={form.status} onChange={(e) => set('status', e.target.value)}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>
        </form>

        <div className="flex items-center justify-end gap-3 px-[24px] py-[20px]" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <button type="button" onClick={onClose} disabled={saving} className={btnGhostCls} style={{ ...sfProText, border: '1px solid #ef9121' }}>Cancel</button>
          <button type="submit" disabled={saving} onClick={handleSubmit} className={btnPrimaryCls} style={sfProText}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

function NotesTab({ hunterId, notes, reload, toast }) {
  const [text, setText]     = useState('')
  const [noteType, setNoteType] = useState('GENERAL')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!text.trim()) return
    setSaving(true)
    try { await addNote({ entity_type:'HUNTER', entity_id: hunterId, note_text: text, note_type: noteType }); setText(''); reload(); toast('Note added') }
    catch { toast('Failed to add note', 'error') }
    finally { setSaving(false) }
  }
  return (
    <div>
      <div className="bg-[#f5f5f7] rounded-[11px] p-[16px] mb-4" style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}>
        <select className={`${formCtrlCls} w-40 mb-2.5`} style={{ ...formCtrlBorder, ...sfProText }} value={noteType} onChange={e => setNoteType(e.target.value)}>
          <option value="GENERAL">General</option><option value="COACHING">Coaching</option>
          <option value="ESCALATION">Escalation</option><option value="REVIEW">Review</option>
        </select>
        <textarea className={`${formCtrlCls} resize-y min-h-[80px]`} style={{ ...formCtrlBorder, ...sfProText }} placeholder="Add a manager note…" rows={3} value={text} onChange={e => setText(e.target.value)} />
        <div className="mt-2.5 flex justify-end"><button className={btnPrimaryCls} style={sfProText} onClick={save} disabled={!text.trim()||saving}>{saving?'Saving…':'Add Note'}</button></div>
      </div>
      {notes.length===0
        ? <div className="text-center py-8 text-txt-muted text-sm">No manager notes yet</div>
        : notes.map(n => (
          <div key={n.note_id} className="px-4 py-3.5 mb-2.5 rounded-[11px] bg-white"
               style={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderLeft:`4px solid ${NOTE_TYPE_COLOR[n.note_type]||'#a3a3a3'}` }}>
            <div className="flex justify-between mb-1.5"><Badge value={n.note_type}/><span className="text-[12px] text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>{timeAgo(n.created_at)} · {n.created_by}</span></div>
            <p className="text-[14px] text-[#1d1d1f] m-0 leading-relaxed tracking-[-0.224px]" style={sfProText}>{n.note_text}</p>
          </div>
        ))
      }
    </div>
  )
}

function ActivityTab({ activities }) {
  const [page, setPage] = useState(1)
  if (!activities?.length) return <div className="text-center py-8 text-txt-muted text-sm">No activity recorded</div>
  const slice = activities.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)
  return (
    <div>
      {slice.map((a,i) => (
        <div key={a.activity_id||i} className="flex gap-3 py-3 border-b border-border-light">
          <div className="w-8 h-8 rounded-full shrink-0 bg-surface-alt flex items-center justify-center text-sm">{ACTIVITY_ICON[a.action]||'📌'}</div>
          <div className="flex-1">
            <div className="text-[13px] text-txt"><b>{a.entity_type}</b> <span className="font-mono text-xs text-txt-muted">{a.entity_id}</span> — {a.action.replace(/_/g,' ')}{a.new_value&&<span className="text-success ml-1.5">→ {a.new_value}</span>}</div>
            {a.note&&<div className="text-xs text-txt-muted italic mt-0.5">"{a.note}"</div>}
          </div>
          <span className="text-[11px] text-txt-faint whitespace-nowrap">{timeAgo(a.timestamp)}</span>
        </div>
      ))}
      <Paginator total={activities.length} page={page} setPage={setPage}/>
    </div>
  )
}

function LeadsTab({ leads }) {
  const [page, setPage] = useState(1)
  if (!leads?.length) return <div className="text-center py-8 text-txt-muted text-sm">No leads assigned</div>
  const cutoff7 = new Date(Date.now()-7*86400000)
  const slice = leads.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead><tr><th>Store Name</th><th>City</th><th>Interest</th><th>Est. Value</th><th>Priority</th><th>Stage</th><th>Last Activity</th></tr></thead>
          <tbody>
            {slice.map(l => {
              const stale = l.last_activity_at && new Date(l.last_activity_at)<cutoff7 && ['NEW','QUALIFIED','NEGOTIATION'].includes(l.stage)
              return (
                <tr key={l.lead_id} style={{ background: stale?'rgba(239,68,68,.04)':undefined }}>
                  <td><Link to={`/leads/${l.lead_id}`} className="font-semibold text-txt hover:text-gold transition-colors">{l.store_name}</Link></td>
                  <td className="text-xs text-txt-muted">{l.city}</td>
                  <td>{l.interest_category}</td>
                  <td className="font-semibold text-gold">{l.estimated_order_value?formatINR(l.estimated_order_value):'—'}</td>
                  <td><Badge value={l.priority}/></td>
                  <td><Badge value={l.stage}/></td>
                  <td className="text-xs" style={{ color: stale?'#ef4444':'#c8c8c8' }}>{l.last_activity_at?`${daysAgo(l.last_activity_at)}d ago${stale?' 🔴':''}` :'—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Paginator total={leads.length} page={page} setPage={setPage}/>
    </div>
  )
}

function OrdersTab({ orders }) {
  const [page, setPage] = useState(1)
  if (!orders?.length) return <div className="text-center py-8 text-txt-muted text-sm">No orders placed yet</div>
  const slice = orders.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE)
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead><tr><th>SO#</th><th>Store</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {slice.map(o => (
              <tr key={o.so_id}>
                <td><Link to={`/orders/${o.so_id}`} className="font-mono text-xs text-info font-semibold hover:underline">{o.so_id}</Link></td>
                <td className="font-medium">{o.party_name||o.customer_id}</td>
                <td><Badge value={o.order_type}/></td>
                <td className="font-bold text-gold">{formatINR(o.total_amount)}</td>
                <td><Badge value={o.derived_status||o.status}/></td>
                <td className="text-xs text-txt-faint">{fmtDate(o.order_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginator total={orders.length} page={page} setPage={setPage}/>
    </div>
  )
}

function PerformanceTab({ hunter, stats, leads, orders }) {
  const stageCounts={}; leads.forEach(l => { stageCounts[l.stage]=(stageCounts[l.stage]||0)+1 })
  const stageData = Object.entries(stageCounts).map(([stage,count])=>({stage,count}))
  const orderCounts={}; orders.forEach(o => { const s=o.derived_status||o.status; orderCounts[s]=(orderCounts[s]||0)+1 })
  const orderData = Object.entries(orderCounts).map(([status,count])=>({status,count}))
  return (
    <div>
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label:'Total Leads',   value:stats?.total_leads??0,                         accent:'#a3a3a3' },
          { label:'Conversions',   value:stats?.converted_leads??0,                      accent:'#10b981', sub:`${stats?.conversion_rate??0}% conv. rate` },
          { label:'Stale Leads',   value:stats?.stale_lead_count??0,                     accent:(stats?.stale_lead_count??0)>0?'#ef4444':'#10b981' },
          { label:'Order Revenue', value:formatINRLakhs(stats?.total_order_value??0),    accent:'#ef9121' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-[18px] px-5 py-4" style={{ border: '1px solid rgba(0, 0, 0, 0.08)', borderLeft:`4px solid ${s.accent}` }}>
            <div className="text-[12px] text-[#7a7a7a] uppercase tracking-[.05em] mb-1" style={sfProText}>{s.label}</div>
            <div className="text-[28px] font-semibold tracking-[0px]" style={{ color:s.accent, ...sfProDisplay }}>{s.value}</div>
            {s.sub&&<div className="text-[14px] text-[#7a7a7a] mt-0.5 tracking-[-0.224px]" style={sfProText}>{s.sub}</div>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        {[
          { title:'Leads by Stage', data:stageData, dataKey:'count', colorKey:'stage', colorMap:STAGE_COLORS, fmt:s=>({NEW:'New',QUALIFIED:'Qual',NEGOTIATION:'Nego',CONVERTED:'Conv',LOST:'Lost'}[s]??s) },
          { title:'Orders by Status', data:orderData, dataKey:'count', colorKey:'status', colorMap:ORDER_STATUS_COLORS, fmt:s=>s.replace('_',' ').split(' ').map(w=>w[0]).join('') },
        ].map(({ title,data,dataKey,colorKey,colorMap,fmt }) => (
          <div key={title} className="bg-white rounded-[18px] p-[24px]" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
            <p className="m-0 mb-3 text-[17px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>{title}</p>
            {data.length===0
              ? <div className="text-center py-5 text-txt-faint text-sm">No data</div>
              : <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={data} barSize={28}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false}/>
                    <XAxis dataKey={colorKey} tick={{fontSize:10,fill:'#a3a3a3'}} tickFormatter={fmt} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fontSize:10,fill:'#a3a3a3'}} axisLine={false} tickLine={false} allowDecimals={false}/>
                    <Tooltip/>
                    <Bar dataKey={dataKey} radius={[4,4,0,0]}>
                      {data.map(e=><Cell key={e[colorKey]} fill={colorMap[e[colorKey]]??'#94a3b8'}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>
        ))}
      </div>
      {/* <div className="bg-[#f5f5f7] rounded-[11px] p-[16px]" style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}>
        <p className="m-0 mb-3 text-[17px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Territory Assignments</p>
        {hunter.assignments?.length
          ? hunter.assignments.map(a => (
            <div key={a.assignment_id} className="flex justify-between items-center px-3 py-2 bg-white rounded-[11px] mb-2" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
              <div className="flex items-center gap-2.5"><Badge value={a.assignment_mode}/><span className="text-[14px] font-medium text-[#1d1d1f] tracking-[-0.224px]" style={sfProText}>{a.entity_type}: {a.entity_id}</span></div>
              <span>{a.is_active!==false ? <span className="text-success text-xs font-semibold">● Active</span> : <span className="text-txt-faint text-xs">Ended {fmtDate(a.effective_to)}</span>}</span>
            </div>
          ))
          : <p className="text-txt-muted text-sm">No territory assignments</p>
        }
      </div> */}
    </div>
  )
}

function TerritoryTab({ territory, hunter }) {
  if (!territory) return <div className="text-center py-8 text-txt-muted text-sm"><MapPin size={32} className="mx-auto mb-2 opacity-30"/><p>No territory linked to region <strong>{hunter.region||'—'}</strong></p></div>
  return (
    <div className="bg-[#f5f5f7] rounded-[18px] p-6 flex items-start gap-5" style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}>
      <div className="w-[52px] h-[52px] rounded-xl shrink-0 flex items-center justify-center" style={{ background:'linear-gradient(135deg,#ef912118,#ef912130)' }}>
        <MapPin size={24} color="#ef9121"/>
      </div>
      <div className="flex-1">
        <h2 className="m-0 mb-1 text-[28px] font-semibold text-[#1d1d1f] tracking-[0px]" style={sfProDisplay}>{territory.name}</h2>
        <div className="flex gap-5 flex-wrap mt-2">
          {territory.city && <div><div className="text-[12px] text-[#7a7a7a] uppercase tracking-[.05em]" style={sfProText}>City</div><div className="text-[17px] font-semibold text-[#1d1d1f] mt-0.5 tracking-[-0.374px]" style={sfProText}>{territory.city}</div></div>}
          {territory.region && <div><div className="text-[12px] text-[#7a7a7a] uppercase tracking-[.05em]" style={sfProText}>Region</div><div className="text-[17px] font-semibold text-[#1d1d1f] mt-0.5 tracking-[-0.374px]" style={sfProText}>{territory.region}</div></div>}
          {territory.territory_id && <div><div className="text-[12px] text-[#7a7a7a] uppercase tracking-[.05em]" style={sfProText}>Territory ID</div><div className="text-[17px] font-semibold font-mono text-[#1d1d1f] mt-0.5 tracking-[-0.374px]" style={sfProText}>{territory.territory_id}</div></div>}
        </div>
      </div>
    </div>
  )
}

function RecentVisitsTab({ visits }) {
  if (!visits?.length) return <div className="text-center py-8 text-txt-muted text-sm">No recent visits recorded</div>
  const VISIT_LABEL = { ASSIGNED:'Lead Assigned', REASSIGNED:'Lead Reassigned', STAGE_CHANGED:'Stage Changed', NOTE_ADDED:'Note Added', CREATED:'Created', APPROVED:'Approved' }
  return (
    <div>
      {visits.map((v,i) => (
        <div key={v.id} className="flex gap-3.5 py-3.5 items-start border-b border-border-light last:border-b-0">
          <div className="w-9 h-9 rounded-full shrink-0 bg-surface-alt flex items-center justify-center text-[15px]">{ACTIVITY_ICON[v.action]||'🏪'}</div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start gap-2">
              <div><span className="font-semibold text-[13px] text-txt">{v.party_name||v.entity_id}</span><span className="text-xs text-txt-muted ml-2">{VISIT_LABEL[v.action]||v.action.replace(/_/g,' ')}</span></div>
              <span className="text-[11px] text-txt-faint whitespace-nowrap shrink-0">{timeAgo(v.timestamp)}</span>
            </div>
            {v.new_value&&<div className="text-xs text-success mt-0.5">Stage: {v.new_value}</div>}
            {v.note&&<div className="text-xs text-txt-muted italic mt-0.5">"{v.note}"</div>}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function HunterDetail() {
  const { hunterId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [hunter, setHunter]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('leads')
  const [showEdit, setShowEdit] = useState(false)

  const load = async () => {
    try { setHunter(await getHunter(hunterId)) }
    catch { toast('Failed to load hunter profile','error') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [hunterId])
  useEffect(() => { document.title = hunter?`${hunter.name} — StackLogix`:'Hunter — StackLogix' }, [hunter])

  if (loading) return <Spinner/>
  if (!hunter) return <div className="text-center py-12 text-txt-muted text-sm">Hunter not found.</div>

  const stats       = hunter.stats || {}
  const initials    = hunter.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()
  const activeLeads = hunter.current_load ?? hunter.cur_leads ?? 0
  const pct         = hunter.capacity>0 ? Math.round((activeLeads/hunter.capacity)*100) : 0
  const loadColor   = pct>=90?'#ef4444':pct>=70?'#f59e0b':'#10b981'

  const tabs = [
    { key:'leads',       label:`Leads (${hunter.leads?.length||0})`,           icon:<Users size={12}/> },
    { key:'orders',      label:`Orders (${hunter.orders?.length||0})`,         icon:<ShoppingCart size={12}/> },
    { key:'territory',   label:'Territory',                                     icon:<MapPin size={12}/> },
    { key:'visits',      label:`Recent Visits (${hunter.recent_visits?.length||0})`, icon:<Activity size={12}/> },
    { key:'performance', label:'Performance',                                   icon:<BarChart2 size={12}/> },
    { key:'activity',    label:'Activity',                                      icon:<Activity size={12}/> },
    { key:'notes',       label:'Manager Notes',                                 icon:<FileText size={12}/> },
  ]

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-[14px] text-[#7a7a7a] mb-3 tracking-[-0.224px]" style={sfProText}>
        <Link to="/" className="hover:text-[#1d1d1f] transition-colors no-underline">Dashboard</Link>
        <ChevronRight size={12}/>
        <Link to="/hunters" className="hover:text-[#1d1d1f] transition-colors no-underline">Hunters</Link>
        <ChevronRight size={12}/>
        <span className="text-[#1d1d1f] font-semibold">{hunter.name}</span>
      </div>
      <button className="flex items-center gap-1.5 px-[16px] py-[8px] mb-[24px] text-[14px] text-[#7a7a7a] hover:text-[#1d1d1f] rounded-[8px] bg-transparent transition-all tracking-[-0.224px]" style={{ ...sfProText, border: '1px solid rgba(0, 0, 0, 0.08)' }} onClick={() => navigate(-1)}>
        <ArrowLeft size={14}/> Back
      </button>

      {showEdit && (
        <EditHunterModal
          hunter={hunter}
          onClose={() => setShowEdit(false)}
          onSaved={load}
          toast={toast}
        />
      )}

      {/* Profile card */}
      <div className="bg-white rounded-[18px] mb-[32px] overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {/* Header */}
        <div className="flex gap-6 px-[32px] py-[32px] flex-wrap items-start">
          <div className="w-[80px] h-[80px] rounded-full shrink-0 flex items-center justify-center text-[28px] font-bold text-white"
               style={{ background:'linear-gradient(135deg,#ef9121,#db8310)' }}>{initials}</div>
          <div className="flex-1 min-w-[200px]">
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <h1 className="text-[34px] font-semibold text-[#1d1d1f] m-0 tracking-[0px] leading-[1.1]" style={sfProDisplay}>{hunter.name}</h1>
              <Badge value={hunter.status}/>
              <button
                className="inline-flex items-center gap-1.5 px-[14px] py-[7px] rounded-full text-[14px] text-[#ef9121] hover:bg-[#fffbf3] transition-colors"
                style={{ ...sfProText, border: '1px solid #ef9121' }}
                onClick={() => setShowEdit(true)}
              >
                <Edit3 size={13} /> Edit
              </button>
            </div>
            <div className="flex gap-6 flex-wrap mt-3">
              {hunter.employee_code&&<span className="text-[14px] text-[#7a7a7a] flex items-center gap-1.5 tracking-[-0.224px]" style={sfProText}><Award size={14}/> {hunter.employee_code}</span>}
              {hunter.assigned_area&&<span className="text-[14px] text-[#7a7a7a] flex items-center gap-1.5 tracking-[-0.224px]" style={sfProText}><MapPin size={14}/> {hunter.assigned_area}</span>}
              {hunter.phone&&<span className="text-[14px] text-[#7a7a7a] flex items-center gap-1.5 tracking-[-0.224px]" style={sfProText}><Phone size={14}/> {hunter.phone}</span>}
            </div>
          </div>
          <div className="text-right min-w-[180px]">
            <div className="text-[12px] text-[#7a7a7a] mb-2 uppercase tracking-[.06em]" style={sfProText}>Lead Capacity</div>
            <div className="text-[40px] font-semibold tracking-[0px] leading-[1.1]" style={{ color:loadColor, ...sfProDisplay }}>{pct}%</div>
            <div className="text-[14px] text-[#7a7a7a] mt-1 tracking-[-0.224px]" style={sfProText}>{activeLeads}/{hunter.capacity} active</div>
            <div className="h-[6px] mt-3 rounded-full overflow-hidden w-[180px] bg-[#f0f0f0]">
              <div className="h-full rounded-full" style={{ width:`${Math.min(pct,100)}%`, background:loadColor }}/>
            </div>
          </div>
        </div>
        {/* Stats strip */}
        <div className="grid grid-cols-4" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.08)' }}>
          {[
            { label:'Total Leads',  value:stats.total_leads??0,                      accent:'#7a7a7a' },
            { label:'Converted',    value:stats.converted_leads??0,                  accent:'#10b981', sub:`${stats.conversion_rate??0}%` },
            { label:'Stale Leads',  value:stats.stale_lead_count??0,                 accent:(stats.stale_lead_count??0)>0?'#ef4444':'#10b981' },
            { label:'Order Revenue',value:formatINRLakhs(stats.total_order_value??0),accent:'#ef9121' },
          ].map((s,i)=>(
            <div key={i} className="px-5 py-5 text-center" style={{ borderRight:i<3?'1px solid rgba(0, 0, 0, 0.08)':'none' }}>
              <div className="text-[12px] text-[#7a7a7a] uppercase tracking-[.05em] mb-2" style={sfProText}>{s.label}</div>
              <div className="text-[28px] font-semibold tracking-[0px]" style={{ color:s.accent, ...sfProDisplay }}>{s.value}</div>
              {s.sub&&<div className="text-[14px] text-[#7a7a7a] mt-1 tracking-[-0.224px]" style={sfProText}>{s.sub} conv. rate</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex mb-[24px] overflow-x-auto" style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {tabs.map(t=><button key={t.key} className={tabBtnCls(activeTab===t.key)} style={sfProText} onClick={()=>setActiveTab(t.key)}>{t.icon}{t.label}</button>)}
      </div>

      {/* Content */}
      <div className="bg-white rounded-[18px] overflow-hidden" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {activeTab==='leads'       && <LeadsTab leads={hunter.leads||[]}/>}
        {activeTab==='orders'      && <OrdersTab orders={hunter.orders||[]}/>}
        {activeTab==='territory'   && <div className="p-6"><TerritoryTab territory={hunter.territory} hunter={hunter}/></div>}
        {activeTab==='visits'      && <div className="p-6"><RecentVisitsTab visits={hunter.recent_visits||[]}/></div>}
        {activeTab==='performance' && <div className="p-6"><PerformanceTab hunter={hunter} stats={stats} leads={hunter.leads||[]} orders={hunter.orders||[]}/></div>}
        {activeTab==='activity'    && <div className="p-6"><ActivityTab activities={hunter.activity_log||[]}/></div>}
        {activeTab==='notes'       && <div className="p-6"><NotesTab hunterId={hunterId} notes={hunter.manager_notes||[]} reload={load} toast={toast}/></div>}
      </div>
    </div>
  )
}

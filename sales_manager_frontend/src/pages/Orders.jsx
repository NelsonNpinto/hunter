import React from 'react'
import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, CheckCircle, XCircle, RotateCcw, ShoppingCart, ExternalLink, Diamond, Coins, Calculator, Search, SlidersHorizontal, X } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { getOrders, getOrder, approveOrder, rejectOrder, reworkOrder, getHunters } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR } from '../utils'

const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—'

const TABS = [
  { label: 'All', value: '' }, { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
  { label: 'Approved', value: 'APPROVED' }, { label: 'Rejected', value: 'REJECTED' },
]

const DATE_BY_TAB = {
  PENDING_APPROVAL: { label: 'Submitted Date', field: 'submitted_at' },
  APPROVED: { label: 'Approved Date', field: 'approved_at' },
  REJECTED: { label: 'Rejected Date', field: 'rejected_at' },
}

/* ── Shared classes ───────────────────────────────────────────── */
const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }
const btnGhostCls  = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent text-[#ef9121] hover:bg-[#fffbf3] transition-all disabled:opacity-50 tracking-[-0.374px]"
const btnGhostBorder = { border: '1px solid #ef9121' }
const btnPrimaryCls= "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all disabled:opacity-50 tracking-[-0.374px]"
const formCtrlCls  = "bg-white text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px]"
const formCtrlBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const formLblCls   = "text-[14px] font-normal text-[#7a7a7a] tracking-[-0.224px]"
const detailLblCls = "text-[12px] text-[#7a7a7a] min-w-[90px] tracking-[-0.12px]"
const detailValCls = "text-[14px] text-[#1d1d1f] font-medium tracking-[-0.224px]"

function DetailRow({ label, val, labelCls = '', valCls = '' }) {
  return (
    <div className="flex gap-2 mb-1 last:mb-0">
      <span className={`${detailLblCls} ${labelCls}`}>{label}</span>
      <span className={`${detailValCls} ${valCls}`}>{val}</span>
    </div>
  )
}

function LineItemCard({ item, index }) {
  const [open, setOpen] = useState(false)
  const { gold_detail, diamond_details, pricing } = item

  return (
    <div className="bg-surface border border-border rounded-lg mb-2 overflow-hidden">
      <div onClick={() => setOpen(o => !o)}
           className="px-4 py-2.5 flex justify-between items-center cursor-pointer select-none border-b border-border/0"
           style={{ background: open ? 'linear-gradient(90deg,#fafafa,#f9f5eb)' : '#f9fafb', borderBottom: open ? '1px solid #e5e7eb' : 'none' }}>
        <div className="flex items-center gap-2">
          <span className="text-txt-faint">{open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
          <span className="font-semibold text-[13px]">{index != null ? `${index+1}. ` : ''}{item.product_name || item.product_id}</span>
          {item.design_code && <span className="text-txt-muted text-xs">{item.design_code}</span>}
        </div>
        <div className="flex gap-3 text-xs items-center">
          {item.variant_sku && <span className="font-mono text-txt-muted text-[11px]">{item.variant_sku}</span>}
          <span className="text-txt-muted">Qty: <b className="text-txt">{item.quantity}</b></span>
          {pricing?.line_total && <span className="font-bold text-gold">{formatINR(pricing.line_total)}</span>}
        </div>
      </div>

      {open && (
        <div className="grid grid-cols-3 gap-px">
          <div className="p-4 bg-gold-subtle">
            <div className="flex items-center gap-1.5 mb-2.5 text-gold-dim font-semibold text-xs uppercase"><Coins size={14} /> Gold Details</div>
            {gold_detail ? (
              <>
                <DetailRow label="Karat" val={gold_detail.gold_kt} />
                <DetailRow label="Gross Wt." val={`${gold_detail.gross_weight_per_unit} gm`} />
                <DetailRow label="Metal Wt." val={`${gold_detail.metal_weight_per_unit} gm`} />
                <DetailRow label="Rate/gm" val={formatINR(gold_detail.gold_rate_per_gm)} />
                <div className="mt-1.5 pt-1.5 border-t border-dashed border-gold">
                  <DetailRow label="Gold Amt" val={formatINR(gold_detail.gold_amount_per_unit)} labelCls="font-semibold" valCls="font-bold" />
                </div>
              </>
            ) : <span className="text-xs text-txt-muted">No gold details</span>}
          </div>
          <div className="p-4 bg-info-bg border-l border-border">
            <div className="flex items-center gap-1.5 mb-2.5 text-info font-semibold text-xs uppercase"><Diamond size={14} /> Diamond Details</div>
            {diamond_details?.length > 0 ? diamond_details.map((d, i) => (
              <div key={i} className="mb-3 last:mb-0">
                <DetailRow label="Desc" val={`${d.shape} ${d.quality}`} />
                <DetailRow label="Pcs / Ct" val={`${d.pieces_per_unit} pcs / ${d.carats_per_unit} ct`} />
                <DetailRow label="Rate/ct" val={formatINR(d.rate_per_carat)} />
                <div className="mt-1.5 pt-1.5 border-t border-dashed border-info/40">
                  <DetailRow label="Dia Amt" val={formatINR(d.diamond_amount_per_unit)} labelCls="font-semibold" valCls="font-bold" />
                </div>
              </div>
            )) : <span className="text-xs text-txt-muted">No diamonds</span>}
          </div>
          <div className="p-4 bg-success-bg border-l border-border">
            <div className="flex items-center gap-1.5 mb-2.5 text-success font-semibold text-xs uppercase"><Calculator size={14} /> Pricing Summary</div>
            {pricing && (
              <>
                <DetailRow label="Gold" val={formatINR(pricing.gold_amount_per_unit)} />
                <DetailRow label="Diamond" val={formatINR(pricing.diamond_amount_per_unit)} />
                <DetailRow label="Making" val={formatINR(pricing.making_charges_per_unit)} />
                <div className="mt-1 pt-1 border-t border-dashed border-success/40">
                  <DetailRow label="Base Price" val={formatINR(pricing.base_price_per_unit)} labelCls="font-semibold" />
                </div>
                <DetailRow label="Margin" val={`${pricing.margin_pct}%`} />
                <DetailRow label="Selling/Unit" val={formatINR(pricing.selling_price_per_unit)} />
                <div className="mt-1.5 pt-1.5 border-t border-success">
                  <DetailRow label="Line Total" val={formatINR(pricing.line_total)} labelCls="font-semibold text-[#047857]" valCls="font-bold text-sm text-[#047857]" />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function OrderDetailPanel({ soId, onAction, actionLoading }) {
  const [order, setOrder]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [remarks, setRemarks] = useState('')

  useEffect(() => { getOrder(soId).then(setOrder).finally(() => setLoading(false)) }, [soId])

  if (loading) return <div className="p-10"><Spinner /></div>
  if (!order)  return <div className="p-5 text-sm text-txt-muted">Failed to load order.</div>

  const canAct = order.derived_status === 'PENDING_APPROVAL'

  return (
    <div className="bg-white rounded-[18px] mt-0.5 overflow-hidden animate-slide-down" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
      {/* Header grid */}
      <div className="px-5 py-4 border-b border-border grid grid-cols-3 gap-4">
        {[
          { title: 'Order Summary', rows: [['SO#', <span className="font-mono">{order.so_id}</span>], ['Date', fmtDate(order.order_date)], ['Type', order.order_type], ...(order.remarks ? [['Remarks', <span className="text-warning">{order.remarks}</span>]] : [])] },
          { title: 'Customer', rows: [['Store', order.customer?.store_name], ['Brand', order.customer?.brand], ['City', order.customer?.city]] },
          { title: 'Hunter', rows: [['Name', order.hunter?.name], ['Area', order.hunter?.area], ['Order Total', <span className="text-[16px] font-bold text-gold-dim">{formatINR(order.total_amount)}</span>]] },
        ].map(({ title, rows }) => (
          <div key={title}>
            <p className="text-[11px] font-semibold text-txt-muted uppercase tracking-[.06em] mb-2">{title}</p>
            {rows.map(([label, val]) => <DetailRow key={label} label={label} val={val} />)}
          </div>
        ))}
      </div>

      {/* Rejection banner */}
      {order.derived_status === 'REJECTED' && order.rejection_reason && (
        <div className="px-5 py-2.5 border-b border-[#fecaca] bg-[#fef2f2] flex items-start gap-2">
          <span className="text-[15px] shrink-0">🚫</span>
          <div>
            <span className="text-[11px] font-bold text-[#dc2626] uppercase tracking-[.05em]">Rejection Reason</span>
            <p className="mt-0.5 text-[13px] text-[#7f1d1d]">{order.rejection_reason}</p>
          </div>
        </div>
      )}

      {/* Line items */}
      <div className="p-5">
        <p className="text-xs font-semibold text-txt mb-4">Line Items ({order.line_items?.length || 0})</p>
        {order.line_items?.map((item, idx) => <LineItemCard key={idx} item={item} index={idx} />)}
      </div>

      {/* Action area */}
      {canAct && (
        <div className="px-5 pb-5 flex gap-4">
          <textarea className={`${formCtrlCls} flex-1 resize-y min-h-[64px]`} rows={2}
            placeholder="Add manager remarks (required for Reject / Send Back)…"
            value={remarks} onChange={e => setRemarks(e.target.value)} />
          <div className="flex flex-col gap-2 justify-center">
            <button className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-sm text-sm font-medium text-white border-none transition-all disabled:opacity-50 bg-gold hover:bg-gold-dim"
              onClick={() => onAction('approve', order.so_id, remarks)} disabled={actionLoading}>
              <CheckCircle size={14} /> Approve Order
            </button>
            <div className="flex gap-2">
              <button className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm text-sm font-medium text-white bg-danger border-none transition-all disabled:opacity-50 hover:brightness-90"
                onClick={() => onAction('reject', order.so_id, remarks)} disabled={actionLoading || !remarks.trim()}>
                <XCircle size={14} /> Reject
              </button>
              <button className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-sm text-sm font-medium text-white bg-warning border-none transition-all disabled:opacity-50 hover:brightness-90"
                onClick={() => onAction('sendback', order.so_id, remarks)} disabled={actionLoading || !remarks.trim()}>
                <RotateCcw size={14} /> Rework
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const PAGE_SIZE = 50

export default function Orders() {
  const toast = useToast()
  const [orders, setOrders]         = useState([])
  const [total, setTotal]           = useState(0)
  const [page, setPage]             = useState(1)
  const [loading, setLoading]       = useState(true)
  const [activeTab, setActiveTab]   = useState('')
  const [expanded, setExpanded]     = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [hunters, setHunters]       = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters]       = useState({ hunterId:'', search:'', dateFrom:'', dateTo:'' })
  const [appliedFilters, setAppliedFilters] = useState({ hunterId:'', search:'', dateFrom:'', dateTo:'' })

  useEffect(() => { getHunters().then(h => setHunters(Array.isArray(h) ? h : (h?.items ?? []))) }, [])

  const hasActiveFilters = appliedFilters.hunterId || appliedFilters.search || appliedFilters.dateFrom || appliedFilters.dateTo

  const load = useCallback(async (pg = page, af = appliedFilters) => {
    setLoading(true)
    try {
      const params = { page: pg, limit: PAGE_SIZE,
        ...(activeTab ? { derived_status: activeTab } : {}),
        ...(af.hunterId ? { hunter_id: af.hunterId } : {}),
        ...(af.search   ? { search: af.search }       : {}),
        ...(af.dateFrom ? { date_from: af.dateFrom }  : {}),
        ...(af.dateTo   ? { date_to: af.dateTo }      : {}),
      }
      const data = await getOrders(params)
      if (data?.items) { setOrders(data.items); setTotal(data.total) }
      else { setOrders(Array.isArray(data) ? data : []); setTotal(Array.isArray(data) ? data.length : 0) }
    } catch { toast('Failed to load orders', 'error') }
    finally { setLoading(false) }
  }, [activeTab, page, appliedFilters])

  useEffect(() => { setPage(1) }, [activeTab, appliedFilters])
  useEffect(() => { load(page) }, [load])

  const applyFilters = () => { setAppliedFilters({ ...filters }); setPage(1); setExpanded(null) }
  const clearFilters = () => { const e = {hunterId:'',search:'',dateFrom:'',dateTo:''}; setFilters(e); setAppliedFilters(e); setPage(1); setExpanded(null) }

  const handleAction = async (action, orderId, remarks) => {
    setActionLoading(true)
    try {
      const fn = action==='approve' ? approveOrder : action==='reject' ? rejectOrder : reworkOrder
      const body = action==='approve' ? { decision_reason: remarks } : { rejection_reason: remarks, remarks }
      await fn(orderId, body)
      toast({ approve:'Order approved ✓', reject:'Order rejected', sendback:'Order sent back for rework' }[action])
      setExpanded(null); load()
    } catch (e) { toast(e.response?.data?.detail ?? 'Action failed', 'error') }
    finally { setActionLoading(false) }
  }

  const tabBtnCls = (active) => `px-[16px] py-[8px] rounded-[8px] border-none cursor-pointer text-[14px] font-normal transition-all whitespace-nowrap tracking-[-0.224px] ${active ? 'bg-white text-[#1d1d1f]' : 'bg-transparent text-[#7a7a7a]'}`
  const tabBtnBorder = (active) => active ? { border: '1px solid rgba(0, 0, 0, 0.08)' } : {}
  const filterChipCls = "bg-warning-bg text-warning px-2 py-px rounded-full text-xs"
  const dateConfig = DATE_BY_TAB[activeTab] || { label: 'Order Date', field: 'order_date' }

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]" style={sfProDisplay}>Order Approvals</h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>Review and approve sales orders with full gold &amp; diamond breakdown</p>
        </div>
      </div>

      {/* Tabs + filter toggle */}
      <div className="flex justify-between items-center flex-wrap gap-2 mb-0">
        <div className="flex gap-1 bg-[#f5f5f7] rounded-[11px] p-1" style={{ border: '1px solid rgba(0, 0, 0, 0.06)' }}>
          {TABS.map(t => (
            <button key={t.value} className={tabBtnCls(activeTab===t.value)} style={{ ...tabBtnBorder(activeTab===t.value), ...sfProText }}
              onClick={() => { setActiveTab(t.value); setExpanded(null) }}>{t.label}</button>
          ))}
        </div>
        <button
          className={`${btnGhostCls} relative ${hasActiveFilters ? 'text-[#ef9121] font-semibold' : ''}`}
          style={{ ...btnGhostBorder, ...sfProText }}
          onClick={() => setShowFilters(f => !f)}>
          <SlidersHorizontal size={14} /> Filters
          {hasActiveFilters && <span className="absolute top-0.5 right-0.5 w-[7px] h-[7px] rounded-full bg-[#ef9121]" />}
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="bg-white rounded-[18px] p-[24px] mt-3 mb-1" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3 items-end">
            <div className="flex flex-col gap-1.5">
              <label className={formLblCls} style={sfProText}>SO# / Order ID</label>
              <div className="relative">
                <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-[#7a7a7a]" />
                <input className={`${formCtrlCls} pl-7`} style={{ ...formCtrlBorder, ...sfProText }} placeholder="Search SO#…"
                  value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
                  onKeyDown={e => e.key==='Enter' && applyFilters()} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={formLblCls} style={sfProText}>Hunter</label>
              <select className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={filters.hunterId} onChange={e => setFilters(f => ({ ...f, hunterId: e.target.value }))}>
                <option value="">All Hunters</option>
                {hunters.map(h => <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={formLblCls} style={sfProText}>Order Date From</label>
              <input type="date" className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className={formLblCls} style={sfProText}>Order Date To</label>
              <input type="date" className={formCtrlCls} style={{ ...formCtrlBorder, ...sfProText }} value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} />
            </div>
            <div className="flex gap-2">
              <button className={`${btnPrimaryCls} flex-1 justify-center`} style={sfProText} onClick={applyFilters}>Apply</button>
              {hasActiveFilters && <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} onClick={clearFilters} title="Clear filters"><X size={14} /></button>}
            </div>
          </div>
          {hasActiveFilters && (
            <div className="mt-2.5 text-xs text-txt-muted flex gap-2 flex-wrap">
              Active filters:
              {appliedFilters.search   && <span className={filterChipCls}>SO# "{appliedFilters.search}"</span>}
              {appliedFilters.hunterId && <span className={filterChipCls}>Hunter: {hunters.find(h => h.hunter_id===appliedFilters.hunterId)?.name ?? appliedFilters.hunterId}</span>}
              {appliedFilters.dateFrom && <span className={filterChipCls}>From {appliedFilters.dateFrom}</span>}
              {appliedFilters.dateTo   && <span className={filterChipCls}>To {appliedFilters.dateTo}</span>}
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && total > PAGE_SIZE && (
        <div className="flex items-center gap-3 mb-[24px] justify-end">
          <span className="text-[14px] text-[#7a7a7a] tracking-[-0.224px]" style={sfProText}>{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,total)} of {total}</span>
          <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} disabled={page===1} onClick={() => { setPage(p=>p-1); load(page-1) }}>← Prev</button>
          <button className={btnGhostCls} style={{ ...btnGhostBorder, ...sfProText }} disabled={page*PAGE_SIZE>=total} onClick={() => { setPage(p=>p+1); load(page+1) }}>Next →</button>
        </div>
      )}

      <div className="bg-white rounded-[18px] overflow-hidden mt-3" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            {orders.length === 0 ? (
              <div className="text-center py-12 px-5 text-txt-muted">
                <ShoppingCart size={40} className="opacity-30 mx-auto mb-3" />
                <p className="text-sm">No orders found</p>
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="w-8"></th>
                    <th>SO#</th><th>Store Name</th><th>Hunter</th><th>Order Type</th>
                    <th>Total Amount (₹)</th><th>Status</th><th>{dateConfig.label}</th><th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order, idx) => (
                    <React.Fragment key={order.so_id}>
                      <tr className="cursor-pointer" onClick={() => setExpanded(p => p===order.so_id ? null : order.so_id)}>
                        <td className="text-txt-muted">{expanded===order.so_id ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</td>
                        <td><span className="font-mono text-xs font-semibold text-txt">{order.so_id}</span></td>
                        <td>
                          {order.hunter_id
                            ? <Link to={`/customers/${order.party_id}`} onClick={e=>e.stopPropagation()} className="text-info text-[13px] hover:underline">{order.party_name}</Link>
                            : <span className="text-txt-muted">—</span>}
                        </td>
                        <td>
                          {order.hunter_id
                            ? <Link to={`/hunters/${order.hunter_id}`} onClick={e=>e.stopPropagation()} className="text-info text-[13px] hover:underline">{order.hunter_name}</Link>
                            : <span className="text-txt-muted">—</span>}
                        </td>
                        <td><Badge value={order.order_type} /></td>
                        <td className="font-bold text-gold">{formatINR(order.total_amount)}</td>
                        <td><Badge value={order.derived_status} /></td>
                        <td className="text-txt-muted text-xs">{fmtDate(order[dateConfig.field])}</td>
                        <td onClick={e => e.stopPropagation()}>
                          <Link to={`/orders/${order.so_id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-border rounded-sm text-txt-muted hover:bg-surface-alt transition-colors">
                            <ExternalLink size={11}/> View
                          </Link>
                        </td>
                      </tr>
                      {expanded === order.so_id && (
                        <tr key={`${order.so_id}-detail`}>
                          <td colSpan={10} className="px-4 pb-3 bg-app">
                            <OrderDetailPanel soId={order.so_id} onAction={handleAction} actionLoading={actionLoading} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

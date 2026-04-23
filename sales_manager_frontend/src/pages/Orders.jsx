import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, CheckCircle, XCircle, RotateCcw, ShoppingCart, ExternalLink, Diamond, Coins, Calculator, Search, SlidersHorizontal, X } from 'lucide-react'
import { getOrders, getOrder, approveOrder, rejectOrder, reworkOrder, getHunters } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR } from '../utils'

const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

const TABS = [
  { label: 'All', value: '' },
  { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Rejected', value: 'REJECTED' },
]

/* ── Line Item Component ────────────────────────────────────────── */
function LineItemCard({ item, index }) {
  const [open, setOpen] = useState(false)
  const { gold_detail, diamond_details, pricing } = item

  return (
    <div style={{ background: '#fff', border: '1px solid var(--color-border)', borderRadius: 8, marginBottom: 8, overflow: 'hidden' }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{ padding: '10px 16px', background: open ? 'linear-gradient(90deg,#fafafa,#f9f5eb)' : 'var(--color-surface-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none', borderBottom: open ? '1px solid var(--color-border)' : 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#9ca3af', lineHeight: 0 }}>{open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</span>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{index != null ? `${index + 1}. ` : ''}{item.product_name || item.product_id}</span>
          {item.design_code && <span style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{item.design_code}</span>}
        </div>
        <div style={{ display: 'flex', gap: 12, fontSize: 12, alignItems: 'center' }}>
          {item.variant_sku && <span style={{ fontFamily: 'monospace', color: 'var(--color-text-muted)', fontSize: 11 }}>{item.variant_sku}</span>}
          <span style={{ color: 'var(--color-text-muted)' }}>Qty: <b style={{ color: '#1f2937' }}>{item.quantity}</b></span>
          {pricing?.line_total && <span style={{ fontWeight: 700, color: '#D4AF37' }}>{formatINR(pricing.line_total)}</span>}
        </div>
      </div>

      {open && (
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)', gap: 1 }}>
        {/* Gold Details */}
        <div style={{ padding: 16, background: 'rgba(212,175,55,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, color: '#B8860B', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>
            <Coins size={14} /> Gold Details
          </div>
          {gold_detail ? (
            <>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Karat</span><span className="detail-val">{gold_detail.gold_kt}</span></div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Gross Wt.</span><span className="detail-val">{gold_detail.gross_weight_per_unit} gm</span></div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Metal Wt.</span><span className="detail-val">{gold_detail.metal_weight_per_unit} gm</span></div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Rate/gm</span><span className="detail-val">{formatINR(gold_detail.gold_rate_per_gm)}</span></div>
              <div className="detail-row" style={{ marginTop: 6, paddingTop: 6, borderTop: '1px dashed #D4AF37' }}>
                <span className="detail-label" style={{minWidth: 90, fontWeight: 600}}>Gold Amt</span>
                <span className="detail-val" style={{fontWeight: 700}}>{formatINR(gold_detail.gold_amount_per_unit)}</span>
              </div>
            </>
          ) : <span style={{fontSize: 12, color: 'var(--color-text-muted)'}}>No gold details</span>}
        </div>

        {/* Diamond Details */}
        <div style={{ padding: 16, background: 'rgba(59,130,246,0.04)', borderLeft: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, color: '#3b82f6', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>
            <Diamond size={14} /> Diamond Details
          </div>
          {diamond_details && diamond_details.length > 0 ? (
            diamond_details.map((d, i) => (
              <div key={i} style={{ marginBottom: i < diamond_details.length -1 ? 12 : 0 }}>
                <div className="detail-row"><span className="detail-label" style={{minWidth: 70}}>Desc</span><span className="detail-val">{d.shape} {d.quality}</span></div>
                <div className="detail-row"><span className="detail-label" style={{minWidth: 70}}>Pcs / Ct</span><span className="detail-val">{d.pieces_per_unit} pcs / {d.carats_per_unit} ct</span></div>
                <div className="detail-row"><span className="detail-label" style={{minWidth: 70}}>Rate/ct</span><span className="detail-val">{formatINR(d.rate_per_carat)}</span></div>
                <div className="detail-row" style={{ marginTop: 6, paddingTop: 6, borderTop: '1px dashed #60a5fa' }}>
                  <span className="detail-label" style={{minWidth: 70, fontWeight: 600}}>Dia Amt</span>
                  <span className="detail-val" style={{fontWeight: 700}}>{formatINR(d.diamond_amount_per_unit)}</span>
                </div>
              </div>
            ))
          ) : <span style={{fontSize: 12, color: 'var(--color-text-muted)'}}>No diamonds</span>}
        </div>

        {/* Pricing Summary */}
        <div style={{ padding: 16, background: 'rgba(16,185,129,0.04)', borderLeft: '1px solid var(--color-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, color: '#10b981', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>
            <Calculator size={14} /> Pricing Summary
          </div>
          {pricing && (
            <>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Gold</span><span className="detail-val">{formatINR(pricing.gold_amount_per_unit)}</span></div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Diamond</span><span className="detail-val">{formatINR(pricing.diamond_amount_per_unit)}</span></div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Making</span><span className="detail-val">{formatINR(pricing.making_charges_per_unit)}</span></div>
              <div className="detail-row" style={{ marginTop: 4, paddingTop: 4, borderTop: '1px dashed #a7f3d0' }}>
                <span className="detail-label" style={{minWidth: 90, fontWeight: 600}}>Base Price</span>
                <span className="detail-val">{formatINR(pricing.base_price_per_unit)}</span>
              </div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Margin</span><span className="detail-val">{pricing.margin_pct}%</span></div>
              <div className="detail-row"><span className="detail-label" style={{minWidth: 90}}>Selling/Unit</span><span className="detail-val">{formatINR(pricing.selling_price_per_unit)}</span></div>
              <div className="detail-row" style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid #10b981' }}>
                <span className="detail-label" style={{minWidth: 90, fontWeight: 600, color: '#047857'}}>Line Total</span>
                <span className="detail-val" style={{fontWeight: 700, fontSize: 14, color: '#047857'}}>{formatINR(pricing.line_total)}</span>
              </div>
            </>
          )}
        </div>
      </div>
      )}
    </div>
  )
}

/* ── Expanded detail panel ──────────────────────────────────── */
function OrderDetail({ soId, onAction, actionLoading }) {
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [remarks, setRemarks] = useState('')

  useEffect(() => {
    getOrder(soId)
      .then(setOrder)
      .finally(() => setLoading(false))
  }, [soId])

  if (loading) return <div style={{padding: 40}}><Spinner /></div>
  if (!order) return <div style={{padding: 20}}>Failed to load order.</div>

  const canAct = order.derived_status === 'PENDING_APPROVAL'

  return (
    <div className="detail-panel">
      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)', gap: 16 }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Order Summary</p>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>SO#</span><span className="detail-val" style={{ fontFamily: 'monospace' }}>{order.so_id}</span></div>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Date</span><span className="detail-val">{fmtDate(order.order_date)}</span></div>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Type</span><span className="detail-val">{order.order_type}</span></div>
          {order.remarks && <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Remarks</span><span className="detail-val" style={{ color: 'var(--color-warning)' }}>{order.remarks}</span></div>}
        </div>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Customer</p>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Store</span><span className="detail-val">{order.customer?.store_name}</span></div>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Brand</span><span className="detail-val">{order.customer?.brand}</span></div>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>City</span><span className="detail-val">{order.customer?.city}</span></div>
        </div>
        <div>
          <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 8 }}>Hunter</p>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Name</span><span className="detail-val">{order.hunter?.name}</span></div>
          <div className="detail-row"><span className="detail-label" style={{minWidth: 80}}>Area</span><span className="detail-val">{order.hunter?.area}</span></div>
          <div className="detail-row" style={{ marginTop: 8 }}>
            <span className="detail-label" style={{minWidth: 80}}>Order Total</span>
            <span className="detail-val" style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-primary-dim)' }}>{formatINR(order.total_amount)}</span>
          </div>
        </div>
      </div>

      {/* Rejection reason banner */}
      {order.derived_status === 'REJECTED' && order.rejection_reason && (
        <div style={{
          margin: '0', padding: '10px 20px',
          background: '#fef2f2', borderBottom: '1px solid #fecaca',
          display: 'flex', alignItems: 'flex-start', gap: 8,
        }}>
          <span style={{ fontSize: 15, flexShrink: 0 }}>🚫</span>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '.05em' }}>Rejection Reason</span>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#7f1d1d' }}>{order.rejection_reason}</p>
          </div>
        </div>
      )}

      {/* Line Items */}
      <div style={{ padding: '20px' }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text)', marginBottom: 16 }}>Line Items ({order.line_items?.length || 0})</p>
        
        {order.line_items?.map((item, idx) => (
          <LineItemCard key={idx} item={item} index={idx} />
        ))}
      </div>

      {/* Action area */}
      {canAct && (
        <div style={{ padding: '0 20px 20px', display: 'flex', gap: 16 }}>
          <div className="form-group" style={{ flex: 1 }}>
            <textarea
              className="form-control"
              placeholder="Add manager remarks (required for Reject / Send Back)…"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              rows={2}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
            <button
               className="btn btn-success"
               style={{ background: '#D4AF37', borderColor: '#D4AF37', color: '#fff', width: '100%', justifyContent: 'center' }}
               onClick={() => onAction('approve', order.so_id, remarks)}
               disabled={actionLoading}
            >
              <CheckCircle size={14} /> Approve Order
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-danger" style={{flex: 1, justifyContent: 'center'}}
                onClick={() => onAction('reject', order.so_id, remarks)}
                disabled={actionLoading || !remarks.trim()}
              >
                <XCircle size={14} /> Reject
              </button>
              <button
                  className="btn btn-warning" style={{flex: 1, justifyContent: 'center'}}
                  onClick={() => onAction('sendback', order.so_id, remarks)}
                  disabled={actionLoading || !remarks.trim()}
                >
                  <RotateCcw size={14} /> Rework
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Main Orders Page ───────────────────────────────────────── */
const PAGE_SIZE = 50

export default function Orders({ toast }) {
  const [orders, setOrders]     = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [loading, setLoading]   = useState(true)
  const [activeTab, setActiveTab] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [hunters, setHunters]   = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters]   = useState({ hunterId: '', search: '', dateFrom: '', dateTo: '' })
  const [appliedFilters, setAppliedFilters] = useState({ hunterId: '', search: '', dateFrom: '', dateTo: '' })

  useEffect(() => {
    getHunters().then(h => setHunters(Array.isArray(h) ? h : (h?.items ?? [])))
  }, [])

  const hasActiveFilters = appliedFilters.hunterId || appliedFilters.search || appliedFilters.dateFrom || appliedFilters.dateTo

  const load = useCallback(async (pg = page, af = appliedFilters) => {
    setLoading(true)
    try {
      const params = {
        page: pg, limit: PAGE_SIZE,
        ...(activeTab     ? { derived_status: activeTab }  : {}),
        ...(af.hunterId   ? { hunter_id: af.hunterId }     : {}),
        ...(af.search     ? { search: af.search }          : {}),
        ...(af.dateFrom   ? { date_from: af.dateFrom }     : {}),
        ...(af.dateTo     ? { date_to: af.dateTo }         : {}),
      }
      const data = await getOrders(params)
      if (data && data.items) {
        setOrders(data.items)
        setTotal(data.total)
      } else {
        setOrders(Array.isArray(data) ? data : [])
        setTotal(Array.isArray(data) ? data.length : 0)
      }
    } catch { toast('Failed to load orders', 'error') }
    finally { setLoading(false) }
  }, [activeTab, page, appliedFilters])

  useEffect(() => { setPage(1) }, [activeTab, appliedFilters])
  useEffect(() => { load(page) }, [load])

  const applyFilters = () => { setAppliedFilters({ ...filters }); setPage(1); setExpanded(null) }
  const clearFilters = () => {
    const empty = { hunterId: '', search: '', dateFrom: '', dateTo: '' }
    setFilters(empty); setAppliedFilters(empty); setPage(1); setExpanded(null)
  }

  const goToPage = (p) => { setPage(p); load(p) }

  const handleAction = async (action, orderId, remarks) => {
    setActionLoading(true)
    try {
      let fn;
      if (action === 'approve') fn = approveOrder;
      else if (action === 'reject') fn = rejectOrder;
      else fn = reworkOrder;

      const body = action === 'approve'
        ? { decision_reason: remarks }
        : { rejection_reason: remarks, remarks }
      await fn(orderId, body)
      const msgs = { approve: 'Order approved ✓', reject: 'Order rejected', sendback: 'Order sent back for rework' }
      toast(msgs[action])
      setExpanded(null)
      load()
    } catch (e) {
      toast(e.response?.data?.detail ?? 'Action failed', 'error')
    } finally { setActionLoading(false) }
  }

  const toggleExpanded = (id, status) => {
    setExpanded(prev => prev === id ? null : id)
  }

  return (
    <div>
      <div className="page-header">
        <h1>Order Approvals</h1>
        <p>Review and approve sales orders with full gold & diamond breakdown</p>
      </div>

      {/* Tabs + filter toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="tab-bar" style={{ marginBottom: 0 }}>
          {TABS.map(t => (
            <button
              key={t.value}
              className={`tab-btn${activeTab === t.value ? ' active' : ''}`}
              onClick={() => { setActiveTab(t.value); setExpanded(null) }}
            >{t.label}</button>
          ))}
        </div>
        <button
          className={`btn btn-ghost btn-sm`}
          style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative',
            ...(hasActiveFilters ? { color: '#D4AF37', fontWeight: 700 } : {})
          }}
          onClick={() => setShowFilters(f => !f)}
        >
          <SlidersHorizontal size={14} />
          Filters
          {hasActiveFilters && (
            <span style={{ position: 'absolute', top: 2, right: 2, width: 7, height: 7, borderRadius: '50%', background: '#D4AF37' }} />
          )}
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="card" style={{ padding: '16px 20px', marginTop: 12, marginBottom: 4 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, alignItems: 'flex-end' }}>
            {/* SO# search */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">SO# / Order ID</label>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                <input className="form-control" style={{ paddingLeft: 28 }}
                  placeholder="Search SO#…"
                  value={filters.search}
                  onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && applyFilters()}
                />
              </div>
            </div>
            {/* Hunter */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Hunter</label>
              <select className="form-control"
                value={filters.hunterId}
                onChange={e => setFilters(f => ({ ...f, hunterId: e.target.value }))}
              >
                <option value="">All Hunters</option>
                {hunters.map(h => (
                  <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
                ))}
              </select>
            </div>
            {/* Date From */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Order Date From</label>
              <input type="date" className="form-control"
                value={filters.dateFrom}
                onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))}
              />
            </div>
            {/* Date To */}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Order Date To</label>
              <input type="date" className="form-control"
                value={filters.dateTo}
                onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))}
              />
            </div>
            {/* Actions */}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" style={{ background: '#D4AF37', borderColor: '#D4AF37', flex: 1 }}
                onClick={applyFilters}>
                Apply
              </button>
              {hasActiveFilters && (
                <button className="btn btn-ghost" onClick={clearFilters} title="Clear filters">
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
          {hasActiveFilters && (
            <div style={{ marginTop: 10, fontSize: 12, color: '#6b7280', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              Active filters:
              {appliedFilters.search  && <span style={{ background: '#fef3c7', color: '#92400e', padding: '1px 8px', borderRadius: 10 }}>SO# "{appliedFilters.search}"</span>}
              {appliedFilters.hunterId && <span style={{ background: '#fef3c7', color: '#92400e', padding: '1px 8px', borderRadius: 10 }}>Hunter: {hunters.find(h => h.hunter_id === appliedFilters.hunterId)?.name ?? appliedFilters.hunterId}</span>}
              {appliedFilters.dateFrom && <span style={{ background: '#fef3c7', color: '#92400e', padding: '1px 8px', borderRadius: 10 }}>From {appliedFilters.dateFrom}</span>}
              {appliedFilters.dateTo   && <span style={{ background: '#fef3c7', color: '#92400e', padding: '1px 8px', borderRadius: 10 }}>To {appliedFilters.dateTo}</span>}
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => goToPage(page - 1)}>← Prev</button>
          <button className="btn btn-ghost btn-sm" disabled={page * PAGE_SIZE >= total} onClick={() => goToPage(page + 1)}>Next →</button>
        </div>
      )}

      <div className="card">
        {loading ? <Spinner /> : (
          <div className="table-wrap">
            {orders.length === 0 ? (
              <div className="empty-state">
                <ShoppingCart size={40} />
                <p>No orders found</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>SO#</th>
                    <th>Store Name</th>
                    <th>Hunter</th>
                    <th>Order Type</th>
                    <th>Total Amount (₹)</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => (
                    <>
                      <tr
                        key={order.so_id}
                        className="clickable"
                        onClick={() => toggleExpanded(order.so_id, order.status)}
                      >
                        <td style={{ width: 32, color: 'var(--color-text-muted)' }}>
                          {expanded === order.so_id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#1f2937' }}>
                            {order.so_id}
                          </span>
                        </td>
                        <td>
                          {order.hunter_id ? (
                            <Link to={`/customers/${order.party_id}`}
                              style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 13 }}
                              onClick={e => e.stopPropagation()}>
                              {order.party_name}
                            </Link>
                          ) : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                        </td>
                        <td>
                          {order.hunter_id ? (
                            <Link to={`/hunters/${order.hunter_id}`}
                              style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 13 }}
                              onClick={e => e.stopPropagation()}>
                              {order.hunter_name}
                            </Link>
                          ) : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                        </td>
                        <td><Badge value={order.order_type} /></td>
                        <td style={{ fontWeight: 700, color: '#D4AF37' }}>{formatINR(order.total_amount)}</td>
                        <td><Badge value={order.derived_status} /></td>
                        <td style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>{fmtDate(order.order_date)}</td>
                        <td onClick={e => e.stopPropagation()}>
                          <Link to={`/orders/${order.so_id}`}
                            className="btn btn-ghost btn-sm"
                            style={{ fontSize: 11, padding: '3px 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <ExternalLink size={11} /> View
                          </Link>
                        </td>
                      </tr>
                      {expanded === order.so_id && (
                        <tr key={`${order.so_id}-detail`}>
                          <td colSpan={10} style={{ padding: '0 16px 12px', background: 'var(--color-bg)' }}>
                            <OrderDetail
                              soId={order.so_id}
                              onAction={handleAction}
                              actionLoading={actionLoading}
                            />
                          </td>
                        </tr>
                      )}
                    </>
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

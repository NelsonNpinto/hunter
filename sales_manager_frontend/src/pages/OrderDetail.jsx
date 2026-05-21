import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, ChevronRight, ChevronDown, ChevronUp, CheckCircle, XCircle, RotateCcw,
  Coins, Diamond, Calculator, Package, Clock, User
} from 'lucide-react'
import { getOrder, getOrderActivity, approveOrder, rejectOrder, reworkOrder, getNotes, addNote } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, fmtDate, timeAgo } from '../utils'
import { useToast } from '../components/common/Toast'
import OrderReviewFlags from './orders/components/OrderReviewFlags'


const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

/* ── Confirm Dialog ──────────────────────────────────────────────────────────── */
function ConfirmDialog({ title, message, onConfirm, onCancel, variant = 'danger' }) {
  return (
    <div className="fixed inset-0 bg-black/65 flex items-center justify-center z-[100] p-5" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="bg-white rounded-[18px] w-full max-w-[400px]" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        <div className="flex items-center justify-between px-[24px] py-[20px]" style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <span className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>{title}</span>
          <button className="text-[#7a7a7a] hover:text-[#1d1d1f]" onClick={onCancel}>✕</button>
        </div>
        <div className="px-[24px] py-[24px] flex flex-col gap-4">
          <p className="text-[17px] text-[#1d1d1f] leading-relaxed m-0 tracking-[-0.374px]" style={sfProText}>{message}</p>
        </div>
        <div className="px-[24px] py-[20px] flex gap-2.5 justify-end" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <button className="inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent text-[#ef9121] hover:bg-[#fffbf3] transition-all tracking-[-0.374px]" style={{ ...sfProText, border: '1px solid #ef9121' }} onClick={onCancel}>Cancel</button>
          <button
            className={`inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal text-white border-none transition-all tracking-[-0.374px] ${ variant==='danger'?'bg-[#ef4444] hover:bg-[#dc2626]':variant==='success'?'bg-[#ef9121] hover:bg-[#db8310]':'bg-[#f59e0b] hover:bg-[#ea580c]'}`}
            style={sfProText}
            onClick={onConfirm}
          >Confirm</button>
        </div>
      </div>
    </div>
  )
}

/* ── Gold Details Section ────────────────────────────────────────────────────── */
function GoldSection({ gold }) {
  if (!gold) return (
    <div style={{ padding: 16, color: '#c8c8c8', fontSize: 13, fontStyle: 'italic' }}>No gold details</div>
  )
  const rows = [
    { label: 'Karat', value: gold.gold_kt },
    { label: 'Gold Colour', value: gold.gold_colour || 'Yellow' },
    { label: 'Metal Weight', value: `${gold.metal_weight_per_unit} gm/unit` },
    { label: 'Finding Weight', value: gold.finding_per_unit ? `${gold.finding_per_unit} gm/unit` : '—' },
    { label: 'Gross Weight', value: gold.gross_weight ? `${gold.gross_weight} gm` : '—' },
    { label: 'Gold Rate', value: `${formatINR(gold.gold_rate_per_gm)}/gm` },
  ]
  return (
    <div style={{ padding: 16 }}>
      {rows.map(r => (
        <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #fef9c3', fontSize: 13 }}>
          <span style={{ color: '#92400e' }}>{r.label}</span>
          <span style={{ fontWeight: 500, color: '#1f2937' }}>{r.value}</span>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 4px', marginTop: 6, borderTop: '2px solid #ef9121', fontSize: 14 }}>
        <span style={{ fontWeight: 700, color: '#92400e' }}>Gold Amount</span>
        <span style={{ fontWeight: 800, color: '#db8310', fontSize: 15 }}>{formatINR(gold.gold_amount_per_unit)}</span>
      </div>
    </div>
  )
}

/* ── Diamond Details Section ──────────────────────────────────────────────────── */
function DiamondSection({ diamonds }) {
  if (!diamonds?.length) return (
    <div style={{ padding: 16, color: '#c8c8c8', fontSize: 13, fontStyle: 'italic' }}>No diamonds</div>
  )
  return (
    <div style={{ padding: 16, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ background: '#eff6ff' }}>
            {['#', 'Shape', 'Quality', 'Pieces', 'Carats', 'Pointer', 'Size (mm)', 'Rate/ct', 'Amount'].map(h => (
              <th key={h} style={{ padding: '6px 10px', textAlign: 'left', fontWeight: 600, color: '#1e40af', fontSize: 11, borderBottom: '1px solid #bfdbfe' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {diamonds.map((d, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #dbeafe' }}>
              <td style={{ padding: '7px 10px', color: '#a3a3a3' }}>{d.diamond_line_no}</td>
              <td style={{ padding: '7px 10px', fontWeight: 500 }}>{d.shape}</td>
              <td style={{ padding: '7px 10px' }}>{d.quality}</td>
              <td style={{ padding: '7px 10px' }}>{d.pieces_per_unit}</td>
              <td style={{ padding: '7px 10px', fontWeight: 600 }}>{d.carats_per_unit} ct</td>
              <td style={{ padding: '7px 10px' }}>{d.pointer ? `${d.pointer}pt` : '—'}</td>
              <td style={{ padding: '7px 10px' }}>{d.size_mm ? `${d.size_mm} mm` : '—'}</td>
              <td style={{ padding: '7px 10px' }}>{formatINR(d.rate_per_carat)}</td>
              <td style={{ padding: '7px 10px', fontWeight: 700, color: '#1d4ed8' }}>{formatINR(d.diamond_amount_per_unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 10px 0', borderTop: '2px solid #3b82f6', marginTop: 8 }}>
        <span style={{ fontWeight: 700, color: '#1e40af', fontSize: 14 }}>
          Total Diamond: {formatINR(diamonds.reduce((sum, d) => sum + (d.diamond_amount_per_unit || 0), 0))}
        </span>
      </div>
    </div>
  )
}

/* ── Pricing Breakdown Section ────────────────────────────────────────────────── */
function PricingSection({ pricing }) {
  if (!pricing) return (
    <div style={{ padding: 16, color: '#c8c8c8', fontSize: 13, fontStyle: 'italic' }}>No pricing data</div>
  )
  const totalDia = pricing.diamond_amount_per_unit || 0
  return (
    <div style={{ padding: 16 }}>
      {/* Calculation flow */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {[
          { label: 'Gold Amount', value: pricing.gold_amount_per_unit, color: '#db8310' },
          { label: 'Diamond Amount', value: totalDia, color: '#1d4ed8' },
          { label: 'Making Charges', value: pricing.making_charges_per_unit, color: '#a3a3a3' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
            <span style={{ color: '#a3a3a3' }}>{r.label}</span>
            <span style={{ fontWeight: 500, color: r.color }}>{formatINR(r.value)}</span>
          </div>
        ))}

        {/* Base price */}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px dashed #d1d5db', marginTop: 4, fontSize: 13 }}>
          <span style={{ fontWeight: 600, color: '#374151' }}>Base Price / Unit</span>
          <span style={{ fontWeight: 700, color: '#1f2937' }}>{formatINR(pricing.base_price_per_unit)}</span>
        </div>

        {/* Margin */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <span style={{ color: '#a3a3a3' }}>Margin ({pricing.margin_pct}%)</span>
          <span style={{ color: '#10b981', fontWeight: 600 }}>
            + {formatINR(pricing.selling_price_per_unit - pricing.base_price_per_unit)}
          </span>
        </div>

        {/* Selling price */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '8px 0', borderTop: '1px dashed #d1d5db', marginTop: 4 }}>
          <span style={{ fontWeight: 600, color: '#374151' }}>Selling Price / Unit</span>
          <span style={{ fontWeight: 700, color: '#1f2937' }}>{formatINR(pricing.selling_price_per_unit)}</span>
        </div>

        {/* Qty multiplier */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#a3a3a3' }}>
          <span>×</span>
          <span style={{ fontWeight: 600 }}>×</span>
        </div>

        {/* Line total */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          padding: '10px 12px', borderRadius: 8, marginTop: 6,
          background: 'linear-gradient(135deg, rgba(16,185,129,.1), rgba(212,175,55,.1))',
          border: '1.5px solid #ef9121',
        }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#065f46' }}>Line Total</span>
          <span style={{ fontWeight: 800, fontSize: 16, color: '#db8310' }}>{formatINR(pricing.line_total)}</span>
        </div>
      </div>
    </div>
  )
}

/* ── Discount Section ─────────────────────────────────────────────────────────── */
function DiscountSection({ discount, orderStatus }) {
  if (!discount) return (
    <div style={{ padding: 16, color: '#c8c8c8', fontSize: 13, fontStyle: 'italic' }}>No discount applied</div>
  )
  // Derive discount status from order status (single source of truth)
  const derivedStatus = orderStatus === 'APPROVED' ? 'APPROVED' :
                        orderStatus === 'REJECTED' ? 'REJECTED' :
                        orderStatus === 'REWORK' ? 'NEEDS_REVIEW' : 'PENDING'
  const statusColor = derivedStatus === 'APPROVED' ? '#10b981' :
                      derivedStatus === 'REJECTED' ? '#ef4444' :
                      derivedStatus === 'NEEDS_REVIEW' ? '#f97316' : '#f59e0b'
  const finalPct = orderStatus === 'APPROVED' ? (discount.approved_discount_pct || discount.requested_discount_pct) :
                   orderStatus === 'REJECTED' ? 0 :
                   (discount.requested_discount_pct || 0)
  const rows = [
    ...(discount.rule_name ? [{ label: 'Discount Rule', value: discount.rule_name, color: '#7c3aed' }] : []),
    { label: 'Requested Discount', value: `${discount.requested_discount_pct || 0}%`, color: '#a3a3a3' },
    { label: 'Allowed Discount', value: `${discount.allowed_discount_pct || 0}%`, color: '#3b82f6' },
    { label: 'Final Discount %', value: `${finalPct}%`, color: statusColor },
    { label: 'Status', value: derivedStatus, color: statusColor },
    ...(orderStatus === 'APPROVED' ? [{ label: 'Approved By', value: discount.decided_by || 'Manager', color: '#1f2937' }] : []),
    { label: 'Reason', value: discount.reason || '—', color: '#1f2937' },
  ]
  return (
    <div style={{ padding: 16 }}>
      {rows.map(r => (
        <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #fef3c7', fontSize: 13 }}>
          <span style={{ color: '#92400e' }}>{r.label}</span>
          <span style={{ fontWeight: 500, color: r.color }}>{r.value}</span>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 4px', marginTop: 6, borderTop: '2px solid #f59e0b', fontSize: 14 }}>
        <span style={{ fontWeight: 700, color: '#92400e' }}>Discount Applied</span>
        <span style={{ fontWeight: 800, color: '#db8310', fontSize: 15 }}>
          {finalPct}%
        </span>
      </div>
    </div>
  )
}

/* ── Line Item Card ──────────────────────────────────────────────────────────── */
function LineItemCard({ item, index }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab]   = useState('gold')

  if (item.error) {
    return (
      <div style={{
        border: '1px solid #fca5a5', borderRadius: 10, marginBottom: 10,
        background: '#fff5f5', padding: '14px 18px',
      }}>
        <div style={{ fontWeight: 600, color: '#dc2626', marginBottom: 4 }}>
          {index + 1}. {item.product_id} — Qty {item.quantity}
        </div>
        <div style={{ fontSize: 12, color: '#b91c1c', fontFamily: 'monospace' }}>
          ⚠ {item.error}
        </div>
      </div>
    )
  }

  return (
    <div style={{
      border: '1px solid var(--color-border)', borderRadius: 10,
      overflow: 'hidden', marginBottom: 10,
      boxShadow: open ? '0 2px 10px rgba(0,0,0,.08)' : '0 1px 3px rgba(0,0,0,.04)',
      transition: 'box-shadow .15s',
    }}>
      {/* Clickable header row */}
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          padding: '11px 16px',
          background: open ? 'linear-gradient(90deg, #fafafa, #f9f5eb)' : '#fafafa',
          cursor: 'pointer',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderBottom: open ? '1px solid var(--color-border)' : 'none',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#c8c8c8', lineHeight: 0 }}>
            {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#1f2937' }}>
            {index + 1}. {item.product_name || item.product_id}
          </span>
          {item.design_code && (
            <span style={{ fontSize: 11, color: '#c8c8c8' }}>{item.design_code}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, fontSize: 12, color: '#a3a3a3', alignItems: 'center' }}>
          {item.variant_sku && (
            <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#a3a3a3' }}>{item.variant_sku}</span>
          )}
          <span style={{ background: '#f3f4f6', padding: '2px 10px', borderRadius: 20, fontWeight: 600, color: '#374151', fontSize: 12 }}>
            Qty: {item.quantity}
          </span>
          {item.discount && (
            <span style={{
              background: item.order_status === 'APPROVED' ? '#d1fae5' :
                         item.order_status === 'REJECTED' ? '#fee2e2' :
                         item.order_status === 'REWORK' ? '#ffedd5' : '#fef3c7',
              padding: '2px 8px', borderRadius: 20, fontWeight: 600,
              color: item.order_status === 'APPROVED' ? '#065f46' :
                     item.order_status === 'REJECTED' ? '#991b1b' :
                     item.order_status === 'REWORK' ? '#9a3412' : '#92400e',
              fontSize: 11
            }}>
              Discount: {item.order_status === 'APPROVED' ? (item.discount.approved_discount_pct || item.discount.requested_discount_pct) :
                         item.order_status === 'REJECTED' ? '0' :
                         item.discount.requested_discount_pct}%
              {item.order_status === 'PENDING_APPROVAL' && ' (Pending)'}
              {item.order_status === 'REWORK' && ' (Needs Review)'}
            </span>
          )}
          {item.pricing?.line_total && (
            <span style={{ fontWeight: 700, color: '#ef9121', fontSize: 13 }}>
              {formatINR(item.pricing.line_total)}
            </span>
          )}
        </div>
      </div>

      {/* Collapsible content */}
      {open && (
        <>
          {/* Section tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', background: '#fafafa' }}>
            {[
              { key: 'gold',    icon: '', label: 'Gold Details' },
              { key: 'diamond', icon: '', label: 'Diamonds' },
              { key: 'pricing', icon: '', label: 'Pricing' },
              ...(item.discount ? [{ key: 'discount', icon: '', label: 'Discount' }] : []),
            ].map(t => (
              <button key={t.key}
                onClick={e => { e.stopPropagation(); setTab(t.key) }}
                style={{
                  flex: 1, padding: '9px 8px', border: 'none', cursor: 'pointer',
                  fontSize: 12, fontWeight: 600,
                  background: tab === t.key ? '#fff' : 'transparent',
                  color: tab === t.key ? '#1f2937' : '#c8c8c8',
                  borderBottom: tab === t.key ? '2px solid #ef9121' : '2px solid transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  transition: 'all .15s',
                }}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
          {tab === 'gold'    && <GoldSection gold={item.gold_detail} />}
          {tab === 'diamond' && <DiamondSection diamonds={item.diamond_details} />}
          {tab === 'pricing' && <PricingSection pricing={item.pricing} />}
          {tab === 'discount' && <DiscountSection discount={item.discount} orderStatus={item.order_status} />}
        </>
      )}
    </div>
  )
}

/* ── Approval Trail Timeline ──────────────────────────────────────────────────── */
const TRAIL_ICON = {
  CREATED:   { icon: '', color: '#a3a3a3', label: 'Created' },
  SUBMITTED: { icon: '', color: '#3b82f6', label: 'Submitted' },
  APPROVED:  { icon: '', color: '#10b981', label: 'Approved' },
  REJECTED:  { icon: '', color: '#ef4444', label: 'Rejected' },
  REWORK:    { icon: '', color: '#f59e0b', label: 'Sent for Rework' },
}

function ApprovalTrail({ activities, loading }) {
  if (loading) return <div style={{ padding: 20 }}><Spinner /></div>
  if (!activities?.length) return (
    <div style={{ padding: 20, color: '#c8c8c8', fontSize: 13, textAlign: 'center' }}>
      No approval trail found
    </div>
  )
  return (
    <div style={{ padding: '20px 24px' }}>
      <div style={{ position: 'relative' }}>
        {/* Vertical line */}
        <div style={{
          position: 'absolute', left: 15, top: 16,
          bottom: 0, width: 2, background: '#e5e7eb'
        }} />
        {activities.map((a, i) => {
          const meta = TRAIL_ICON[a.action] || { icon: '', color: '#a3a3a3', label: a.action }
          return (
            <div key={a.activity_id || i} style={{ display: 'flex', gap: 16, paddingBottom: 24, position: 'relative' }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                background: `${meta.color}18`, border: `2px solid ${meta.color}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, zIndex: 1, background: '#fff',
              }}>{meta.icon}</div>
              <div style={{ flex: 1, paddingTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 14, color: meta.color }}>{meta.label}</span>
                    <span style={{ fontSize: 12, color: '#a3a3a3', marginLeft: 10 }}>by {a.actor_name}</span>
                    {a.actor_role && a.actor_role !== 'SALES_MANAGER' && (
                      <span style={{ fontSize: 11, color: '#c8c8c8', marginLeft: 6 }}>({a.actor_role.replace('_', ' ')})</span>
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: '#c8c8c8', whiteSpace: 'nowrap' }}>{timeAgo(a.timestamp)}</span>
                </div>
                <div style={{ fontSize: 12, color: '#c8c8c8', marginTop: 2 }}>
                  {new Date(a.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
                {(a.note || a.action === 'REJECTED') && (
                  <div style={{
                    marginTop: 8, padding: '8px 12px', borderRadius: 6,
                    background: a.action === 'REJECTED' ? '#fef2f2' : '#f9fafb',
                    border: `1px solid ${a.action === 'REJECTED' ? '#fecaca' : '#e5e7eb'}`,
                    fontSize: 13, color: a.action === 'REJECTED' ? '#7f1d1d' : '#374151',
                    fontStyle: 'italic',
                  }}>
                    {a.note ? `"${a.note}"` : a.action === 'REJECTED' ? 'Order rejected' : ''}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Order Summary Footer ────────────────────────────────────────────────────── */
function OrderSummaryFooter({ lineItems }) {
  let grandTotal = 0, totalGoldWt = 0, totalCarats = 0
  lineItems.forEach(li => {
    if (li.pricing?.line_total) grandTotal += li.pricing.line_total
    if (li.gold_detail?.gross_weight) {
      totalGoldWt += li.gold_detail.gross_weight * (li.quantity || 1)
    }
    if (li.diamond_details?.length) {
      totalCarats += li.diamond_details.reduce((s, d) => s + (d.carats_per_unit || 0), 0) * (li.quantity || 1)
    }
  })
  return (
    <div style={{
      margin: '0 0 24px', padding: '20px 24px',
      background: 'linear-gradient(135deg, #1a1a2e, #2a2a4a)',
      borderRadius: 12, color: '#fff',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20,
    }}>
      <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 11, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Total Gold Weight</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#ef9121' }}>{totalGoldWt.toFixed(3)} gm</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Total Diamond Carats</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#93c5fd' }}>{totalCarats.toFixed(4)} ct</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 }}>Line Items</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0' }}>{lineItems.length}</div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 12, color: '#c8c8c8', marginBottom: 4 }}>Grand Total</div>
        <div style={{ fontSize: 30, fontWeight: 800, color: '#ef9121' }}>{formatINR(grandTotal)}</div>
      </div>
    </div>
  )
}

/* ── Main Order Detail Page ────────────────────────────────────────────────────── */
export default function OrderDetail() {
  const { soId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [order, setOrder]       = useState(null)
  const [trail, setTrail]       = useState([])
  const [notes, setNotes]       = useState([])
  const [noteText, setNoteText] = useState('')
  const [noteType, setNoteType] = useState('GENERAL')
  const [noteLoading, setNoteLoading] = useState(false)
  const [trailLoading, setTrailLoading] = useState(true)
  const [loading, setLoading]   = useState(true)
  const [activeTab, setActiveTab] = useState('lines')
  const [remarks, setRemarks]   = useState('')
  const [confirm, setConfirm]   = useState(null) // { action, title, message }
  const [actLoading, setActLoading] = useState(false)

  const loadNotes = async () => {
    try {
      const data = await getNotes({ entity_type: 'ORDER', entity_id: soId })
      setNotes(Array.isArray(data) ? data : [])
    } catch {}
  }

  const load = async () => {
    try {
      const [o, t] = await Promise.all([getOrder(soId), getOrderActivity(soId)])
      setOrder(o)
      setTrail(t)
    } catch { toast('Failed to load order', 'error') }
    finally { setLoading(false); setTrailLoading(false) }
  }

  useEffect(() => { load(); loadNotes() }, [soId])

  useEffect(() => {
    if (order) document.title = `${order.so_id} — StackLogix`
  }, [order])

  const handleAddNote = async () => {
    if (!noteText.trim()) return
    setNoteLoading(true)
    try {
      await addNote({ entity_type: 'ORDER', entity_id: soId, note_text: noteText, note_type: noteType })
      setNoteText('')
      loadNotes()
      toast('Note added')
    } catch { toast('Failed to add note', 'error') }
    finally { setNoteLoading(false) }
  }

  const handleAction = async (action) => {
    setActLoading(true)
    setConfirm(null)
    try {
      const body = action === 'approve'
        ? { decision_reason: remarks }
        : { rejection_reason: remarks, remarks }
      if (action === 'approve') await approveOrder(soId, body)
      else if (action === 'reject') await rejectOrder(soId, body)
      else await reworkOrder(soId, body)

      toast({ approve: 'Order approved ', reject: 'Order rejected', rework: 'Sent back for rework' }[action])
      setRemarks('')
      load()
    } catch (e) {
      toast(e.response?.data?.detail || 'Action failed', 'error')
    } finally { setActLoading(false) }
  }

  const triggerConfirm = (action) => {
    const amount = order ? formatINR(order.total_amount) : ''
    const config = {
      approve: {
        action: 'approve',
        title: 'Confirm Approval',
        message: `Are you sure you want to approve ${soId} for ${amount}? This cannot be undone.`,
        variant: 'success',
      },
      reject: {
        action: 'reject',
        title: 'Confirm Rejection',
        message: `Are you sure you want to reject ${soId}? The hunter will be notified.`,
        variant: 'danger',
      },
      rework: {
        action: 'rework',
        title: 'Send Back for Rework?',
        message: `${soId} will be sent back to the hunter for revision. Add remarks below.`,
        variant: 'warning',
      },
    }
    setConfirm(config[action])
  }

  if (loading) return <Spinner />
  if (!order) return <div style={{ padding: 40, textAlign: 'center', color: '#a3a3a3' }}>Order not found.</div>

  const ds      = order.derived_status   // PENDING_APPROVAL | APPROVED | REJECTED
  const canAct  = ds === 'PENDING_APPROVAL'

  return (
    <div>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#7a7a7a', marginBottom: 12, ...sfProText }}>
        <Link to="/" style={{ color: '#7a7a7a', textDecoration: 'none' }}>Dashboard</Link>
        <ChevronRight size={12} />
        <Link to="/orders" style={{ color: '#7a7a7a', textDecoration: 'none' }}>Orders</Link>
        <ChevronRight size={12} />
        <span style={{ color: '#1d1d1f', fontWeight: 600 }}>{soId}</span>
      </div>

      <button className="flex items-center gap-1.5 px-[16px] py-[8px] mb-[24px] text-[14px] text-[#7a7a7a] hover:text-[#1d1d1f] rounded-[8px] bg-transparent transition-all tracking-[-0.224px]" style={{ ...sfProText, border: '1px solid rgba(0, 0, 0, 0.08)' }} onClick={() => navigate(-1)}>
        <ArrowLeft size={14} /> Back
      </button>

      {/* ── Header card ── */}
      <div className="bg-white rounded-[18px]" style={{ marginBottom: 20, overflow: 'hidden', border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {/* Colored top band */}
        <div style={{
          height: 5,
          background: ds === 'APPROVED' ? '#10b981' : ds === 'REJECTED' ? '#ef4444' : '#ef9121'
        }} />

        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>

            {/* Left: order info */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                <h1 style={{ ...sfProDisplay, fontSize: 34, fontWeight: 600, margin: 0, letterSpacing: 0 }}>{order.so_id}</h1>
                <Badge value={order.order_type} />
                <Badge value={ds} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 32px' }}>
                <div style={{ fontSize: 13, color: '#a3a3a3' }}>
                  📝 Order Date: <span style={{ color: '#1f2937', fontWeight: 500 }}>{fmtDate(order.order_date)}</span>
                </div>
                {order.decided_at && (
                  <div style={{ fontSize: 13, color: '#a3a3a3' }}>
                    🏆 Decided: <span style={{ color: '#1f2937', fontWeight: 500 }}>{fmtDate(order.decided_at)}</span>
                    {order.decided_by && <span style={{ color: '#c8c8c8' }}> by {order.decided_by}</span>}
                  </div>
                )}
                {order.remarks && (
                  <div style={{ fontSize: 13, gridColumn: '1/-1', color: '#f59e0b', fontStyle: 'italic' }}>
                    ⚠ Remarks: {order.remarks}
                  </div>
                )}
              </div>
              {ds === 'REJECTED' && order.rejection_reason && (
                <div style={{
                  marginTop: 14, padding: '10px 14px', borderRadius: 8,
                  background: '#fef2f2', border: '1px solid #fecaca',
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>🚫</span>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 3 }}>Rejection Reason</div>
                    <div style={{ fontSize: 13, color: '#7f1d1d', lineHeight: 1.5 }}>{order.rejection_reason}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: grand total */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: '#7a7a7a', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4, ...sfProText }}>Order Value</div>
              <div style={{ fontSize: 40, fontWeight: 600, color: '#ef9121', letterSpacing: 0, ...sfProDisplay }}>{formatINR(order.total_amount)}</div>
            </div>
          </div>

          {/* Customer + Hunter */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 20 }}>
            {/* Customer */}
            <div style={{ background: '#f9fafb', borderRadius: 8, padding: 14, border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#a3a3a3', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '.05em' }}>
                🏪 Customer Store
              </div>
              {order.customer ? (
                <>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1f2937', marginBottom: 4 }}>
                    <Link to={`/customers`} style={{ color: '#1f2937', textDecoration: 'none' }}
                      className="hover:text-gold transition-colors">{order.customer.party_name}</Link>
                  </div>
                  <div style={{ fontSize: 13, color: '#a3a3a3' }}>{order.customer.brand} · {order.customer.city}</div>
                </>
              ) : <span style={{ color: '#c8c8c8' }}>—</span>}
            </div>

            {/* Hunter */}
            <div style={{ background: '#f9fafb', borderRadius: 8, padding: 14, border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#a3a3a3', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '.05em' }}>
                👥 Sales Hunter
              </div>
              {order.hunter ? (
                <>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1f2937', marginBottom: 4 }}>
                    <Link to={`/hunters/${order.hunter.hunter_id}`}
                      style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>
                      {order.hunter.name}
                    </Link>
                  </div>
                  <div style={{ fontSize: 13, color: '#a3a3a3' }}>{order.hunter.assigned_area}</div>
                </>
              ) : <span style={{ color: '#c8c8c8' }}>—</span>}
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex border-b border-border mb-4" style={{ marginBottom: 20 }}>
        {[
          { key: 'lines',  icon: <Package size={13} />,  label: `Line Items (${order.line_items?.length || 0})` },
          { key: 'trail',  icon: <Clock size={13} />,    label: 'Approval Trail' },
          { key: 'notes',  icon: <User size={13} />,     label: `Notes (${notes.length})` },
        ].map(t => (
          <button key={t.key} className={`flex items-center gap-1.5 px-4 py-2.5 border-none cursor-pointer text-[14px] font-normal transition-all tracking-[-0.224px] ${activeTab===t.key?"bg-[#ef9121]/10 text-[#ef9121]":"bg-transparent text-[#7a7a7a] hover:text-[#1d1d1f]"}`}
            onClick={() => setActiveTab(t.key)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, ...sfProText }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ── Line Items ── */}
      {activeTab === 'lines' && (
        <>
          {!order.line_items?.length ? (
            <div className="bg-white rounded-[18px]" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
              <div className="text-center py-10 text-txt-muted"><Package size={40} /><p>No line items found</p></div>
            </div>
          ) : (
            <>
              {order.line_items.map((item, i) => (
                <LineItemCard key={item.sol_id || i} item={item} index={i} />
              ))}
              <OrderSummaryFooter lineItems={order.line_items} />
              {/* ── Review Flags Panel (only on Line Items tab) ── */}
              {canAct && order && (
                <OrderReviewFlags
                  soId={order.so_id}
                  orderTotal={order.total_amount}
                  customerId={order.customer_id}
                />
              )}
            </>
          )}
        </>
      )}

      {/* â”€â”€ Approval Trail â”€â”€ */}
      {activeTab === 'trail' && (
        <div className="bg-surface border border-border rounded-lg shadow-card">
          <ApprovalTrail activities={trail} loading={trailLoading} />
        </div>
      )}

      {/* â”€â”€ Manager Notes â”€â”€ */}
      {activeTab === 'notes' && (
        <div className="bg-surface border border-border rounded-lg shadow-card">
          {/* Add note form */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
              {['GENERAL','FOLLOW_UP','ESCALATION','REVIEW'].map(t => (
                <button key={t}
                  onClick={() => setNoteType(t)}
                  style={{
                    padding: '4px 12px', borderRadius: 20, border: '1px solid', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    background: noteType === t ? '#1f2937' : 'transparent',
                    color: noteType === t ? '#fff' : '#a3a3a3',
                    borderColor: noteType === t ? '#1f2937' : '#d1d5db',
                  }}>{t.replace('_',' ')}</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <textarea
                className="bg-surface-alt border border-border text-txt px-3 py-2 rounded-sm text-sm w-full focus:outline-none focus:border-gold"
                rows={2}
                placeholder="Add a manager note"
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                style={{ flex: 1, resize: 'vertical' }}
              />
              <button
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-sm font-medium bg-gold text-white border-none hover:bg-gold-dim transition-all disabled:opacity-50"
                style={{ background: '#ef9121', borderColor: '#ef9121', alignSelf: 'flex-end' }}
                onClick={handleAddNote}
                disabled={noteLoading || !noteText.trim()}
              >
                {noteLoading ? '' : 'Add Note'}
              </button>
            </div>
          </div>
          {/* Notes list */}
          <div style={{ padding: '12px 20px' }}>
            {notes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 32, color: '#c8c8c8', fontSize: 13 }}>No notes yet</div>
            ) : notes.map(n => (
              <div key={n.id} style={{
                padding: '12px 14px', borderRadius: 8, marginBottom: 10,
                background: '#f9fafb', border: '1px solid #e5e7eb',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{
                    fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em',
                    padding: '2px 8px', borderRadius: 10, background: '#e5e7eb', color: '#374151',
                  }}>{n.note_type}</span>
                  <span style={{ fontSize: 11, color: '#c8c8c8' }}>
                    {n.created_by_name} Â· {new Date(n.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: '#374151', lineHeight: 1.5 }}>{n.note_text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Action section (only for actionable orders) ── */}
      {canAct && (
        <div className="bg-white rounded-[18px]" style={{ marginTop: 32, border: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <div className="flex items-center justify-between px-[24px] py-[20px]" style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }}>
            <span className="text-[17px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Manager Action</span>
          </div>
          <div style={{ padding: '24px' }}>
            <div className="flex flex-col gap-1.5" style={{ marginBottom: 16 }}>
              <label className="text-[14px] font-normal text-[#7a7a7a] tracking-[-0.224px]" style={sfProText}>Remarks</label>
              <textarea className="bg-white text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px]" style={{ border: '1px solid rgba(0, 0, 0, 0.08)', ...sfProText }} rows={3}
                placeholder="Add optional remarks for approve / required for reject or rework"
                value={remarks} onChange={e => setRemarks(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                className="inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all disabled:opacity-50 tracking-[-0.374px]"
                style={sfProText}
                onClick={() => triggerConfirm('approve')}
                disabled={actLoading}
              >
                <CheckCircle size={15} /> Approve Order
              </button>
              <button className="inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef4444] text-white border-none hover:bg-[#dc2626] transition-all disabled:opacity-50 tracking-[-0.374px]"
                style={sfProText}
                onClick={() => triggerConfirm('reject')}
                disabled={actLoading || !remarks.trim()}>
                <XCircle size={15} /> Reject
              </button>
              <button className="inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#f59e0b] text-white border-none hover:bg-[#ea580c] transition-all disabled:opacity-50 tracking-[-0.374px]"
                  style={sfProText}
                  onClick={() => triggerConfirm('rework')}
                  disabled={actLoading || !remarks.trim()}>
                  <RotateCcw size={15} /> Send Back for Rework
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm dialog */}
      {confirm && (
        <ConfirmDialog
          {...confirm}
          onConfirm={() => handleAction(confirm.action)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}


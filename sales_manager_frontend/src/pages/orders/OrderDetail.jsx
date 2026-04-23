import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, XCircle, RotateCcw, AlertTriangle,
  User, Building2, MapPin, Gem, Scale, Package, CreditCard, TrendingUp,
} from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import client from '../../api/client';
import { formatINR } from '../../utils/formatINR';
import { formatDate, formatDateTime, daysSince } from '../../utils/formatDate';

import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { SkeletonBlock } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';

// ─── Helpers ───────────────────────────────────────────────────

function PriceRow({ label, value, bold = false, gold = false, noValue = false }) {
  return (
    <div className="flex justify-between items-baseline py-0.5">
      <span className={`font-sans text-xs ${bold ? 'text-stone-700 font-semibold' : 'text-stone-600'}`}>{label}</span>
      {!noValue && (
        <span className={`font-mono text-xs ${gold ? 'text-gold-text text-sm font-bold' : bold ? 'text-stone-800 font-bold' : 'text-stone-700'}`}>
          {value != null ? formatINR(value) : '—'}
        </span>
      )}
    </div>
  );
}

// ─── Gold section ───────────────────────────────────────────────

function GoldSection({ gold, qty = 1 }) {
  if (!gold) return null;
  const totalAmt = (gold.gold_amount_per_unit || 0) * qty;
  const fields = [
    ['Karat', gold.gold_kt],
    ['Metal Wt', gold.metal_weight_per_unit != null ? `${gold.metal_weight_per_unit.toFixed(3)} gm` : null],
    ['Finding Wt', gold.finding_per_unit != null ? `${gold.finding_per_unit.toFixed(3)} gm` : null],
    ['Gross Wt', gold.gross_weight_per_unit != null ? `${gold.gross_weight_per_unit.toFixed(3)} gm` : null],
    ['Rate', gold.gold_rate_per_gm != null ? `${formatINR(gold.gold_rate_per_gm)}/gm` : null],
    ['Colour', gold.gold_colour],
  ];
  return (
    <div className="rounded-lg bg-gold-subtle/30 border border-gold/10 p-4">
      <h5 className="font-sans text-xs font-semibold text-gold uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-gold" />
        Gold Details
      </h5>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 mb-3">
        {fields.map(([l, v]) => (
          <div key={l}>
            <span className="font-sans text-[11px] text-stone-400 uppercase tracking-wider">{l}</span>
            <p className="font-mono text-sm font-medium text-stone-800">{v || '—'}</p>
          </div>
        ))}
      </div>
      <div className="flex justify-between items-center pt-2 mt-2 border-t border-gold/10">
        <span className="font-sans text-[11px] text-stone-400 uppercase tracking-wider">Gold Amount</span>
        <span className="font-mono text-base font-bold text-gold-dark">{formatINR(totalAmt)}</span>
      </div>
    </div>
  );
}

// ─── Diamond section ────────────────────────────────────────────

function DiamondSection({ diamonds, qty = 1 }) {
  const totalAmt = diamonds.reduce((s, d) => s + (d.diamond_amount_per_unit || 0) * qty, 0);
  if (!diamonds.length) return (
    <div className="rounded-lg bg-diamond-bg border border-slate-200 p-4 text-sm font-sans text-stone-400 italic flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-diamond opacity-50" />
      No diamond components
    </div>
  );
  return (
    <div className="rounded-lg bg-diamond-bg border border-slate-200 p-4">
      <h5 className="font-sans text-xs font-semibold text-diamond uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-diamond" />
        Diamond Details
      </h5>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200">
              {['#','Shape','Quality','Pcs','Cts','Pointer','Size','₹/ct','Amount'].map((h) => (
                <th key={h} className="text-left px-2 py-1.5 font-sans text-[10px] text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {diamonds.map((d, i) => (
              <tr key={i} className="border-b border-slate-100 text-[11px]">
                <td className="px-2 py-1.5 font-mono text-stone-500">{d.diamond_line_no}</td>
                <td className="px-2 py-1.5 font-sans text-stone-700">{d.shape || '—'}</td>
                <td className="px-2 py-1.5 font-sans text-stone-700">{d.quality || '—'}</td>
                <td className="px-2 py-1.5 font-mono text-stone-700">{d.pieces_per_unit ?? '—'}</td>
                <td className="px-2 py-1.5 font-mono text-stone-700">{d.carats_per_unit?.toFixed(4) || '—'}</td>
                <td className="px-2 py-1.5 font-mono text-stone-700">{d.pointer || '—'}</td>
                <td className="px-2 py-1.5 font-mono text-stone-700">{d.size_mm || '—'}</td>
                <td className="px-2 py-1.5 font-mono text-stone-700">{formatINR(d.rate_per_carat)}</td>
                <td className="px-2 py-1.5 font-mono font-semibold text-stone-800">{formatINR((d.diamond_amount_per_unit || 0) * qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between items-center pt-2 border-t border-slate-200 mt-2">
        <span className="font-sans text-[11px] text-stone-400 uppercase tracking-wider">Total Diamond Amount</span>
        <span className="font-mono text-base font-bold text-diamond">{formatINR(totalAmt)}</span>
      </div>
    </div>
  );
}

// ─── Pricing section ────────────────────────────────────────────

function PricingSection({ pricing, qty = 1 }) {
  if (!pricing) return null;
  const marginAmt = (pricing.base_price_per_unit || 0) * ((pricing.margin_pct || 0) / 100);
  return (
    <div className="rounded-lg bg-emerald-50/50 border border-emerald-100 p-4">
      <h5 className="font-sans text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        Pricing Breakdown
      </h5>
      <div className="space-y-1.5 font-mono text-sm">
        <div className="flex justify-between">
          <span className="text-stone-500">Gold Amount</span>
          <span className="text-stone-700">{formatINR(pricing.gold_amount_per_unit)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-500">+ Diamond Amount</span>
          <span className="text-stone-700">{formatINR(pricing.diamond_amount_per_unit)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-500">+ Making Charges</span>
          <span className="text-stone-700">{formatINR(pricing.making_charges_per_unit)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-emerald-200">
          <span className="text-stone-600 font-medium">Base Price</span>
          <span className="text-stone-800 font-medium">{formatINR(pricing.base_price_per_unit)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-500">+ Margin ({(pricing.margin_pct || 0).toFixed(1)}%)</span>
          <span className="text-stone-700">{formatINR(marginAmt)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-emerald-200">
          <span className="text-stone-600 font-medium">Selling Price</span>
          <span className="text-stone-800 font-medium">{formatINR(pricing.selling_price_per_unit)}</span>
        </div>
        <div className="flex justify-between text-stone-500 text-xs">
          <span>× Quantity ({qty})</span>
          <span></span>
        </div>
        <div className="flex justify-between text-base pt-2 border-t-2 border-emerald-300">
          <span className="text-emerald-800 font-bold">Line Total</span>
          <span className="text-emerald-800 font-bold">{formatINR(pricing.line_total)}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Line item card ─────────────────────────────────────────────

function OrderLineItemCard({ item }) {
  const [expanded, setExpanded] = useState(false);
  const qty = item.quantity || 1;
  return (
    <div className="border border-default rounded-lg bg-white overflow-hidden shadow-sm">
      <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-surface-muted transition-colors"
           onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-3">
          <span className="text-stone-400 text-sm select-none">{expanded ? '▼' : '▶'}</span>
          <div>
            <p className="font-serif font-semibold text-stone-800 text-base leading-tight">
              {item.product_name || 'Product'}
              {item.design_code && <span className="text-gold-text font-mono text-sm ml-2">#{item.design_code}</span>}
            </p>
            <p className="text-xs font-mono text-stone-400 mt-0.5">SKU: {item.variant_sku || '—'} · Qty: {qty}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {item.item_status && <Badge type="status" label={item.item_status} />}
          <div className="text-right">
            <p className="font-mono font-bold text-stone-800">{formatINR(item.pricing?.line_total)}</p>
            {item.gold?.gross_weight_per_unit != null && (
              <p className="text-[10px] font-mono text-stone-400">{(item.gold.gross_weight_per_unit * qty).toFixed(3)}g gross</p>
            )}
          </div>
        </div>
      </div>
      {expanded && (
        <div className="p-4 pt-3 border-t border-default bg-stone-50/50 space-y-3">
          <GoldSection gold={item.gold} qty={qty} />
          <DiamondSection diamonds={item.diamonds || []} qty={qty} />
          <PricingSection pricing={item.pricing} qty={qty} />
        </div>
      )}
    </div>
  );
}

// ─── Approval trail stepper ─────────────────────────────────────

function ApprovalTrailStepper({ trail, orderStatus }) {
  if (!trail.length) return <p className="text-sm font-sans text-stone-400 italic py-4">No approval events recorded.</p>;
  return (
    <div className="relative">
      <div className="absolute left-5 right-5 h-0.5 bg-stone-200 z-0" style={{ top: '20px' }} />
      <div className="flex gap-6 overflow-x-auto pb-2 relative z-10">
        {trail.map((step, i) => {
          const isLast = i === trail.length - 1;
          const isPending = isLast && orderStatus === 'PENDING_APPROVAL';
          const nodeMap = {
            APPROVED: 'bg-success border-success text-white',
            REJECTED: 'bg-danger border-danger text-white',
            REWORK_REQUESTED: 'bg-rework border-rework text-white',
          };
          const nodeCls = isPending
            ? 'bg-white border-2 border-gold animate-pulse text-gold'
            : `border-2 ${nodeMap[step.action] || 'bg-stone-200 border-stone-300 text-stone-600'}`;
          const Icon = step.action === 'APPROVED' ? CheckCircle : step.action === 'REJECTED' ? XCircle : RotateCcw;
          return (
            <div key={step.approval_id} className="flex flex-col items-center gap-2 min-w-[100px] flex-shrink-0">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${nodeCls}`}>
                <Icon size={16} />
              </div>
              <div className="text-center">
                <p className="font-sans font-semibold uppercase tracking-wide text-stone-600" style={{fontSize:'10px'}}>{(step.action || '').replace(/_/g, ' ')}</p>
                <p className="text-[11px] font-sans font-medium text-stone-700 mt-0.5">{step.approver_name || '—'}</p>
                <p className="text-[10px] font-mono text-stone-400">{formatDate(step.decided_at || step.created_at)}</p>
                {step.remarks && <p className="text-[10px] font-sans text-stone-500 mt-1 italic max-w-[100px] line-clamp-2">{step.remarks}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────

export default function OrderDetail() {
  const { soId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: order, loading, error, refetch } = useApi(`/orders/${soId}`);

  const [reviewAction, setReviewAction] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (order) document.title = `${order.so_id} — StackLogix Sales Manager`;
  }, [order]);

  const handleReview = async () => {
    if ((reviewAction === 'reject' || reviewAction === 'rework') && !remarks.trim()) {
      toast('Remarks are required for this action.', 'error');
      return;
    }
    if (reviewAction === 'reject' && !rejectionReason.trim()) {
      toast('Rejection reason is required.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      if (reviewAction === 'approve') {
        await client.put(`/orders/${soId}/approve`, { remarks: remarks || undefined });
      } else if (reviewAction === 'reject') {
        await client.put(`/orders/${soId}/reject`, { remarks, rejection_reason: rejectionReason });
      } else {
        await client.put(`/orders/${soId}/rework`, { remarks });
      }
      const msg = reviewAction === 'approve' ? 'approved' : reviewAction === 'reject' ? 'rejected' : 'sent back for rework';
      toast(`Order ${msg} successfully.`);
      setReviewAction(null); setRemarks(''); setRejectionReason('');
      refetch();
      if (reviewAction !== 'approve') navigate('/orders');
    } catch (err) {
      toast(err.response?.data?.detail || `Failed to ${reviewAction} order`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="space-y-5">
      <SkeletonBlock className="h-6 w-24" />
      <SkeletonBlock className="h-40 w-full rounded-lg" />
      <SkeletonBlock className="h-16 w-full rounded-lg" />
      <SkeletonBlock className="h-80 w-full rounded-lg" />
    </div>
  );

  if (error || !order) return <EmptyState icon={AlertTriangle} title="Order not found" message={error} />;

  const canApprove = order.status === 'PENDING_APPROVAL';

  const lineItems = order.line_items || [];
  const avgMargin = lineItems.length
    ? lineItems.reduce((s, l) => s + (l.pricing?.margin_pct || 0), 0) / lineItems.length : 0;
  const daysPending = order.submitted_at ? daysSince(order.submitted_at) : null;

  return (
    <div className={`space-y-5 ${canApprove ? 'pb-28' : 'pb-12'}`}>

      <button onClick={() => navigate('/orders')} className="flex items-center gap-1 text-sm font-sans text-stone-500 hover:text-stone-800 transition-colors">
        <ArrowLeft size={14} /> Back to Orders
      </button>

      {/* ── Header card ──────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6 relative overflow-hidden">
        <div className={`absolute left-0 top-0 bottom-0 w-1 ${{ APPROVED: 'bg-success', REJECTED: 'bg-danger', PENDING_APPROVAL: 'bg-warning' }[order.status] || 'bg-gold-gradient'}`} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h1 className="font-mono font-bold text-stone-800 tracking-tight" style={{fontSize:'28px'}}>{order.so_id}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge type="status" label={order.status} />
              {order.order_type && <Badge label={order.order_type} colorBg="bg-stone-100" colorText="text-stone-600" />}
            </div>
            <p className="text-xs font-mono text-stone-400 mt-2">
              {formatDate(order.order_date)}
              {daysPending != null && canApprove && (
                <span className={`ml-2 font-semibold ${daysPending > 2 ? 'text-danger' : 'text-stone-400'}`}>{daysPending}d pending</span>
              )}
            </p>
          </div>
          <div>
            <p className="font-sans uppercase tracking-widest text-stone-400 mb-1" style={{fontSize:'10px'}}>Customer</p>
            {order.customer?.customer_id
              ? <Link to={`/customers/${order.customer.customer_id}`} className="font-serif font-bold text-lg text-stone-800 hover:text-gold leading-tight block">{order.customer.customer_name || order.customer_name || '—'}</Link>
              : <p className="font-serif font-bold text-lg text-stone-800 leading-tight">{order.customer_name || '—'}</p>
            }
            {order.customer?.city && <p className="text-sm font-sans text-stone-500 flex items-center gap-1 mt-1"><Building2 size={12} />{order.customer.city}</p>}
            {order.customer?.gst_number && <p className="text-xs font-mono text-stone-400 mt-0.5">GST: {order.customer.gst_number}</p>}
          </div>
          <div className="text-right">
            <p className="font-sans uppercase tracking-widest text-stone-400 mb-1" style={{fontSize:'10px'}}>Grand Total</p>
            <p className="font-mono font-bold text-stone-800" style={{fontSize:'32px',lineHeight:'1.1'}}>{formatINR(order.grand_total || order.total_amount)}</p>
            <div className="flex flex-col items-end gap-1 mt-2 text-xs font-sans text-stone-500">
              {order.hunter && (
                <Link to={`/hunters/${order.hunter.hunter_id}`} className="flex items-center gap-1 hover:text-gold transition-colors">
                  <User size={11} />{order.hunter.name}
                </Link>
              )}
              {order.territory_name && <span className="flex items-center gap-1"><MapPin size={11} />{order.territory_name}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* ── Summary strip ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Gold Weight', value: `${(order.total_gold_weight || 0).toFixed(3)} gm`, Icon: Scale },
          { label: 'Total Diamond Carats', value: `${(order.total_diamond_carats || 0).toFixed(4)} ct`, Icon: Gem },
          { label: 'Line Items', value: lineItems.length, Icon: Package },
          { label: 'Payment Status', value: order.payment?.payment_status, Icon: CreditCard, isStatus: true },
        ].map(({ label, value, Icon, isStatus }) => (
          <div key={label} className="bg-white border border-default rounded-lg p-4 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-gold-subtle/40 flex items-center justify-center flex-shrink-0">
              <Icon size={16} className="text-gold-text" />
            </div>
            <div className="min-w-0">
              <p className="font-sans uppercase tracking-widest text-stone-400 mb-0.5 truncate" style={{fontSize:'9px'}}>{label}</p>
              {isStatus
                ? <Badge type="status" label={value || 'N/A'} />
                : <p className="font-mono font-semibold text-stone-800 text-sm">{value}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* ── Line items ────────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6">
        <h2 className="font-serif font-bold text-xl text-stone-800 mb-5 flex items-center gap-2">
          <Package size={20} className="text-gold" /> Order Items ({lineItems.length})
        </h2>
        {lineItems.length === 0
          ? <EmptyState icon={Package} title="No line items found" />
          : <div className="space-y-4">{lineItems.map(item => <OrderLineItemCard key={item.sol_id} item={item} />)}</div>
        }
      </div>

      {/* ── Grand total footer ─────────────────────────────────────── */}
      <div className="bg-gold-gradient rounded-xl p-5 mt-6 flex items-center justify-between">
        <div>
          <p className="font-sans text-sm text-white/70">Grand Total</p>
          <p className="font-mono text-3xl font-bold text-white">{formatINR(order.grand_total || order.total_amount)}</p>
        </div>
        <div className="text-right font-sans text-sm text-white/70">
          <p>Gold: {(order.total_gold_weight || 0).toFixed(3)}g · Diamonds: {(order.total_diamond_carats || 0).toFixed(4)}ct</p>
          <p>{lineItems.length} line items · Avg Margin: {avgMargin.toFixed(1)}%</p>
        </div>
      </div>

      {/* ── Approval trail ────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6">
        <h2 className="font-serif font-bold text-xl text-stone-800 mb-5 flex items-center gap-2">
          <TrendingUp size={20} className="text-gold" /> Approval Trail
        </h2>
        <ApprovalTrailStepper trail={order.approval_trail || []} orderStatus={order.status} />
      </div>

      {/* ── Sticky action bar (PENDING only) ──────────────────────── */}
      {canApprove && (
        <div className="sticky bottom-0 bg-white border-t border-stone-200 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] z-30">
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <div>
              <p className="text-sm font-sans font-semibold text-stone-700">{order.so_id} — <span className="font-mono">{formatINR(order.grand_total || order.total_amount)}</span></p>
              <p className="text-xs font-sans text-stone-400">Pending your review before proceeding to ERP</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setReviewAction('rework')}
                className="flex items-center gap-2 px-4 py-2 bg-warning text-white text-sm font-medium rounded-lg hover:bg-amber-800 active:scale-[0.98] transition-all">
                <RotateCcw size={14} /> Rework
              </button>
              <button onClick={() => setReviewAction('reject')}
                className="flex items-center gap-2 px-4 py-2 bg-danger text-white text-sm font-medium rounded-lg hover:bg-red-800 active:scale-[0.98] transition-all">
                <XCircle size={14} /> Reject
              </button>
              <button onClick={() => setReviewAction('approve')}
                className="flex items-center gap-2 px-5 py-2 bg-gold-gradient text-white text-sm font-medium rounded-lg shadow-sm hover:brightness-110 active:scale-[0.98] transition-all">
                <CheckCircle size={14} /> Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Review modal ──────────────────────────────────────────── */}
      <Modal
        isOpen={!!reviewAction}
        onClose={() => { setReviewAction(null); setRemarks(''); setRejectionReason(''); }}
        title={reviewAction === 'approve' ? 'Approve Order' : reviewAction === 'reject' ? 'Reject Order' : 'Send Back for Rework'}
        maxWidth="max-w-md"
      >
        <div className="space-y-5">
          <div className={`p-4 rounded border ${
            reviewAction === 'approve' ? 'bg-success-bg border-success/30 text-success' :
            reviewAction === 'reject'  ? 'bg-danger-bg border-danger/30 text-danger' :
                                         'bg-rework-bg border-rework/30 text-rework'
          }`}>
            <h4 className="font-sans font-semibold text-sm flex items-center gap-2">
              {reviewAction === 'approve' ? <CheckCircle size={16} /> : reviewAction === 'reject' ? <XCircle size={16} /> : <RotateCcw size={16} />}
              {reviewAction === 'approve'
                ? `Approve ${order.so_id} for ${formatINR(order.grand_total || order.total_amount)}?`
                : reviewAction === 'reject' ? 'Reject this order?' : 'Send back for rework?'}
            </h4>
            <p className="text-xs font-sans opacity-80 mt-1">
              {reviewAction === 'approve' ? 'This will confirm the order and send it to ERP.' :
               reviewAction === 'rework' ? 'The hunter will be notified to revise and resubmit.' :
               'This order will be permanently rejected.'}
            </p>
          </div>

          {reviewAction === 'reject' && (
            <div>
              <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Rejection Reason <span className="text-danger">*</span></label>
              <input type="text" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Pricing discrepancy, incorrect specs..."
                className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-danger" />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">
              Remarks {reviewAction !== 'approve' && <span className="text-danger">*</span>}
            </label>
            <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3}
              placeholder={reviewAction === 'approve' ? 'Optional approval notes...' : 'Explain the reason...'}
              className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold resize-none" />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-default/50">
            <button onClick={() => { setReviewAction(null); setRemarks(''); setRejectionReason(''); }}
              className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
            <button onClick={handleReview}
              disabled={submitting || ((reviewAction === 'reject' || reviewAction === 'rework') && !remarks.trim()) || (reviewAction === 'reject' && !rejectionReason.trim())}
              className={`px-4 py-2 text-white text-sm font-medium rounded shadow-sm transition-all disabled:opacity-50 ${
                reviewAction === 'approve' ? 'bg-success hover:brightness-110' :
                reviewAction === 'reject'  ? 'bg-danger hover:brightness-110' : 'bg-rework hover:brightness-110'
              }`}>
              {submitting ? 'Submitting…' : 'Confirm'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

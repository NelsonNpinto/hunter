import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Gem, Image as ImageIcon, AlertTriangle, ShoppingBag } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { formatINR } from '../../utils/formatINR';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonBlock } from '../../components/common/Skeleton';

function KaratBadge({ karat }) {
  if (!karat) return <span className="text-stone-400">—</span>;
  return (
    <span className="inline-flex items-center rounded-pill px-2 py-0.5 text-[11px] font-medium bg-gold-subtle text-gold-text font-mono">{karat}</span>
  );
}

function SectionHeader({ children }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="h-px flex-1 bg-default" />
      <h3 className="font-serif font-bold text-lg text-stone-800 shrink-0">{children}</h3>
      <div className="h-px flex-1 bg-default" />
    </div>
  );
}

export default function ProductDetail() {
  const { productId } = useParams();
  const navigate = useNavigate();

  const { data: product, loading, error } = useApi(`/products/${productId}`);

  useEffect(() => {
    if (product) document.title = `${product.design_code || product.product_name} — StackLogix Sales Manager`;
  }, [product]);

  if (loading) return (
    <div className="space-y-5">
      <SkeletonBlock className="h-6 w-24" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SkeletonBlock className="h-[320px] col-span-1" />
        <SkeletonBlock className="h-[320px] col-span-2" />
      </div>
      <SkeletonBlock className="h-64 w-full" />
    </div>
  );

  if (error || !product) return <EmptyState icon={AlertTriangle} title="Product not found" message={error} />;

  return (
    <div className="space-y-6 pb-12">
      <button onClick={() => navigate('/products')} className="flex items-center gap-1 text-sm font-sans text-stone-500 hover:text-stone-800 transition-colors">
        <ArrowLeft size={14} /> Back to Catalog
      </button>

      {/* Header card */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6 flex flex-col md:flex-row gap-8">
        {/* Image */}
        <div className="w-full md:w-72 h-72 rounded-lg bg-surface-muted flex flex-col items-center justify-center text-stone-400 shrink-0 border border-default relative overflow-hidden">
          {product.image_url ? (
            <img src={product.image_url} alt={product.design_code} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <>
              <Gem size={40} className="mb-3 opacity-40" />
              <span className="text-[10px] font-sans uppercase tracking-widest opacity-40">No Image</span>
            </>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 space-y-5">
          <div>
            <div className="flex flex-wrap gap-2 mb-2">
              {product.category && <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{product.category}</span>}
              {product.occasion && <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{product.occasion}</span>}
              {product.gender && <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{product.gender}</span>}
              {product.is_active != null && (
                <span className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${product.is_active ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger'}`}>
                  {product.is_active ? 'Active' : 'Inactive'}
                </span>
              )}
            </div>
            <h1 className="font-serif font-bold text-3xl text-stone-800">{product.product_name}</h1>
            <p className="font-mono text-sm text-stone-500 mt-1">Design Code: {product.design_code || '—'}</p>
            {product.product_type && <p className="text-sm font-sans text-stone-500 mt-0.5">Type: {product.product_type}</p>}
          </div>

          {/* Order stats mini strip */}
          {product.order_stats && (
            <div className="flex gap-6 p-4 bg-surface-muted rounded-lg border border-default">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-stone-400 mb-0.5">Total Orders</p>
                <p className="font-serif font-bold text-xl text-stone-800">{product.order_stats.total_orders}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-stone-400 mb-0.5">Units Ordered</p>
                <p className="font-serif font-bold text-xl text-stone-800">{product.order_stats.total_quantity}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Variants Table */}
      {product.variants?.length > 0 && (
        <div className="bg-white rounded-lg shadow-card border border-default p-6">
          <SectionHeader>🟡 Variants & Pricing</SectionHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-sans min-w-[900px]">
              <thead>
                <tr className="border-b border-default">
                  {['SKU', 'Karat', 'Metal', 'Gross (g)', 'Metal (g)', 'Finding (g)', 'Gold Rate', 'Gold Amt', 'Dia Quality', 'Carats', 'Dia Amt', 'Making', 'Base Price', 'Sell Price'].map((h) => (
                    <th key={h} className="pb-2 px-2 text-left font-sans font-semibold text-[10px] uppercase tracking-widest text-stone-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.variants.map((v, i) => (
                  <tr key={v.variant_sku || i} className="border-b border-default/50 hover:bg-surface-muted transition-colors">
                    <td className="py-3 px-2"><span className="font-mono text-xs text-stone-700">{v.variant_sku || '—'}</span></td>
                    <td className="py-3 px-2"><KaratBadge karat={v.karat} /></td>
                    <td className="py-3 px-2 text-stone-600">{v.metal_type || '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{v.gross_weight_gm?.toFixed(3) ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{v.metal_weight_gm?.toFixed(3) ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{v.finding_weight_gm?.toFixed(3) ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-600">{v.gold_rate_per_gm ? `₹${v.gold_rate_per_gm.toLocaleString('en-IN')}/g` : '—'}</td>
                    <td className="py-3 px-2 font-mono font-semibold text-gold-text">{formatINR(v.gold_amount)}</td>
                    <td className="py-3 px-2 text-stone-500 text-xs">{v.diamond_quality || '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{v.total_carats?.toFixed(4) ?? '—'}</td>
                    <td className="py-3 px-2 font-mono font-semibold text-diamond">{formatINR(v.diamond_amount)}</td>
                    <td className="py-3 px-2 font-mono text-stone-600">{formatINR(v.making_charges)}</td>
                    <td className="py-3 px-2 font-mono font-semibold text-stone-800">{formatINR(v.base_price)}</td>
                    <td className="py-3 px-2 font-mono font-bold text-stone-900">{formatINR(v.selling_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stone Details */}
      {product.stone_details?.length > 0 && (
        <div className="bg-white rounded-lg shadow-card border border-default p-6">
          <SectionHeader>💎 Stone Details</SectionHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-sans min-w-[800px]">
              <thead>
                <tr className="border-b border-default">
                  {['Type', 'Shape', 'Quality', 'Clarity', 'Color', 'Cut', 'Pieces', 'Carats', 'Pointer', 'Size (mm)', 'Rate/ct', 'Amount'].map((h) => (
                    <th key={h} className="pb-2 px-2 text-left font-sans font-semibold text-[10px] uppercase tracking-widest text-stone-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.stone_details.map((s, i) => (
                  <tr key={s.stone_detail_id || i} className="border-b border-default/50 hover:bg-diamond-bg/30 transition-colors">
                    <td className="py-3 px-2 text-stone-700 font-medium">{s.stone_type || '—'}</td>
                    <td className="py-3 px-2 text-stone-600">{s.stone_shape || '—'}</td>
                    <td className="py-3 px-2 text-stone-600">{s.quality_label || '—'}</td>
                    <td className="py-3 px-2 text-stone-600">{s.clarity || '—'}</td>
                    <td className="py-3 px-2 text-stone-600">{s.color || '—'}</td>
                    <td className="py-3 px-2 text-stone-600">{s.cut || '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{s.pieces ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{s.carats_total?.toFixed(4) ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-700">{s.pointer_ct_pc?.toFixed(4) ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-600">{s.size_mm ?? '—'}</td>
                    <td className="py-3 px-2 font-mono text-stone-600">{s.rate_per_carat ? `₹${s.rate_per_carat.toLocaleString('en-IN')}` : '—'}</td>
                    <td className="py-3 px-2 font-mono font-semibold text-diamond">{formatINR(s.diamond_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty states */}
      {!product.variants?.length && !product.stone_details?.length && (
        <EmptyState icon={ShoppingBag} title="No variant data" message="No variants or stone details have been loaded for this product." />
      )}
    </div>
  );
}

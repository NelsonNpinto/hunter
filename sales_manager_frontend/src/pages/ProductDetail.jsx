import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, ChevronRight, ChevronDown, ChevronUp, Image as ImageIcon, Package, Gem, Boxes } from 'lucide-react'
import { getProduct } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, fmtDate } from '../utils'

const sfProText = { fontFamily: 'SF Pro Text, system-ui, -apple-system, sans-serif' }
const sfProDisplay = { fontFamily: 'SF Pro Display, system-ui, -apple-system, sans-serif' }

/* ── Small reusables ─────────────────────────────────────── */
function StatCard({ label, value, accent = '#0066cc' }) {
  return (
    <div className="bg-surface border border-border rounded-xl px-4 py-4 flex flex-col items-center justify-center text-center shadow-sm hover:shadow-md transition-shadow">
      <div style={sfProText} className="text-[11px] text-txt-faint uppercase tracking-[.05em] mb-1.5">{label}</div>
      <div className="text-[26px] font-extrabold" style={{ color: accent, ...sfProDisplay }}>{value}</div>
    </div>
  )
}

function InfoCell({ label, value }) {
  return (
    <div className="bg-surface-alt border border-border rounded-lg px-4 py-3 flex flex-col items-center justify-center text-center">
      <div className="text-[11px] text-txt-muted uppercase mb-1 font-medium">{label}</div>
      <div className="text-[14px] font-bold text-txt">{value}</div>
    </div>
  )
}

/* ── Stone rows ──────────────────────────────────────────── */
const stoneCols = 'grid-cols-[1.4fr_1fr_.8fr_.8fr_1fr_auto]'
function StoneHeaderRow() {
  return (
    <div className={`grid ${stoneCols} gap-2.5 px-3 pb-2 text-[10px] font-bold text-txt-muted uppercase tracking-[.06em] border-b border-border/50 mb-2`}>
      <div>Stone</div><div className="text-center">Pieces / Size</div><div className="text-center">Carats</div>
      <div className="text-center">Clarity / Color</div><div className="text-center">Cut / Rate</div><div className="text-right">Amount</div>
    </div>
  )
}
function StoneRow({ stone }) {
  return (
    <div className={`grid ${stoneCols} gap-2.5 items-center px-3 py-2.5 rounded-lg bg-[#f8fbff] border border-[#dbeafe]`}>
      <div>
        <div className="text-[13px] font-bold text-txt">{stone.stone_type||'-'} {stone.stone_shape?`- ${stone.stone_shape}`:''}</div>
        <div className="text-[11px] text-txt-muted mt-0.5">Quality {stone.quality_label||stone.quality_id||'-'} {stone.setting_type?`- ${stone.setting_type}`:''}</div>
      </div>
      <div className="text-xs text-[#4b5563] text-center">{stone.pieces??'-'} pcs<div className="text-[11px] text-txt-faint mt-0.5">{stone.size_mm||'-'} mm</div></div>
      <div className="text-xs text-[#4b5563] text-center">{stone.carats_total??'-'} ct<div className="text-[11px] text-txt-faint mt-0.5">ptr {stone.pointer_ct_pc??'-'}</div></div>
      <div className="text-xs text-[#4b5563] text-center">{stone.clarity||'-'}<div className="text-[11px] text-txt-faint mt-0.5">{stone.color||'-'}</div></div>
      <div className="text-xs text-[#4b5563] text-center">{stone.cut||'-'}<div className="text-[11px] text-txt-faint mt-0.5">{formatINR(stone.rate_per_carat)} / ct</div></div>
      <div className="text-right">
        <div className="text-[11px] text-txt-faint uppercase">Amount</div>
        <div className="text-[14px] font-extrabold text-[#1d4ed8] whitespace-nowrap">{formatINR(stone.diamond_amount)}</div>
      </div>
    </div>
  )
}

/* ── Variant Card ────────────────────────────────────────── */
function VariantCard({ variant, stones }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-border rounded-xl overflow-hidden bg-surface shadow-[0_4px_14px_rgba(15,23,42,.05)]">
      <div onClick={() => setOpen(o => !o)}
           className="px-4.5 py-3.5 flex items-center justify-between gap-3 flex-wrap cursor-pointer border-b"
           style={{ background:'linear-gradient(90deg,rgba(212,175,55,.14),rgba(59,130,246,.08))', borderBottom: open?'1px solid var(--color-border)':'none' }}>
        <div className="flex items-center gap-2.5">
          <span className="text-txt-muted">{open ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</span>
          <div>
            <div className="font-mono text-xs text-txt-muted mb-1">{variant.variant_sku}</div>
            <div className="text-[15px] font-bold text-txt">{variant.karat||'-'} {variant.metal_type?`- ${variant.metal_type.replaceAll('_',' ')}`:''}</div>
          </div>
        </div>
        <div className="flex gap-1.5 items-center flex-wrap">
          {stones.length > 0 && <span className="text-[11px] font-bold text-[#2563eb] bg-[#dbeafe] px-2 py-1 rounded-full">{stones.length} stone{stones.length>1?'s':''}</span>}
          {variant.type          && <Badge value={variant.type} />}
          {variant.certification && <Badge value={variant.certification} />}
          {variant.diamond_quality&& <Badge value={variant.diamond_quality} />}
        </div>
      </div>

      {open && (
        <div>
          <div className="grid grid-cols-[1.15fr_.95fr] ">
            {/* Material */}
            <div className="p-4 border-r border-border">
              <div className="text-[11px] text-txt-faint uppercase tracking-[.06em] mb-2.5">Material Details</div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  ['Gross Weight',      variant.gross_weight!=null        ? `${variant.gross_weight} gm`        : '-'],
                  ['Net Weight',        variant.net_weight!=null          ? `${variant.net_weight} gm`          : '-'],
                  ['Total Gold Weight', variant.total_gold_weight_gm!=null ? `${variant.total_gold_weight_gm} gm` : '-'],
                  ['Metal Weight',      variant.metal_weight_gm!=null     ? `${variant.metal_weight_gm} gm`     : '-'],
                  ['Finding Weight',    variant.finding_weight_gm!=null   ? `${variant.finding_weight_gm} gm`   : '-'],
                  ['Gold Rate',         variant.gold_rate_per_gm!=null    ? `${formatINR(variant.gold_rate_per_gm)}/gm` : '-'],
                  ['Total Carats',      variant.total_carats!=null       ? `${variant.total_carats} ct`       : '-'],
                  ['Diamond Amount',    variant.diamond_amount!=null     ? formatINR(variant.diamond_amount) : '-'],
                ].map(([label, value]) => (
                  <div key={label} className="bg-surface-alt rounded-lg px-4 py-2.5 border border-border flex justify-between items-center">
                    <div className="text-[11px] text-txt-muted font-medium uppercase tracking-wider">{label}</div>
                    <div className="text-[13px] font-bold text-txt">{value}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Pricing */}
            <div className="p-4" style={{ background:'linear-gradient(180deg,rgba(245,158,11,.06),rgba(255,255,255,1))' }}>
              <div className="text-[11px] text-txt-faint uppercase tracking-[.06em] mb-2.5">Pricing Summary</div>
              <div className="flex flex-col gap-2">
                {[
                  ['Gold Amount',     variant.gold_amount,     '#92400e'],
                  ['Making Charges',  variant.making_charges,  '#6b7280'],
                  ['Labour Charge',   variant.labour_charge,   '#6b7280'],
                  ['Base Price',      variant.base_price,      '#1f2937'],
                ].map(([label, value, color]) => (
                  <div key={label} className="flex justify-between text-[13px]">
                    <span className="text-txt-muted">{label}</span>
                    <span className="font-semibold" style={{ color }}>{formatINR(value)}</span>
                  </div>
                ))}
                <div className="mt-1.5 pt-2.5 border-t border-dashed border-border flex justify-between items-center">
                  <span className="text-[13px] font-bold text-[#374151]">Selling Price</span>
                  <span className="text-[20px] font-extrabold text-gold-dim">{formatINR(variant.selling_price)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stones */}
          <div className="p-4 border-t border-border" style={{ background:'linear-gradient(180deg,rgba(219,234,254,.38),rgba(255,255,255,1))' }}>
            <div className="flex items-center gap-2 mb-3">
              <Gem size={14} color="#2563eb" />
              <span className="text-[11px] text-txt-muted uppercase tracking-[.06em] font-bold">Diamond Stone Details</span>
            </div>
            {!stones.length ? (
              <div className="px-3.5 py-3 rounded-lg bg-[#eff6ff] text-[#6b7280] text-[13px]">No stones found for this variant</div>
            ) : (
              <div className="grid gap-2.5">
                <StoneHeaderRow />
                {stones.map(stone => (
                  <StoneRow key={stone.id ?? `${variant.variant_sku}-${stone.line_no}-${stone.stone_detail_id}`} stone={stone} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Main ProductDetail ──────────────────────────────────── */
export default function ProductDetail({ toast }) {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [product, setProduct]   = useState(null)
  const [loading, setLoading]   = useState(true)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    getProduct(productId)
      .then(setProduct)
      .catch(() => toast?.('Failed to load product', 'error'))
      .finally(() => setLoading(false))
  }, [productId])

  useEffect(() => { if (product) document.title = `${product.product_name} - StackLogix` }, [product])

  const images = useMemo(() => product?.images || [], [product])
  const heroImage = images[activeImage]?.image_url || product?.image_url
  const stonesByVariant = useMemo(() => {
    const grouped = new Map()
    for (const stone of product?.stone_details || []) {
      const key = stone.variant_sku || 'unknown'
      if (!grouped.has(key)) grouped.set(key, [])
      grouped.get(key).push(stone)
    }
    return grouped
  }, [product])

  if (loading) return <Spinner />
  if (!product) return <div className="text-center py-12 text-txt-muted text-sm">Product not found</div>

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-[13px] text-txt-faint mb-3">
        <Link to="/" className="text-txt-faint hover:text-txt transition-colors">Dashboard</Link>
        <ChevronRight size={12} />
        <Link to="/products" className="text-txt-faint hover:text-txt transition-colors">Products</Link>
        <ChevronRight size={12} />
        <span className="text-txt font-semibold">{product.product_name}</span>
      </div>
      <button className="flex items-center gap-1.5 px-3 py-1.5 mb-4 text-sm text-txt-muted hover:text-txt border border-border rounded-sm bg-transparent transition-all"
        onClick={() => navigate(-1)}>
        <ArrowLeft size={14}/> Back to Products
      </button>

      {/* Hero card */}
      <div className="bg-surface border border-border rounded-lg shadow-card overflow-hidden mb-4">
        <div className="grid grid-cols-[360px_1fr]">
          {/* Image panel */}
          <div className="border-r border-border bg-[#faf8f2] p-5">
            <div className="h-[320px] rounded-xl bg-surface border border-border flex items-center justify-center overflow-hidden">
              {heroImage
                ? <img src={heroImage} alt={product.product_name} className="w-full h-full object-contain" />
                : <div className="text-center text-txt-faint"><ImageIcon size={42}/><div className="mt-2 text-[13px]">No product image</div></div>}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto">
                {images.map((img, idx) => (
                  <button key={`${img.id??'img'}-${idx}`} onClick={() => setActiveImage(idx)}
                    className="w-[70px] h-[70px] p-0 rounded-lg overflow-hidden cursor-pointer bg-surface transition-all"
                    style={{ border: activeImage===idx ? '2px solid #D4AF37' : '1px solid var(--color-border)' }}>
                    <img src={img.image_url} alt={`${product.product_name} ${idx+1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info panel */}
          <div className="p-6">
            <div className="flex items-center gap-2.5 flex-wrap mb-2">
              <h1 className="m-0 text-[24px] font-extrabold text-txt">{product.product_name}</h1>
              <Badge value={product.status||'ACTIVE'} />
              {product.category && <Badge value={product.category} />}
            </div>
            <div className="font-mono text-xs text-txt-faint mb-4">{product.design_code}</div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                ['Category',     product.category||'-'],
                ['Occasion',     product.occasion||'-'],
                ['Gender',       product.gender||'-'],
                ['Master Image', product.image_url?'Available':'Not set'],
                ['Last Update',  fmtDate(product.last_update_date)],
                ['Created',      fmtDate(product.created_at)],
                ['Updated',      fmtDate(product.updated_at)],
              ].map(([label, value]) => <InfoCell key={label} label={label} value={value} />)}
            </div>

            <div className="grid grid-cols-4 gap-3">
              <StatCard label="Total Orders"  value={product.stats?.total_orders??0}      accent="#3b82f6" />
              <StatCard label="Units Ordered" value={product.stats?.total_units_ordered??0} accent="#10b981" />
              <StatCard label="Variants"      value={product.stats?.variant_count??0}     accent="#D4AF37" />
              <StatCard label="Order Value"   value={formatINR(product.stats?.total_order_value??0)} accent="#8b5cf6" />
            </div>
          </div>
        </div>
      </div>

      {/* Variants card */}
      <div className=" rounded-lg  overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3 mb-2 bg-surface border-b border-border">
          <Boxes size={15} className="text-gold" />
          <span className="text-sm font-semibold text-txt bg-">Variants, Pricing &amp; Stone Details</span>
        </div>
        {!product.variants?.length ? (
          <div className="text-center py-10 text-txt-muted"><Package size={30} className="mx-auto mb-2 opacity-30"/><p className="text-sm">No variants found for this product</p></div>
        ) : (
          <div className="p-4.5 grid gap-4" /*style={{ background:'linear-gradient(180deg,rgba(212,175,55,.04),rgba(255,255,255,1))' }}*/>
            {product.variants.map(variant => (
              <VariantCard key={variant.variant_sku} variant={variant} stones={stonesByVariant.get(variant.variant_sku)||[]} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

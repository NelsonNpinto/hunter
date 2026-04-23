import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, ChevronRight, ChevronDown, ChevronUp, Image as ImageIcon, Package, Gem, Boxes } from 'lucide-react'
import { getProduct } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINR, fmtDate } from '../utils'

function StatCard({ label, value, accent = '#D4AF37' }) {
  return (
    <div style={{ background: '#fff', border: '1px solid var(--color-border)', borderRadius: 12, padding: '16px 18px' }}>
      <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: accent }}>{value}</div>
    </div>
  )
}

function EmptyPanel({ icon: Icon, text }) {
  return (
    <div className="empty-state" style={{ padding: '28px 16px' }}>
      <Icon size={30} />
      <p>{text}</p>
    </div>
  )
}

function StoneRow({ stone }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, .8fr) minmax(0, .8fr) minmax(0, 1fr) auto',
        gap: 10,
        alignItems: 'center',
        padding: '10px 12px',
        borderRadius: 10,
        background: '#f8fbff',
        border: '1px solid #dbeafe',
      }}
    >
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#1f2937' }}>
          {stone.stone_type || '-'} {stone.stone_shape ? `- ${stone.stone_shape}` : ''}
        </div>
        <div style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>
          Quality {stone.quality_label || stone.quality_id || '-'} {stone.setting_type ? `- ${stone.setting_type}` : ''}
        </div>
      </div>
      <div style={{ fontSize: 12, color: '#4b5563' }}>
        {stone.pieces ?? '-'} pcs
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
          {stone.size_mm || '-'} mm
        </div>
      </div>
      <div style={{ fontSize: 12, color: '#4b5563' }}>
        {stone.carats_total ?? '-'} ct
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
          ptr {stone.pointer_ct_pc ?? '-'}
        </div>
      </div>
      <div style={{ fontSize: 12, color: '#4b5563' }}>
        {stone.clarity || '-'}
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
          {stone.color || '-'}
        </div>
      </div>
      <div style={{ fontSize: 12, color: '#4b5563' }}>
        {stone.cut || '-'}
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
          {formatINR(stone.rate_per_carat)} / ct
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.05em' }}>Amount</div>
        <div style={{ fontSize: 14, fontWeight: 800, color: '#1d4ed8', whiteSpace: 'nowrap' }}>
          {formatINR(stone.diamond_amount)}
        </div>
      </div>
    </div>
  )
}

function StoneHeaderRow() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, .8fr) minmax(0, .8fr) minmax(0, 1fr) auto',
        gap: 10,
        alignItems: 'center',
        padding: '0 12px 6px',
        fontSize: 10,
        fontWeight: 700,
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: '.06em',
      }}
    >
      <div>Stone</div>
      <div>Pieces / Size</div>
      <div>Carats</div>
      <div>Clarity / Color</div>
      <div>Cut / Rate</div>
      <div style={{ textAlign: 'right' }}>Amount</div>
    </div>
  )
}

function VariantCard({ variant, stones }) {
  const [open, setOpen] = useState(false)

  return (
    <div
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 14,
        overflow: 'hidden',
        background: '#fff',
        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          padding: '14px 18px',
          background: 'linear-gradient(90deg, rgba(212,175,55,.14), rgba(59,130,246,.08))',
          borderBottom: open ? '1px solid var(--color-border)' : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          cursor: 'pointer',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#6b7280', lineHeight: 0 }}>
            {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
          <div>
            <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>{variant.variant_sku}</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1f2937' }}>
              {variant.karat || '-'} {variant.metal_type ? `- ${variant.metal_type.replaceAll('_', ' ')}` : ''}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {stones.length > 0 && (
            <span style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', background: '#dbeafe', padding: '4px 8px', borderRadius: 999 }}>
              {stones.length} stone{stones.length > 1 ? 's' : ''}
            </span>
          )}
          {variant.product_type && <Badge value={variant.product_type} />}
          {variant.certification && <Badge value={variant.certification} />}
          {variant.diamond_quality && <Badge value={variant.diamond_quality} />}
        </div>
      </div>

      {open && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr .95fr' }}>
            <div style={{ padding: 18, borderRight: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>Material Details</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                {[
                  ['Gross Weight', variant.gross_weight_gm != null ? `${variant.gross_weight_gm} gm` : '-'],
                  ['Metal Weight', variant.metal_weight_gm != null ? `${variant.metal_weight_gm} gm` : '-'],
                  ['Finding Weight', variant.finding_weight_gm != null ? `${variant.finding_weight_gm} gm` : '-'],
                  ['Gold Rate', variant.gold_rate_per_gm != null ? `${formatINR(variant.gold_rate_per_gm)}/gm` : '-'],
                  ['Total Carats', variant.total_carats != null ? `${variant.total_carats} ct` : '-'],
                  ['Diamond Amount', variant.diamond_amount != null ? formatINR(variant.diamond_amount) : '-'],
                ].map(([label, value]) => (
                  <div key={label} style={{ background: '#fafafa', borderRadius: 10, padding: '10px 12px', border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: 18, background: 'linear-gradient(180deg, rgba(245,158,11,.06), rgba(255,255,255,1))' }}>
              <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>Pricing Summary</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {[
                  ['Gold Amount', variant.gold_amount, '#92400e'],
                  ['Making Charges', variant.making_charges, '#6b7280'],
                  ['Labour Charge', variant.labour_charge, '#6b7280'],
                  ['Base Price', variant.base_price, '#1f2937'],
                ].map(([label, value, color]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: '#6b7280' }}>{label}</span>
                    <span style={{ fontWeight: 600, color }}>{formatINR(value)}</span>
                  </div>
                ))}
                <div style={{ marginTop: 6, paddingTop: 10, borderTop: '1px dashed #d1d5db', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>Selling Price</span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: '#B8860B' }}>{formatINR(variant.selling_price)}</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding: 18, borderTop: '1px solid var(--color-border)', background: 'linear-gradient(180deg, rgba(219,234,254,.38), rgba(255,255,255,1))' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Gem size={14} color="#2563eb" />
              <span style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700 }}>
                Diamond Stone Details
              </span>
            </div>
            {!stones.length ? (
              <div style={{ padding: '12px 14px', borderRadius: 10, background: '#eff6ff', color: '#6b7280', fontSize: 13 }}>
                No stones found for this variant
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                <StoneHeaderRow />
                {stones.map((stone) => (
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

export default function ProductDetail({ toast }) {
  const { productId } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    getProduct(productId)
      .then(setProduct)
      .catch(() => toast?.('Failed to load product', 'error'))
      .finally(() => setLoading(false))
  }, [productId, toast])

  useEffect(() => {
    if (product) {
      document.title = `${product.product_name} - StackLogix`
    }
  }, [product])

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
  if (!product) return <div className="empty-state"><p>Product not found</p></div>

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#9ca3af', marginBottom: 12 }}>
        <Link to="/" style={{ color: '#9ca3af', textDecoration: 'none' }}>Dashboard</Link>
        <ChevronRight size={12} />
        <Link to="/products" style={{ color: '#9ca3af', textDecoration: 'none' }}>Products</Link>
        <ChevronRight size={12} />
        <span style={{ color: '#1f2937', fontWeight: 600 }}>{product.product_name}</span>
      </div>

      <button className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate(-1)}>
        <ArrowLeft size={14} /> Back to Products
      </button>

      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 0 }}>
          <div style={{ borderRight: '1px solid var(--color-border)', background: '#faf8f2', padding: 20 }}>
            <div style={{ height: 320, borderRadius: 14, background: '#fff', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {heroImage ? (
                <img src={heroImage} alt={product.product_name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              ) : (
                <div style={{ textAlign: 'center', color: '#9ca3af' }}>
                  <ImageIcon size={42} />
                  <div style={{ marginTop: 8, fontSize: 13 }}>No product image</div>
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 10, marginTop: 12, overflowX: 'auto' }}>
                {images.map((img, idx) => (
                  <button
                    key={`${img.id ?? 'img'}-${idx}`}
                    onClick={() => setActiveImage(idx)}
                    style={{
                      width: 68,
                      height: 68,
                      padding: 0,
                      borderRadius: 10,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: activeImage === idx ? '2px solid #D4AF37' : '1px solid var(--color-border)',
                      background: '#fff',
                    }}
                  >
                    <img src={img.image_url} alt={`${product.product_name} ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#1f2937' }}>{product.product_name}</h1>
              <Badge value={product.status || 'ACTIVE'} />
              {product.category && <Badge value={product.category} />}
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#9ca3af', marginBottom: 18 }}>{product.design_code}</div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
              <div style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>Category</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{product.category || '-'}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>Occasion</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{product.occasion || '-'}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>Gender</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{product.gender || '-'}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>Master Image</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{product.image_url ? 'Available' : 'Not set'}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>Created</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{fmtDate(product.created_at)}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>Updated</div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{fmtDate(product.updated_at)}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              <StatCard label="Total Orders" value={product.stats?.total_orders ?? 0} accent="#3b82f6" />
              <StatCard label="Units Ordered" value={product.stats?.total_units_ordered ?? 0} accent="#10b981" />
              <StatCard label="Variants" value={product.stats?.variant_count ?? 0} accent="#D4AF37" />
              <StatCard label="Order Value" value={formatINR(product.stats?.total_order_value ?? 0)} accent="#8b5cf6" />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Boxes size={15} /> Variants, Pricing & Stone Details
          </span>
        </div>
        {!product.variants?.length ? (
          <EmptyPanel icon={Package} text="No variants found for this product" />
        ) : (
          <div style={{ padding: 18, display: 'grid', gap: 16, background: 'linear-gradient(180deg, rgba(212,175,55,.04), rgba(255,255,255,1))' }}>
            {product.variants.map((variant) => (
              <VariantCard
                key={variant.variant_sku}
                variant={variant}
                stones={stonesByVariant.get(variant.variant_sku) || []}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

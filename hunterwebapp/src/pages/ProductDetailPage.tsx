import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchProductVariants, selectProductVariants, selectProductsLoading } from '../store/slices/productsSlice';
import { addToCart } from '../store/slices/cartSlice';
import { productsApi } from '../services/api';
import type { Product, ProductStoneDetail } from '../services/api';

const PASTEL_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe', '#ffedd5'];
const COUNT_OPTIONS = ['1', '2', '3', '4', '5', 'Custom'];

const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const variants = useAppSelector(selectProductVariants(productId || ''));
  const variantsLoading = useAppSelector(selectProductsLoading);

  const [product, setProduct] = useState<Product | null>(null);
  const [stoneDetail, setStoneDetail] = useState<ProductStoneDetail | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const [selectedMetal, setSelectedMetal] = useState<string>('');
  const [selectedQuality, setSelectedQuality] = useState<string>('');
  const [selectedCount, setSelectedCount] = useState<string>('1');
  const [customCount, setCustomCount] = useState<string>('');
  const [added, setAdded] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!productId) return;
    setLoadingProduct(true);
    setProductError('');
    productsApi.get(productId)
      .then(r => setProduct(r.data))
      .catch(err => setProductError(err?.response?.data?.detail || 'Failed to load product.'))
      .finally(() => setLoadingProduct(false));
    dispatch(fetchProductVariants(productId));
    productsApi.getStoneDetail(productId)
      .then(r => setStoneDetail(r.data))
      .catch(() => {});
  }, [productId, dispatch]);

  const metals = useMemo(
    () => [...new Set(variants.map(v => v.metal).filter(Boolean))] as string[],
    [variants]
  );

  const qualitiesForMetal = useMemo(
    () => selectedMetal
      ? ([...new Set(variants.filter(v => v.metal === selectedMetal).map(v => v.quality).filter(Boolean))] as string[])
      : [],
    [variants, selectedMetal]
  );

  const selectedVariant = useMemo(
    () => variants.find(v => v.metal === selectedMetal && v.quality === selectedQuality),
    [variants, selectedMetal, selectedQuality]
  );

  // Auto-select first metal when variants load
  useEffect(() => {
    if (metals.length > 0 && !selectedMetal) {
      setSelectedMetal(metals[0]);
    }
  }, [metals.join(',')]);

  // Auto-select first quality when metal changes
  useEffect(() => {
    if (selectedMetal && qualitiesForMetal.length > 0) {
      setSelectedQuality(qualitiesForMetal[0]);
    } else if (selectedMetal) {
      setSelectedQuality('');
    }
    setAdded(false);
  }, [selectedMetal]);

  const handleMetalSelect = (m: string) => {
    setSelectedMetal(m);
    setAdded(false);
  };

  const handleAddToCart = () => {
    if (!product || !selectedVariant) return;
    const productColor = PASTEL_COLORS[Math.abs(String(product.product_id).charCodeAt(0) % PASTEL_COLORS.length)];
    const productImage = !imgFailed ? (product.image_url || (product.images && product.images[0]) || undefined) : undefined;
    const qty = selectedCount === 'Custom' ? (parseInt(customCount, 10) || 1) : (parseInt(selectedCount, 10) || 1);
    dispatch(addToCart({
      id: `${product.product_id}_${Date.now()}`,
      productId: String(product.product_id),
      productName: product.product_name,
      productColor,
      productImage,
      variants: [{
        id: selectedVariant.variant_sku,
        variantSku: selectedVariant.variant_sku,
        metal: selectedVariant.metal || '',
        quality: selectedVariant.quality || '',
        weight: selectedVariant.weight || '',
        qty,
      }],
    }));
    setAdded(true);
    setToast('Added to bag!');
    setTimeout(() => setToast(''), 2000);
  };

  const color = product
    ? PASTEL_COLORS[Math.abs(String(product.product_id).charCodeAt(0) % PASTEL_COLORS.length)]
    : '#fef3c7';
  const imgSrc = product && !imgFailed ? (product.image_url || (product.images && product.images[0])) : null;

  if (loadingProduct) {
    return (
      <Layout>
        <TopBar title="Product" onBack={() => navigate(-1)} />
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '3px solid #e9e9e9', borderTop: '3px solid #ef9121', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </Layout>
    );
  }

  if (productError || !product) {
    return (
      <Layout>
        <TopBar title="Product" onBack={() => navigate(-1)} />
        <div style={{ padding: 24, maxWidth: 480, margin: '0 auto' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 24, padding: 32, textAlign: 'center' }}>
            <p style={{ color: '#ef4444', fontWeight: 700, marginBottom: 16 }}>{productError || 'Product not found'}</p>
            <button className="btn-primary" onClick={() => navigate(-1)}>Go Back</button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <TopBar title={product.product_name} onBack={() => navigate(-1)} />

      {toast && (
        <div style={{
          position: 'fixed', top: 80, right: 24,
          background: '#22c55e', color: 'white', borderRadius: 12,
          padding: '12px 20px', fontWeight: 600, zIndex: 1000,
          boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
        }}>
          {toast}
        </div>
      )}

      {/* Scrollable content with bottom padding for sticky bar */}
      <div style={{ padding: '24px 28px', maxWidth: 1000, margin: '0 auto', paddingBottom: 100 }}>

        {/* Top section: 2-column */}
        <div className="product-detail-layout" style={{ marginBottom: 24 }}>

          {/* Left: product image */}
          <div style={{
            background: imgSrc ? 'transparent' : color,
            borderRadius: 32,
            overflow: 'hidden',
            border: '8px solid white',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            aspectRatio: '1 / 1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}>
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={product.product_name}
                onError={() => setImgFailed(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1.2">
                  <path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M6 3l4 6m8-6l-4 6"/>
                </svg>
              </div>
            )}
            {/* Dot indicator */}
            <div style={{
              position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
              display: 'flex', gap: 6, alignItems: 'center',
              background: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(8px)',
              borderRadius: 50, padding: '6px 12px',
            }}>
              {[0,1,2,3].map(i => (
                <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: i === 0 ? 'white' : 'rgba(255,255,255,0.4)' }} />
              ))}
            </div>
          </div>

          {/* Right: product info card */}
          <div style={{ background: 'white', borderRadius: 32, padding: '24px 20px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 800, color: '#525252', letterSpacing: '-1px', marginBottom: 6 }}>
                {product.product_name}
              </h1>
              <p style={{ fontSize: 14, color: '#a3a3a3', fontWeight: 500, lineHeight: 1.6 }}>
                A beautifully crafted piece featuring premium quality materials and intricate design details, perfect for special occasions.
              </p>
            </div>

            {/* Info table */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {[
                { label: 'Product Name', value: product.product_name },
                { label: 'Category', value: product.category },
                { label: 'Product ID', value: `#${product.design_code}` },
                { label: 'Gender', value: product.gender },
                { label: 'Occasion', value: product.occasion },
              ].filter(row => row.value).map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: '1px solid #f5f5f5' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#525252' }}>{row.label}:</span>
                  <span style={{ fontSize: 14, fontWeight: 500, color: '#a3a3a3', textAlign: 'right', maxWidth: '55%' }}>{row.value}</span>
                </div>
              ))}
              {stoneDetail?.stone_type && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: '1px solid #f5f5f5' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#525252' }}>Stone:</span>
                  <span style={{ fontSize: 14, fontWeight: 500, color: '#a3a3a3' }}>{stoneDetail.stone_type}{stoneDetail.stone_weight ? `, ${stoneDetail.stone_weight}` : ''}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Variant selector card */}
        <div style={{ background: 'white', borderRadius: 32, padding: '24px 20px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: '#525252', letterSpacing: '-0.8px', marginBottom: 4 }}>
            Select Product Variant
          </h2>
          <p style={{ fontSize: 14, color: '#a3a3a3', marginBottom: 28 }}>
            Choose a jewelry style that aligns with your personal preferences.
          </p>

          {variantsLoading && variants.length === 0 ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}>
              <div style={{ width: 32, height: 32, border: '3px solid #e9e9e9', borderTop: '3px solid #ef9121', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            </div>
          ) : variants.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#a3a3a3', fontSize: 14 }}>
              No variants available for this product.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Two-column: Metal + Quality */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                {/* Metal */}
                <div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 10 }}>Metal</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {metals.map(m => (
                      <button
                        key={m}
                        onClick={() => handleMetalSelect(m)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 100,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 700,
                          fontFamily: 'var(--font)',
                          background: selectedMetal === m
                            ? 'linear-gradient(135deg, #db8310, #f8d57c)'
                            : '#f2f2f2',
                          color: selectedMetal === m ? 'white' : '#525252',
                          boxShadow: selectedMetal === m ? '0 3px 10px rgba(219,131,16,0.25)' : 'none',
                          transition: 'all 0.15s',
                        }}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality */}
                <div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 10 }}>Quality</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {qualitiesForMetal.length > 0 ? qualitiesForMetal.map(q => (
                      <button
                        key={q}
                        onClick={() => { setSelectedQuality(q); setAdded(false); }}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 100,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 700,
                          fontFamily: 'var(--font)',
                          background: selectedQuality === q
                            ? 'linear-gradient(135deg, #db8310, #f8d57c)'
                            : '#f2f2f2',
                          color: selectedQuality === q ? 'white' : '#525252',
                          boxShadow: selectedQuality === q ? '0 3px 10px rgba(219,131,16,0.25)' : 'none',
                          transition: 'all 0.15s',
                        }}
                      >
                        {q}
                      </button>
                    )) : (
                      <span style={{ fontSize: 13, color: '#a3a3a3' }}>Select a metal first</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Selected variant weight/price info */}
              {selectedVariant && (
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {selectedVariant.weight && (
                    <div style={{ padding: '8px 16px', background: '#f9fafb', borderRadius: 12, fontSize: 13, color: '#525252' }}>
                      <span style={{ color: '#a3a3a3' }}>Weight: </span>
                      <span style={{ fontWeight: 700 }}>{selectedVariant.weight}g</span>
                    </div>
                  )}
                  {selectedVariant.price != null && (
                    <div style={{ padding: '8px 16px', background: '#fef3c7', borderRadius: 12, fontSize: 14, fontWeight: 800, color: '#ef9121' }}>
                      ₹{selectedVariant.price.toLocaleString('en-IN')}
                    </div>
                  )}
                  <div style={{ padding: '8px 16px', background: '#f9fafb', borderRadius: 12, fontSize: 13, color: '#525252' }}>
                    <span style={{ color: '#a3a3a3' }}>Stock: </span>
                    <span style={{ fontWeight: 700, color: selectedVariant.stock_qty && selectedVariant.stock_qty > 0 ? '#22c55e' : '#ef4444' }}>
                      {selectedVariant.stock_qty || 0} units
                    </span>
                  </div>
                </div>
              )}

              {/* Item Count */}
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 10 }}>Item Count</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  {COUNT_OPTIONS.map(c => (
                    <button
                      key={c}
                      onClick={() => setSelectedCount(c)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 100,
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 14,
                        fontWeight: 700,
                        fontFamily: 'var(--font)',
                        background: selectedCount === c
                          ? 'linear-gradient(135deg, #db8310, #f8d57c)'
                          : '#f2f2f2',
                        color: selectedCount === c ? 'white' : '#525252',
                        boxShadow: selectedCount === c ? '0 3px 10px rgba(219,131,16,0.25)' : 'none',
                        transition: 'all 0.15s',
                      }}
                    >
                      {c}
                    </button>
                  ))}
                  {selectedCount === 'Custom' && (
                    <input
                      type="number"
                      min={1}
                      value={customCount}
                      onChange={e => setCustomCount(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="Enter qty"
                      style={{
                        width: 100, padding: '6px 12px', borderRadius: 10,
                        border: '1px solid #e9e9e9', fontSize: 14, fontWeight: 600,
                        color: '#525252', background: '#f9fafb',
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky bottom action bar */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        display: 'flex', gap: 12,
        padding: '16px 28px 24px',
        background: 'linear-gradient(to top, #f2f2f2 60%, rgba(242,242,242,0))',
        zIndex: 50,
        maxWidth: 1240,
        margin: '0 auto',
      }}>
        <button
          onClick={() => navigate(-1)}
          style={{
            flex: 1, padding: '14px 0', borderRadius: 32,
            border: 'none', cursor: 'pointer', fontWeight: 700,
            fontSize: 15, background: '#ffe5e5', color: '#f64f59',
            fontFamily: 'var(--font)',
          }}
        >
          Discard
        </button>
        {!added ? (
          <button
            onClick={handleAddToCart}
            disabled={!selectedVariant}
            style={{
              flex: 2, padding: '14px 0', borderRadius: 32,
              border: 'none', cursor: !selectedVariant ? 'not-allowed' : 'pointer',
              fontWeight: 700, fontSize: 15, color: 'white',
              background: !selectedVariant ? '#e9e9e9' : 'linear-gradient(147deg, #db8310 3%, #f8d57c 100%)',
              fontFamily: 'var(--font)',
            }}
          >
            Add To Bag
          </button>
        ) : (
          <button
            onClick={() => navigate('/cart')}
            style={{
              flex: 2, padding: '14px 0', borderRadius: 32,
              border: 'none', cursor: 'pointer',
              fontWeight: 700, fontSize: 15, color: 'white',
              background: 'linear-gradient(147deg, #db8310 3%, #f8d57c 100%)',
              fontFamily: 'var(--font)',
            }}
          >
            View Bag
          </button>
        )}
      </div>
    </Layout>
  );
};

export default ProductDetailPage;

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchProductVariants, selectProductVariants } from '../store/slices/productsSlice';
import { addToCart } from '../store/slices/cartSlice';
import { fetchCustomers, selectCustomers } from '../store/slices/customersSlice';
import { productsApi, ordersApi } from '../services/api';
import type { Product, ProductStoneDetail, ProductVariant } from '../services/api';

const PASTEL_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe', '#ffedd5'];

const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const variants = useAppSelector(selectProductVariants(productId || ''));

  const [product, setProduct] = useState<Product | null>(null);
  const [stoneDetail, setStoneDetail] = useState<ProductStoneDetail | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState('');
  const [selectedMetal, setSelectedMetal] = useState<string | null>(null);
  const [selectedQuality, setSelectedQuality] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [qty, setQty] = useState(1);
  const [toast, setToast] = useState('');

  const [showStoreModal, setShowStoreModal] = useState(false);
  const [selectedStoreIds, setSelectedStoreIds] = useState<Set<string>>(new Set());
  const [storeSearch, setStoreSearch] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderResults, setOrderResults] = useState<{ storeName: string; success: boolean }[]>([]);
  const [showResults, setShowResults] = useState(false);
  const customers = useAppSelector(selectCustomers);

  useEffect(() => {
    if (!productId) return;
    setLoadingProduct(true);
    setProductError('');
    productsApi.get(productId)
      .then(r => setProduct(r.data))
      .catch(err => setProductError(err?.response?.data?.detail || 'Failed to load product. Please try again.'))
      .finally(() => setLoadingProduct(false));

    dispatch(fetchProductVariants(productId));

    productsApi.getStoneDetail(productId)
      .then(r => setStoneDetail(r.data))
      .catch(() => {}); // stone detail is optional — silently ignore
  }, [productId, dispatch]);

  const metals = [...new Set(variants.map(v => v.metal).filter(Boolean))] as string[];
  const qualities = selectedMetal
    ? [...new Set(variants.filter(v => v.metal === selectedMetal).map(v => v.quality).filter(Boolean))] as string[]
    : [];
  const weights = selectedMetal && selectedQuality
    ? [...new Set(variants.filter(v => v.metal === selectedMetal && v.quality === selectedQuality).map(v => v.weight).filter(Boolean))] as string[]
    : [];

  useEffect(() => {
    if (selectedMetal && selectedQuality && weights.length > 0) {
      const v = variants.find(v => v.metal === selectedMetal && v.quality === selectedQuality && v.weight === weights[0]);
      setSelectedVariant(v || null);
    }
  }, [selectedMetal, selectedQuality, variants]);

  const handleWeightSelect = (w: string) => {
    const v = variants.find(v => v.metal === selectedMetal && v.quality === selectedQuality && v.weight === w);
    setSelectedVariant(v || null);
  };

  const handleOpenStoreModal = () => {
    dispatch(fetchCustomers());
    setSelectedStoreIds(new Set());
    setStoreSearch('');
    setOrderResults([]);
    setShowResults(false);
    setShowStoreModal(true);
  };

  const toggleStore = (id: string) => {
    setSelectedStoreIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleCreateOrders = async () => {
    if (!product || !selectedVariant || selectedStoreIds.size === 0) return;
    setOrderSubmitting(true);
    const results: { storeName: string; success: boolean }[] = [];
    for (const storeId of selectedStoreIds) {
      const store = customers.find(c => c.customer_id === storeId);
      try {
        await ordersApi.create({
          customer_id: storeId,
          items: [{
            product_id: String(product.product_id),
            product_name: product.product_name,
            metal: selectedVariant.metal || '',
            quality: selectedVariant.quality || '',
            weight: selectedVariant.weight || '',
            qty,
          }],
        });
        results.push({ storeName: store?.customer_name || storeId, success: true });
      } catch {
        results.push({ storeName: store?.customer_name || storeId, success: false });
      }
    }
    setOrderSubmitting(false);
    setOrderResults(results);
    setShowResults(true);
  };

  const handleAddToCart = () => {
    if (!product || !selectedVariant) return;
    const productColor = PASTEL_COLORS[Math.abs(String(product.product_id).charCodeAt(0) % PASTEL_COLORS.length)];
    dispatch(addToCart({
      id: `${product.product_id}_${Date.now()}`,
      productId: String(product.product_id),
      productName: product.product_name,
      productColor,
      variants: [{
        id: selectedVariant.variant_sku,
        metal: selectedVariant.metal || '',
        quality: selectedVariant.quality || '',
        weight: selectedVariant.weight || '',
        qty,
      }],
    }));
    setToast('Added to cart!');
    setTimeout(() => setToast(''), 2000);
    setTimeout(() => navigate(-1), 1500);
  };

  const color = product
    ? PASTEL_COLORS[Math.abs(String(product.product_id).charCodeAt(0) % PASTEL_COLORS.length)]
    : '#fef3c7';

  const filteredCustomers = customers.filter(c =>
    (c.customer_name || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
    (c.customer_code || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
    (c.city || '').toLowerCase().includes(storeSearch.toLowerCase())
  );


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

  if (productError || (!loadingProduct && !product)) {
    return (
      <Layout>
        <TopBar title="Product" onBack={() => navigate(-1)} />
        <div style={{ padding: 24, maxWidth: 480, margin: '0 auto' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 24, padding: 32, textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#ef4444', marginBottom: 8 }}>Product Not Found</h3>
            <p style={{ fontSize: 14, color: '#a3a3a3', marginBottom: 24 }}>
              {productError || 'This product could not be loaded.'}
            </p>
            <button className="btn-primary" onClick={() => navigate(-1)}>Go Back</button>
          </div>
        </div>
      </Layout>
    );
  }

  const p = product!;

  return (
    <Layout>
      <TopBar title={p.product_name} onBack={() => navigate(-1)} />
      <div style={{ padding: '24px 28px', maxWidth: 860, margin: '0 auto' }}>
        {toast && (
          <div style={{
            position: 'fixed',
            top: 80,
            right: 24,
            background: '#22c55e',
            color: 'white',
            borderRadius: 12,
            padding: '12px 20px',
            fontWeight: 600,
            zIndex: 1000,
            boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
          }}>
            {toast}
          </div>
        )}

        <div className="product-detail-layout">
          {/* Image placeholder */}
          <div style={{
            height: 300,
            background: color,
            borderRadius: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M6 3l4 6m8-6l-4 6"/>
            </svg>
          </div>

          {/* Product Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <p style={{ fontSize: 13, color: '#a3a3a3', fontWeight: 600, marginBottom: 4 }}>{p.design_code}</p>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: '#525252', letterSpacing: -0.5, marginBottom: 12 }}>
                {p.product_name}
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {p.category && (
                  <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: 12, fontWeight: 600, background: '#fef3c7', color: '#92400e' }}>
                    {p.category}
                  </span>
                )}
                {p.gender && (
                  <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: 12, fontWeight: 600, background: '#dbeafe', color: '#1e40af' }}>
                    {p.gender}
                  </span>
                )}
                {p.occasion && (
                  <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: 12, fontWeight: 600, background: '#dcfce7', color: '#166534' }}>
                    {p.occasion}
                  </span>
                )}
              </div>
            </div>

            {/* Variant Selectors */}
            {metals.length > 0 && (
              <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                {/* Metal */}
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 8, letterSpacing: '-0.64px' }}>METAL</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {metals.map(m => (
                      <button
                        key={m}
                        onClick={() => { setSelectedMetal(m); setSelectedQuality(null); setSelectedVariant(null); }}
                        className={`chip${selectedMetal === m ? ' active' : ''}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality */}
                {selectedMetal && qualities.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 8, letterSpacing: '-0.64px' }}>QUALITY</p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {qualities.map(q => (
                        <button
                          key={q}
                          onClick={() => { setSelectedQuality(q); setSelectedVariant(null); }}
                          className={`chip${selectedQuality === q ? ' active' : ''}`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Weight */}
                {selectedQuality && weights.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 8, letterSpacing: '-0.64px' }}>WEIGHT</p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {weights.map(w => (
                        <button
                          key={w}
                          onClick={() => handleWeightSelect(w)}
                          className={`chip${selectedVariant?.weight === w ? ' active' : ''}`}
                        >
                          {w}g
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Qty */}
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#a3a3a3', marginBottom: 8, letterSpacing: '-0.64px' }}>QUANTITY</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: '#f3f4f6', border: 'none', cursor: 'pointer',
                        fontSize: 20, fontWeight: 700, color: '#525252',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      −
                    </button>
                    <span style={{ fontSize: 18, fontWeight: 700, color: '#525252', minWidth: 30, textAlign: 'center' }}>{qty}</span>
                    <button
                      onClick={() => setQty(qty + 1)}
                      style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: 'linear-gradient(135deg, #db8310, #f8d57c)',
                        border: 'none', cursor: 'pointer',
                        fontSize: 20, fontWeight: 700, color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>

                {selectedVariant && (
                  <div style={{ padding: '12px 16px', background: '#f9fafb', borderRadius: 12, marginBottom: 12 }}>
                    <p style={{ fontSize: 13, color: '#525252' }}>
                      <span style={{ color: '#a3a3a3' }}>Stock: </span>
                      <span style={{ fontWeight: 700, color: selectedVariant.stock_qty && selectedVariant.stock_qty > 0 ? '#22c55e' : '#ef4444' }}>
                        {selectedVariant.stock_qty || 0} units
                      </span>
                    </p>
                  </div>
                )}

                <button className="btn-primary" onClick={handleAddToCart} disabled={!selectedVariant} style={{ width: '100%', fontSize: 15 }}>
                  Add to Cart
                </button>
                <button
                  onClick={handleOpenStoreModal}
                  disabled={!selectedVariant}
                  style={{
                    width: '100%', fontSize: 15, marginTop: 10,
                    padding: '13px 0', borderRadius: 100, border: 'none',
                    cursor: !selectedVariant ? 'not-allowed' : 'pointer',
                    fontWeight: 700,
                    background: !selectedVariant ? '#e9e9e9' : 'linear-gradient(135deg, #1e40af, #3b82f6)',
                    color: !selectedVariant ? '#a3a3a3' : 'white',
                    transition: 'opacity 0.2s',
                  }}
                >
                  Create Orders for Stores
                </button>
              </div>
            )}

            {variants.length === 0 && !loadingProduct && (
              <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', textAlign: 'center', color: '#a3a3a3' }}>
                No variants available
              </div>
            )}
          </div>
        </div>

        {/* Store Selection Modal */}
      {showStoreModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'flex-end',
        }} onClick={e => { if (e.target === e.currentTarget) setShowStoreModal(false); }}>
          <div style={{
            width: '100%', maxWidth: 600, margin: '0 auto',
            background: 'white', borderRadius: '24px 24px 0 0',
            maxHeight: '85vh', display: 'flex', flexDirection: 'column',
            boxShadow: '0 -8px 40px rgba(0,0,0,0.18)',
          }}>
            {/* Modal Header */}
            <div style={{ padding: '20px 24px 0', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800, color: '#525252', marginBottom: 2 }}>Select Stores</h2>
                  <p style={{ fontSize: 13, color: '#a3a3a3' }}>
                    {selectedStoreIds.size > 0 ? `${selectedStoreIds.size} store${selectedStoreIds.size > 1 ? 's' : ''} selected` : 'Choose stores to create orders'}
                  </p>
                </div>
                <button
                  onClick={() => setShowStoreModal(false)}
                  style={{ width: 36, height: 36, borderRadius: '50%', background: '#f3f4f6', border: 'none', cursor: 'pointer', fontSize: 18, color: '#525252', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >×</button>
              </div>

              {/* Order Summary Chip */}
              {selectedVariant && (
                <div style={{ background: '#fef3c7', borderRadius: 12, padding: '10px 14px', marginBottom: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: '#92400e', fontWeight: 600 }}>{p.product_name}</span>
                  <span style={{ fontSize: 12, color: '#a3a3a3' }}>·</span>
                  <span style={{ fontSize: 12, color: '#92400e', fontWeight: 600 }}>{selectedVariant.metal} · {selectedVariant.quality} · {selectedVariant.weight}g</span>
                  <span style={{ fontSize: 12, color: '#a3a3a3' }}>·</span>
                  <span style={{ fontSize: 12, color: '#92400e', fontWeight: 600 }}>Qty: {qty}</span>
                </div>
              )}

              {/* Search */}
              <div style={{ position: 'relative', marginBottom: 12 }}>
                <svg style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  value={storeSearch}
                  onChange={e => setStoreSearch(e.target.value)}
                  placeholder="Search stores by name, code, or city…"
                  style={{
                    width: '100%', padding: '10px 12px 10px 36px',
                    borderRadius: 12, border: '1px solid #e9e9e9',
                    fontSize: 14, outline: 'none', color: '#525252',
                    boxSizing: 'border-box',
                  }}
                  autoFocus
                />
              </div>

              {filteredCustomers.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                  <button
                    onClick={() => {
                      if (selectedStoreIds.size === filteredCustomers.length) {
                        setSelectedStoreIds(new Set());
                      } else {
                        setSelectedStoreIds(new Set(filteredCustomers.map(c => c.customer_id)));
                      }
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#ef9121', fontWeight: 600 }}
                  >
                    {selectedStoreIds.size === filteredCustomers.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
              )}
            </div>

            {/* Store List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
              {showResults ? (
                <div style={{ padding: '8px 0 16px' }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#525252', marginBottom: 12 }}>Order Results</h3>
                  {orderResults.map((r, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px', borderRadius: 12, marginBottom: 8,
                      background: r.success ? '#dcfce7' : '#fef2f2',
                    }}>
                      {r.success ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      )}
                      <div>
                        <p style={{ fontSize: 14, fontWeight: 700, color: r.success ? '#166534' : '#ef4444' }}>{r.storeName}</p>
                        <p style={{ fontSize: 12, color: r.success ? '#16a34a' : '#dc2626' }}>{r.success ? 'Order created successfully' : 'Failed to create order'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0', color: '#a3a3a3' }}>
                  <p style={{ fontSize: 14 }}>No stores found</p>
                </div>
              ) : (
                filteredCustomers.map(store => {
                  const isSelected = selectedStoreIds.has(store.customer_id);
                  return (
                    <div
                      key={store.customer_id}
                      onClick={() => toggleStore(store.customer_id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 14,
                        padding: '12px 14px', borderRadius: 14, marginBottom: 8,
                        cursor: 'pointer',
                        border: `2px solid ${isSelected ? '#ef9121' : '#f3f4f6'}`,
                        background: isSelected ? '#fef3c7' : '#f9fafb',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{
                        width: 20, height: 20, borderRadius: 6, flexShrink: 0,
                        border: `2px solid ${isSelected ? '#ef9121' : '#d1d5db'}`,
                        background: isSelected ? '#ef9121' : 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.15s',
                      }}>
                        {isSelected && (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 14, fontWeight: 700, color: '#525252', marginBottom: 2 }}>{store.customer_name}</p>
                        <p style={{ fontSize: 12, color: '#a3a3a3' }}>{store.customer_code}{store.city ? ` · ${store.city}` : ''}</p>
                      </div>
                      {store.customer_type && (
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 100, background: '#dbeafe', color: '#1e40af', flexShrink: 0 }}>
                          {store.customer_type}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '14px 24px 28px', flexShrink: 0, borderTop: '1px solid #f3f4f6' }}>
              {showResults ? (
                <button
                  className="btn-primary"
                  style={{ width: '100%', fontSize: 15 }}
                  onClick={() => {
                    setShowStoreModal(false);
                    const successCount = orderResults.filter(r => r.success).length;
                    if (successCount > 0) {
                      setToast(`${successCount} order${successCount > 1 ? 's' : ''} created!`);
                      setTimeout(() => setToast(''), 3000);
                    }
                  }}
                >
                  Done
                </button>
              ) : (
                <button
                  onClick={handleCreateOrders}
                  disabled={selectedStoreIds.size === 0 || orderSubmitting}
                  style={{
                    width: '100%', fontSize: 15,
                    padding: '13px 0', borderRadius: 100, border: 'none',
                    cursor: selectedStoreIds.size === 0 || orderSubmitting ? 'not-allowed' : 'pointer',
                    fontWeight: 700, color: 'white',
                    background: selectedStoreIds.size === 0 ? '#e9e9e9' : 'linear-gradient(135deg, #db8310, #f8d57c)',
                    transition: 'opacity 0.2s',
                  }}
                >
                  {orderSubmitting
                    ? 'Creating orders…'
                    : selectedStoreIds.size === 0
                    ? 'Select at least one store'
                    : `Create ${selectedStoreIds.size} Order${selectedStoreIds.size > 1 ? 's' : ''}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ÷≥ */}
        {stoneDetail && (
          <div style={{ marginTop: 24, background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', marginBottom: 16 }}>STONE DETAILS</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {[
                { label: 'Stone Type', value: stoneDetail.stone_type },
                { label: 'Stone Weight', value: stoneDetail.stone_weight },
                { label: 'Stone Quality', value: stoneDetail.stone_quality },
              ].map(({ label, value }) => value && (
                <div key={label} style={{ background: '#f9fafb', borderRadius: 12, padding: 16 }}>
                  <p style={{ fontSize: 12, color: '#a3a3a3', fontWeight: 600, marginBottom: 4 }}>{label}</p>
                  <p style={{ fontSize: 15, color: '#525252', fontWeight: 700 }}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ProductDetailPage;

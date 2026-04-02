import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { productsApi } from '../api';
import { fetchProducts, setPage } from '../store/productsSlice';
import type { RootState, AppDispatch } from '../store';

interface Product {
  product_id: string;
  product_name?: string;
  category?: string;
  sub_category?: string;
  metal_type?: string;
  purity?: string;
  base_price?: number;
  status?: string;
  [key: string]: any;
}

interface Variant {
  variant_sku: string;
  variant_name?: string;
  weight?: number;
  price?: number;
  stock_qty?: number;
  [key: string]: any;
}

const PAGE_SIZE = 20;

export default function Products() {
  const dispatch = useDispatch<AppDispatch>();
  const { items: products, status, total, page, totalPages } = useSelector((s: RootState) => s.products);
  const loading = status === 'idle' || status === 'loading';

  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [variantsLoading, setVariantsLoading] = useState(false);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchProducts({ page, pageSize: PAGE_SIZE }));
  }, [status, dispatch]);

  useEffect(() => {
    dispatch(fetchProducts({ page, pageSize: PAGE_SIZE }));
  }, [page, dispatch]);

  const openDetail = (product: Product) => {
    setSelectedProduct(product);
    setVariants([]);
    setVariantsLoading(true);
    productsApi.getVariants(product.product_id)
      .then(res => setVariants(res.data.items ?? []))
      .catch(() => setVariants([]))
      .finally(() => setVariantsLoading(false));
  };

  const filtered = products.filter(p =>
    (p.product_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (p.product_id ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (p.category ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            Browse catalogue · {total} product{total !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selectedProduct ? '1fr 380px' : '1fr', gap: 24 }}>
        {/* List */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <input
              className="input"
              placeholder="🔍  Search by name, ID or category..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ maxWidth: 360 }}
            />
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
              <div className="spinner" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 40 }}>💎</div>
              <p>{search ? 'No products match your search' : 'No products found'}</p>
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Metal</th>
                      <th>Purity</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(product => (
                      <tr
                        key={product.product_id}
                        style={{ cursor: 'pointer', background: selectedProduct?.product_id === product.product_id ? 'var(--cream-bg)' : undefined }}
                        onClick={() => openDetail(product)}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                              width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                              background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 18,
                            }}>💎</div>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>{product.product_name || product.product_id}</div>
                              <div style={{ color: 'var(--muted)', fontSize: 12 }}>{product.product_id}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ color: 'var(--muted)', fontSize: 13 }}>{product.category || '—'}</td>
                        <td style={{ color: 'var(--muted)', fontSize: 13 }}>{product.metal_type || '—'}</td>
                        <td style={{ color: 'var(--muted)', fontSize: 13 }}>{product.purity || '—'}</td>
                        <td>
                          <span className={`badge ${product.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>
                            {product.status || 'N/A'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={e => { e.stopPropagation(); openDetail(product); }}
                          >
                            Variants →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={page === 1}
                    onClick={() => dispatch(setPage(Math.max(1, page - 1)))}
                  >← Prev</button>
                  <span style={{ color: 'var(--muted)', fontSize: 13 }}>Page {page} of {totalPages}</span>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={page === totalPages}
                    onClick={() => dispatch(setPage(Math.min(totalPages, page + 1)))}
                  >Next →</button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Variants detail panel */}
        {selectedProduct && (
          <div className="card" style={{ alignSelf: 'flex-start', borderRadius: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>Variants</h3>
              <button
                style={{ background: 'var(--border-light)', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-secondary)', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setSelectedProduct(null)}
              >✕</button>
            </div>

            <div style={{
              padding: '14px 16px', borderRadius: 14, background: 'var(--cream-bg)', marginBottom: 18,
            }}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{selectedProduct.product_name || selectedProduct.product_id}</div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                {[selectedProduct.category, selectedProduct.metal_type, selectedProduct.purity].filter(Boolean).join(' · ')}
              </div>
            </div>

            {variantsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
                <div className="spinner" />
              </div>
            ) : variants.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 0' }}>
                <div style={{ fontSize: 32 }}>📦</div>
                <p>No variants found</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {variants.map(v => (
                  <div key={v.variant_sku} style={{
                    padding: '12px 14px', borderRadius: 12, background: 'var(--border-light)',
                    border: '1px solid var(--border)',
                  }}>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>{v.variant_name || v.variant_sku}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>SKU: {v.variant_sku}</div>
                    {v.weight !== undefined && <div style={{ color: 'var(--muted)', fontSize: 12 }}>Weight: {v.weight}g</div>}
                    {v.stock_qty !== undefined && <div style={{ color: 'var(--muted)', fontSize: 12 }}>Stock: {v.stock_qty}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

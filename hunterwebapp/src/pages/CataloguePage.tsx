import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchProducts, selectProducts, selectProductsLoading, selectProductsPage, selectProductsPages } from '../store/slices/productsSlice';
import type { Product } from '../services/api';

const CATEGORIES = [
  { name: 'Rings', color: '#fef3c7' },
  { name: 'Necklaces', color: '#dbeafe' },
  { name: 'Earrings', color: '#fce7f3' },
  { name: 'Bracelets', color: '#dcfce7' },
  { name: 'Bangles', color: '#ede9fe' },
  { name: 'Pendants', color: '#ffedd5' },
  { name: 'Chains', color: '#ecfdf5' },
  { name: 'Anklets', color: '#fdf4ff' },
];

const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const navigate = useNavigate();
  return (
    <div
      onClick={() => navigate(`/product/${product.product_id}`)}
      style={{
        background: 'white',
        borderRadius: 20,
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.08)'; }}
    >
      <div style={{
        height: 120,
        background: '#f0f0f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M6 3l4 6m8-6l-4 6"/>
        </svg>
      </div>
      <div style={{ padding: '12px 14px' }}>
        <p style={{ fontSize: 11, fontWeight: 600, color: '#a3a3a3', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {product.design_code}
        </p>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#525252', marginBottom: 8, lineHeight: 1.3 }}>
          {product.product_name}
        </h3>
        {product.category && (
          <span style={{
            padding: '3px 10px',
            borderRadius: 100,
            fontSize: 11,
            fontWeight: 600,
            background: '#f0f0f0',
            color: '#737373',
          }}>
            {product.category}
          </span>
        )}
      </div>
    </div>
  );
};

const getPageNumbers = (current: number, total: number): (number | '...')[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '...')[] = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
};

const CataloguePage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectProducts);
  const loading = useAppSelector(selectProductsLoading);
  const currentPage = useAppSelector(selectProductsPage);
  const totalPages = useAppSelector(selectProductsPages);
  const [search, setSearch] = useState('');

  useEffect(() => {
    dispatch(fetchProducts({ page: 1, pageSize: 20 }));
  }, [dispatch]);

  const goToPage = (page: number) => {
    dispatch(fetchProducts({ page, pageSize: 20 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  const filtered = products.filter(p => {
    const q = search.toLowerCase();
    return (
      (p.product_name || '').toLowerCase().includes(q) ||
      (p.design_code || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <Layout>
      <TopBar title="Catalogue" />
      <div style={{ padding: '24px 28px' }}>
        {/* Categories */}
        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', marginBottom: 16 }}>
            CATEGORIES
          </h2>
          <div className="categories-grid">
            {CATEGORIES.map(cat => (
              <div
                key={cat.name}
                onClick={() => navigate(`/catalogue/${cat.name.toLowerCase()}`)}
                style={{
                  background: cat.color,
                  borderRadius: 20,
                  padding: '20px 16px',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'transform 0.15s',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
              >
                <div style={{ fontSize: 20, fontWeight: 800, color: 'rgba(0,0,0,0.35)', marginBottom: 8 }}>
                  {cat.name.charAt(0)}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#525252' }}>{cat.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* All Products */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px' }}>
              ALL PRODUCTS {search && filtered.length > 0 && <span style={{ color: '#c0c0c0', fontWeight: 500 }}>({filtered.length})</span>}
            </h2>
            <div style={{ position: 'relative', width: 280 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" strokeWidth="2" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, code, category..."
                className="input-field"
                style={{ paddingLeft: 40, borderRadius: 100, fontSize: 13, background: 'white' }}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#a3a3a3', fontSize: 16, lineHeight: 1, padding: 2 }}
                >
                  ×
                </button>
              )}
            </div>
          </div>
          {loading ? (
            <div className="products-grid">
              {[1,2,3,4,5,6,7,8].map(i => (
                <div key={i} style={{ background: 'white', borderRadius: 20, height: 180, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', animation: 'pulse 1.5s ease-in-out infinite' }} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, background: 'white', borderRadius: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#e9e9e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M6 3l4 6m8-6l-4 6"/>
                </svg>
              </div>
              <p style={{ color: '#a3a3a3', fontSize: 16 }}>
                {search ? `No products matching "${search}"` : 'No products available'}
              </p>
              {search && (
                <button className="btn-secondary" style={{ marginTop: 16 }} onClick={() => setSearch('')}>Clear search</button>
              )}
            </div>
          ) : (
            <>
              <div className="products-grid">
                {filtered.map(p => (
                  <ProductCard key={p.product_id} product={p} />
                ))}
              </div>
              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', marginTop: 32, flexWrap: 'wrap' }}>
                  {/* Prev */}
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage <= 1}
                    style={{
                      width: 36, height: 36,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: currentPage <= 1 ? '#f3f4f6' : 'white',
                      color: currentPage <= 1 ? '#d1d5db' : '#525252',
                      border: '1px solid #e9e9e9',
                      borderRadius: 10,
                      cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                  </button>

                  {/* Page numbers */}
                  {pageNumbers.map((page, idx) =>
                    page === '...' ? (
                      <span key={`ellipsis-${idx}`} style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a3a3a3', fontSize: 14, fontWeight: 600 }}>
                        …
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => goToPage(page as number)}
                        style={{
                          width: 36, height: 36,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: currentPage === page ? 'linear-gradient(135deg, #db8310, #f8d57c)' : 'white',
                          color: currentPage === page ? 'white' : '#525252',
                          border: currentPage === page ? 'none' : '1px solid #e9e9e9',
                          borderRadius: 10,
                          fontWeight: 700,
                          fontSize: 14,
                          cursor: 'pointer',
                          transition: 'all 0.15s',
                          boxShadow: currentPage === page ? '0 4px 12px rgba(219,131,16,0.35)' : 'none',
                        }}
                      >
                        {page}
                      </button>
                    )
                  )}

                  {/* Next */}
                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    style={{
                      width: 36, height: 36,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: currentPage >= totalPages ? '#f3f4f6' : 'white',
                      color: currentPage >= totalPages ? '#d1d5db' : '#525252',
                      border: '1px solid #e9e9e9',
                      borderRadius: 10,
                      cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default CataloguePage;

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchProducts, selectProducts, selectProductsLoading, selectProductsPage, selectProductsPages } from '../store/slices/productsSlice';
import type { Product } from '../services/api';

const PASTEL_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe', '#ffedd5'];
const METALS = ['All', 'Gold', 'Silver', 'Platinum'];

const ProductCard: React.FC<{ product: Product; index: number }> = ({ product, index }) => {
  const navigate = useNavigate();
  const color = PASTEL_COLORS[index % PASTEL_COLORS.length];
  const imgSrc = product.image_url || (product.images && product.images[0]);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      onClick={() => navigate(`/product/${product.product_id}`)}
      style={{
        background: 'white',
        borderRadius: 20,
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'transform 0.15s',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
    >
      <div style={{ height: 140, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
        {imgSrc && !imgFailed ? (
          <img
            src={imgSrc}
            alt={product.product_name}
            onError={() => setImgFailed(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M6 3l4 6m8-6l-4 6"/>
          </svg>
        )}
      </div>
      <div style={{ padding: '12px 14px' }}>
        <p style={{ fontSize: 11, fontWeight: 600, color: '#a3a3a3', marginBottom: 4, textTransform: 'uppercase' }}>
          {product.design_code}
        </p>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: '#525252', marginBottom: 8 }}>
          {product.product_name}
        </h3>
        {product.category && (
          <span style={{ padding: '3px 10px', borderRadius: 100, fontSize: 11, fontWeight: 600, background: '#fef3c7', color: '#92400e' }}>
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

const ProductListPage: React.FC = () => {
  const { category } = useParams<{ category: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const products = useAppSelector(selectProducts);
  const loading = useAppSelector(selectProductsLoading);
  const currentPage = useAppSelector(selectProductsPage);
  const totalPages = useAppSelector(selectProductsPages);
  const [selectedMetal, setSelectedMetal] = useState('All');

  const categoryLabel = category ? category.charAt(0).toUpperCase() + category.slice(1) : '';

  useEffect(() => {
    dispatch(fetchProducts({ page: 1, pageSize: 20, category: category }));
  }, [dispatch, category]);

  const goToPage = (page: number) => {
    dispatch(fetchProducts({ page, pageSize: 20, category }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  const filtered = selectedMetal === 'All' ? products : products.filter(p =>
    p.product_name.toLowerCase().includes(selectedMetal.toLowerCase())
  );

  return (
    <Layout>
      <TopBar title={categoryLabel} onBack={() => navigate('/catalogue')} />
      <div style={{ padding: '24px 28px' }}>
        {/* Metal filter chips */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          {METALS.map(metal => (
            <button
              key={metal}
              onClick={() => setSelectedMetal(metal)}
              className={`chip${selectedMetal === metal ? ' active' : ''}`}
            >
              {metal}
            </button>
          ))}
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
            <p style={{ color: '#a3a3a3', fontSize: 16 }}>No products in this category</p>
          </div>
        ) : (
          <>
            <div className="products-grid" style={{ marginBottom: 24 }}>
              {filtered.map((p, i) => (
                <ProductCard key={p.product_id} product={p} index={i} />
              ))}
            </div>
            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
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
    </Layout>
  );
};

export default ProductListPage;

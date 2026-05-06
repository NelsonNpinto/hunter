import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectCartItems, selectCartCount, removeFromCart, clearCart } from '../store/slices/cartSlice';
import { fetchCustomers, selectCustomers } from '../store/slices/customersSlice';

const ConfirmDialog: React.FC<{
  title: string;
  message: string;
  confirmLabel: string;
  confirmDanger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ title, message, confirmLabel, confirmDanger, onConfirm, onCancel }) => (
  <div style={{
    position: 'fixed', inset: 0, zIndex: 1000,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}>
    <div style={{
      background: 'white', borderRadius: 24, padding: 28,
      width: '100%', maxWidth: 360, margin: 24,
      boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
    }}>
      <h3 style={{ fontSize: 18, fontWeight: 700, color: '#525252', marginBottom: 8 }}>{title}</h3>
      <p style={{ fontSize: 14, color: '#a3a3a3', lineHeight: 1.6, marginBottom: 24 }}>{message}</p>
      <div style={{ display: 'flex', gap: 12 }}>
        <button
          className="btn-secondary"
          style={{ flex: 1 }}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          style={{
            flex: 1, padding: '13px', borderRadius: 100, border: 'none',
            cursor: 'pointer', fontWeight: 700, fontSize: 14,
            color: 'white',
            background: confirmDanger ? '#ef4444' : 'linear-gradient(135deg, #db8310, #f8d57c)',
            fontFamily: 'var(--font)',
          }}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);
  const cartCount = useAppSelector(selectCartCount);
  const customers = useAppSelector(selectCustomers);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showDiscard, setShowDiscard] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (customers.length === 0) dispatch(fetchCustomers());
  }, [dispatch, customers.length]);

  const handleDelete = (id: string) => {
    dispatch(removeFromCart(id));
    setDeleteTargetId(null);
  };

  const handleDiscard = () => {
    dispatch(clearCart());
    setShowDiscard(false);
    navigate('/');
  };

  const handleConfirmSubmit = () => {
    if (!selectedCustomerId) {
      setSubmitError('Please select a customer first.');
      setShowSubmit(false);
      return;
    }
    const customer = customers.find(c => c.customer_id === selectedCustomerId);
    const storeName = customer?.customer_name || selectedCustomerId;
    setShowSubmit(false);
    navigate('/payment', { state: { customerId: selectedCustomerId, storeName } });
  };

  const totalVariants = cartItems.reduce((s, i) => s + i.variants.length, 0);

  return (
    <Layout>
      <TopBar
        title={`Order List${cartCount > 0 ? ` (${cartCount})` : ''}`}
      />

      <div style={{ padding: '24px 28px', maxWidth: 1100, margin: '0 auto' }}>
        {cartItems.length === 0 ? (
          <div style={{
            background: 'white', borderRadius: 24, padding: 64,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)', textAlign: 'center',
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="#e9e9e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#525252', marginBottom: 8 }}>Your cart is empty</h2>
            <p style={{ color: '#a3a3a3', marginBottom: 24 }}>Add products from the catalogue to get started.</p>
            <button className="btn-primary" onClick={() => navigate('/catalogue')}>
              Browse Catalogue
            </button>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Cart Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {cartItems.map(item => (
                <div key={item.id} style={{
                  background: 'white', borderRadius: 24, padding: 20,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                }}>
                  {/* Card header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 12,
                      background: item.productColor || '#fef3c7',
                      flexShrink: 0,
                    }} />
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#525252', flex: 1 }}>
                      {item.productName}
                    </h3>
                  </div>

                  {/* Variant table */}
                  <div style={{ borderRadius: 12, border: '1px solid #f0f0f0', overflow: 'hidden', marginBottom: 12 }}>
                    <div style={{
                      display: 'grid', gridTemplateColumns: '2.5fr 1fr 0.8fr',
                      background: '#fafafa', borderBottom: '1px solid #f0f0f0',
                      padding: '8px 12px',
                    }}>
                      {['Variant', 'Weight', 'Qty'].map(h => (
                        <span key={h} style={{ fontSize: 11, fontWeight: 700, color: '#a3a3a3' }}>{h}</span>
                      ))}
                    </div>
                    {item.variants.map((v, i) => (
                      <div key={v.id} style={{
                        display: 'grid', gridTemplateColumns: '2.5fr 1fr 0.8fr',
                        padding: '10px 12px',
                        borderBottom: i < item.variants.length - 1 ? '1px solid #f5f5f5' : 'none',
                      }}>
                        <span style={{ fontSize: 13, color: '#525252' }}>{v.metal} {v.quality}</span>
                        <span style={{ fontSize: 13, color: '#525252' }}>{v.weight}</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#525252', textAlign: 'center' }}>{v.qty}</span>
                      </div>
                    ))}
                  </div>

                  {/* Card actions */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => setDeleteTargetId(item.id)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        gap: 6, padding: '10px', borderRadius: 100,
                        border: 'none', cursor: 'pointer',
                        background: '#fff0f0', color: '#ef4444',
                        fontSize: 13, fontWeight: 700, fontFamily: 'var(--font)',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                      </svg>
                      Delete
                    </button>
                    <button
                      onClick={() => navigate(`/cart/${item.id}/edit`)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        gap: 6, padding: '10px', borderRadius: 100,
                        border: 'none', cursor: 'pointer',
                        background: '#f2f2f2', color: '#525252',
                        fontSize: 13, fontWeight: 700, fontFamily: 'var(--font)',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      Edit Items
                    </button>
                  </div>
                </div>
              ))}

              {/* Total variants card */}
              <div style={{
                background: 'white', borderRadius: 20, padding: '16px 20px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#525252' }}>Total Variants</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#ef9121' }}>{totalVariants}</span>
              </div>
            </div>

            {/* Order summary sidebar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{
                background: 'white', borderRadius: 24, padding: 24,
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              }}>
                <h2 style={{
                  fontSize: 13, fontWeight: 700, color: '#a3a3a3',
                  letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 16,
                }}>
                  Order Summary
                </h2>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#525252', marginBottom: 6 }}>
                    Select Customer *
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={e => { setSelectedCustomerId(e.target.value); setSubmitError(''); }}
                    style={{
                      width: '100%', padding: '12px 16px',
                      border: `1px solid ${submitError && !selectedCustomerId ? '#fca5a5' : '#e9e9e9'}`,
                      borderRadius: 12, fontSize: 14, outline: 'none',
                      background: 'white', color: selectedCustomerId ? '#525252' : '#a3a3a3',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="">Choose a customer...</option>
                    {customers.map(c => (
                      <option key={c.customer_id} value={c.customer_id}>
                        {c.customer_name} ({c.customer_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <p style={{ fontSize: 13, color: '#a3a3a3', marginBottom: 4 }}>Total Items</p>
                  <p style={{ fontSize: 20, fontWeight: 800, color: '#525252' }}>
                    {cartItems.length} product{cartItems.length !== 1 ? 's' : ''} · {totalVariants} variant{totalVariants !== 1 ? 's' : ''}
                  </p>
                </div>

                {submitError && (
                  <div style={{
                    background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12,
                    padding: '10px 14px', color: '#ef4444', fontSize: 14, marginBottom: 16,
                  }}>
                    {submitError}
                  </div>
                )}

                <button
                  className="btn-primary"
                  style={{ width: '100%', fontSize: 15, marginBottom: 10 }}
                  onClick={() => {
                    if (!selectedCustomerId) {
                      setSubmitError('Please select a customer first.');
                      return;
                    }
                    setSubmitError('');
                    setShowSubmit(true);
                  }}
                >
                  Submit Order
                </button>

                <button
                  style={{
                    width: '100%', padding: '13px', borderRadius: 100,
                    border: 'none', cursor: 'pointer',
                    fontWeight: 700, fontSize: 14,
                    color: '#525252', background: '#f2f2f2',
                    fontFamily: 'var(--font)',
                  }}
                  onClick={() => setShowDiscard(true)}
                >
                  Discard Order
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {deleteTargetId !== null && (
        <ConfirmDialog
          title="Delete Order?"
          message="This item will be removed from your order list."
          confirmLabel="Delete"
          confirmDanger
          onConfirm={() => handleDelete(deleteTargetId)}
          onCancel={() => setDeleteTargetId(null)}
        />
      )}

      {showDiscard && (
        <ConfirmDialog
          title="Discard Order?"
          message="All items in your order list will be discarded."
          confirmLabel="Discard"
          confirmDanger
          onConfirm={handleDiscard}
          onCancel={() => setShowDiscard(false)}
        />
      )}

      {showSubmit && (
        <ConfirmDialog
          title="Submit Order?"
          message="Your order will be submitted for the selected customer."
          confirmLabel="Continue to Payment"
          onConfirm={handleConfirmSubmit}
          onCancel={() => setShowSubmit(false)}
        />
      )}
    </Layout>
  );
};

export default CartPage;

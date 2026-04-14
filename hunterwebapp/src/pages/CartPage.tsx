import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectCartItems, selectCartCount, removeFromCart, clearCart } from '../store/slices/cartSlice';
import { selectCustomers } from '../store/slices/customersSlice';
import { fetchCustomers } from '../store/slices/customersSlice';
import { submitOrder, selectOrderSubmitting } from '../store/slices/ordersSlice';

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);
  const cartCount = useAppSelector(selectCartCount);
  const customers = useAppSelector(selectCustomers);
  const submitting = useAppSelector(selectOrderSubmitting);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (customers.length === 0) dispatch(fetchCustomers());
  }, [dispatch, customers.length]);

  const handlePlaceOrder = async () => {
    if (!selectedCustomer) {
      setError('Please select a customer');
      return;
    }
    if (cartItems.length === 0) {
      setError('Your cart is empty');
      return;
    }
    setError('');
    try {
      const items = cartItems.flatMap(item =>
        item.variants.map(v => ({
          product_id: item.productId,
          product_name: item.productName,
          metal: v.metal,
          quality: v.quality,
          weight: v.weight,
          qty: v.qty,
        }))
      );
      await dispatch(submitOrder({ customer_id: selectedCustomer, notes: notes || undefined, items })).unwrap();
      dispatch(clearCart());
      navigate('/history');
    } catch (err: any) {
      setError('Failed to place order. Please try again.');
    }
  };

  const totalQty = cartItems.reduce((acc, item) => acc + item.variants.reduce((s, v) => s + v.qty, 0), 0);

  return (
    <Layout>
      <TopBar
        title={`Cart${cartCount > 0 ? ` (${cartCount})` : ''}`}
      />
      <div style={{ padding: '24px 28px', maxWidth: 960, margin: '0 auto' }}>
        {cartItems.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: 24,
            padding: 64,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            textAlign: 'center',
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="#e9e9e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#525252', marginBottom: 8 }}>Your cart is empty</h2>
            <p style={{ color: '#a3a3a3', marginBottom: 24 }}>Browse the catalogue to add products</p>
            <button
              className="btn-primary"
              onClick={() => navigate('/catalogue')}
            >
              Browse Catalogue
            </button>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Cart Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {cartItems.map(item => (
                <div key={item.id} style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 12,
                        background: item.productColor || '#fef3c7',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M6 3l4 6m8-6l-4 6"/>
                        </svg>
                      </div>
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#525252', marginBottom: 2 }}>
                          {item.productName}
                        </h3>
                        <p style={{ fontSize: 13, color: '#a3a3a3' }}>{item.variants.length} variant(s)</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn-secondary" style={{ padding: '7px 16px', fontSize: 13 }} onClick={() => navigate(`/cart/${item.id}/edit`)}>Edit</button>
                      <button onClick={() => dispatch(removeFromCart(item.id))} style={{ padding: '7px 12px', borderRadius: 100, border: '1px solid #fecaca', cursor: 'pointer', color: '#ef4444', background: '#fef2f2', display: 'flex', alignItems: 'center' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Variants Table */}
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Metal', 'Quality', 'Weight', 'Qty'].map(h => (
                            <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#a3a3a3', borderRadius: 8 }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {item.variants.map(v => (
                          <tr key={v.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '10px 12px', color: '#525252', fontWeight: 500 }}>{v.metal}</td>
                            <td style={{ padding: '10px 12px', color: '#525252', fontWeight: 500 }}>{v.quality}</td>
                            <td style={{ padding: '10px 12px', color: '#525252', fontWeight: 500 }}>{v.weight}g</td>
                            <td style={{ padding: '10px 12px', color: '#525252', fontWeight: 700 }}>{v.qty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', marginBottom: 16 }}>
                  ORDER SUMMARY
                </h2>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#525252', marginBottom: 6 }}>
                    Select Customer *
                  </label>
                  <select
                    value={selectedCustomer}
                    onChange={e => setSelectedCustomer(e.target.value)}
                    style={{
                      border: '1px solid #e9e9e9',
                      borderRadius: 12,
                      padding: '12px 16px',
                      fontSize: 14,
                      outline: 'none',
                      width: '100%',
                      background: 'white',
                      color: selectedCustomer ? '#525252' : '#a3a3a3',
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

                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontSize: 13, color: '#a3a3a3', marginBottom: 4 }}>Total Items</p>
                  <p style={{ fontSize: 20, fontWeight: 800, color: '#525252' }}>{cartItems.length} products · {totalQty} units</p>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#525252', marginBottom: 6 }}>
                    Notes (optional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Add any special instructions..."
                    rows={3}
                    style={{
                      border: '1px solid #e9e9e9',
                      borderRadius: 12,
                      padding: '12px 16px',
                      fontSize: 14,
                      outline: 'none',
                      width: '100%',
                      resize: 'none',
                      color: '#525252',
                    }}
                  />
                </div>

                {error && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '10px 14px', color: '#ef4444', fontSize: 14, marginBottom: 16 }}>
                    {error}
                  </div>
                )}

                <button
                  className="btn-primary"
                  onClick={handlePlaceOrder}
                  disabled={submitting || !selectedCustomer}
                  style={{ width: '100%', fontSize: 15 }}
                >
                  {submitting ? 'Placing Order...' : 'Place Order'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default CartPage;

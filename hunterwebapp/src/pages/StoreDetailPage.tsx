import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchOrdersForCustomer, updateOrderStatus, selectCustomerOrders } from '../store/slices/ordersSlice';
import { customersApi } from '../services/api';
import type { Customer, Order } from '../services/api';

const InfoRow: React.FC<{ label: string; value: string | number | null | undefined }> = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f3f4f6' }}>
    <span style={{ fontSize: 14, color: '#a3a3a3', fontWeight: 500 }}>{label}</span>
    <span style={{ fontSize: 14, color: '#525252', fontWeight: 600 }}>{value || '—'}</span>
  </div>
);

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const isComplete = status.toLowerCase() === 'completed' || status.toLowerCase() === 'complete';
  return (
    <span style={{
      padding: '4px 12px',
      borderRadius: 100,
      fontSize: 12,
      fontWeight: 600,
      background: isComplete ? '#dcfce7' : '#fef3c7',
      color: isComplete ? '#16a34a' : '#92400e',
    }}>
      {status}
    </span>
  );
};

const OrderCard: React.FC<{ order: Order }> = ({ order }) => {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const dispatch = useAppDispatch();

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    setUpdateError('');
    try {
      await dispatch(updateOrderStatus({ orderId: order.id, status: newStatus })).unwrap();
    } catch {
      setUpdateError('Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
  const date = new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div style={{ background: '#f9fafb', borderRadius: 16, padding: 16, marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <p style={{ fontSize: 11, color: '#a3a3a3', fontWeight: 600, marginBottom: 2 }}>
            #{order.id.slice(0, 12).toUpperCase()}
          </p>
          <p style={{ fontSize: 13, color: '#a3a3a3' }}>{date}</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <StatusBadge status={order.status} />
          <p style={{ fontSize: 12, color: '#a3a3a3' }}>{order.items.length} items · {totalQty} units</p>
        </div>
      </div>

      {updateError && (
        <div style={{ marginBottom: 8, padding: '6px 10px', background: '#fef2f2', borderRadius: 8, color: '#ef4444', fontSize: 12 }}>
          {updateError}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn-secondary" style={{ flex: 1, padding: '7px 12px', fontSize: 12 }} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Hide' : 'View Items'}
        </button>
        {order.status.toLowerCase() === 'pending' && (
          <button
            onClick={() => handleStatusUpdate('completed')}
            disabled={updating}
            style={{
              padding: '8px 12px', borderRadius: 100, border: 'none',
              cursor: updating ? 'not-allowed' : 'pointer',
              fontSize: 12, fontWeight: 600, color: 'white',
              background: updating ? '#e9e9e9' : 'linear-gradient(135deg, #22c55e, #4ade80)',
            }}
          >
            {updating ? '...' : 'Complete'}
          </button>
        )}
      </div>

      {expanded && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #e9e9e9' }}>
          {order.items.map(item => (
            <div key={item.id} style={{ fontSize: 13, color: '#525252', padding: '4px 0', display: 'flex', justifyContent: 'space-between' }}>
              <span>{item.product_name} ({item.metal}, {item.quality}, {item.weight}g)</span>
              <span style={{ fontWeight: 700 }}>×{item.qty}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const StoreDetailPage: React.FC = () => {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const orders = useAppSelector(selectCustomerOrders(customerId || ''));

  useEffect(() => {
    if (!customerId) return;
    customersApi.get(customerId)
      .then(r => setCustomer(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
    dispatch(fetchOrdersForCustomer(customerId));
  }, [customerId, dispatch]);

  if (loading) {
    return (
      <Layout>
        <TopBar title="Store Details" onBack={() => navigate(-1)} />
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '3px solid #e9e9e9', borderTop: '3px solid #ef9121', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </Layout>
    );
  }

  if (!customer) {
    return (
      <Layout>
        <TopBar title="Store Details" onBack={() => navigate(-1)} />
        <div style={{ padding: 24, textAlign: 'center', color: '#a3a3a3' }}>Store not found</div>
      </Layout>
    );
  }

  const isActive = customer.status === 'active' || customer.status === 'Active';

  return (
    <Layout>
      <TopBar
        title={customer.customer_name || 'Store Details'}
        onBack={() => navigate(-1)}
        rightContent={
          <button className="btn-primary" onClick={() => navigate('/catalogue', { state: { customerId } })}>+ New Order</button>
        }
      />
      <div style={{ padding: '24px 28px' }}>
        <div className="product-detail-layout">
          {/* Left: Store Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Header Card */}
            <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 16,
                  background: 'linear-gradient(135deg, #db8310, #f8d57c)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 28, fontWeight: 800, color: 'white',
                }}>
                  {(customer.customer_name || 'S').charAt(0)}
                </div>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 20, fontWeight: 800, color: '#525252', marginBottom: 4 }}>
                    {customer.customer_name}
                  </h2>
                  <p style={{ fontSize: 14, color: '#a3a3a3', marginBottom: 8 }}>{customer.customer_code}</p>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: 100,
                    fontSize: 12,
                    fontWeight: 600,
                    background: isActive ? '#dcfce7' : '#f3f4f6',
                    color: isActive ? '#16a34a' : '#6b7280',
                  }}>
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <h3 style={{ fontSize: 14, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', marginBottom: 8 }}>CONTACT INFO</h3>
              <InfoRow label="Contact Person" value={customer.contact_person} />
              <InfoRow label="Phone" value={customer.phone} />
              <InfoRow label="Email" value={customer.email} />
              <InfoRow label="Address" value={customer.address} />
              <InfoRow label="City" value={customer.city} />
            </div>

            {/* Financial Info */}
            <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px', marginBottom: 8 }}>FINANCIAL</h3>
              <InfoRow label="Credit Limit" value={customer.credit_limit ? `₹${customer.credit_limit.toLocaleString()}` : null} />
              <InfoRow label="Credit Days" value={customer.credit_days ? `${customer.credit_days} days` : null} />
              <InfoRow label="Outstanding Balance" value={customer.outstanding_balance ? `₹${customer.outstanding_balance.toLocaleString()}` : null} />
              <InfoRow label="Margin %" value={customer.margin_pct ? `${customer.margin_pct}%` : null} />
              <InfoRow label="Customer Type" value={customer.customer_type} />
              <InfoRow label="Price Tier" value={customer.price_tier} />
            </div>
          </div>

          {/* Right: Orders */}
          <div>
            <div style={{ background: 'white', borderRadius: 24, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#a3a3a3', letterSpacing: '-0.64px' }}>ORDERS</h3>
                <span style={{
                  padding: '4px 12px', borderRadius: 100,
                  fontSize: 12, fontWeight: 600,
                  background: '#dbeafe', color: '#1e40af',
                }}>
                  {orders.length} total
                </span>
              </div>

              {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: '#a3a3a3' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#e9e9e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
                      <rect x="9" y="3" width="6" height="4" rx="1"/>
                      <line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="12" y2="16"/>
                    </svg>
                  </div>
                  <p>No orders for this store</p>
                </div>
              ) : (
                <div style={{ maxHeight: 600, overflowY: 'auto' }}>
                  {orders.map(order => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default StoreDetailPage;

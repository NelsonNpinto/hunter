import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMyOrders, updateOrderStatus, selectOrders, selectOrdersLoading } from '../store/slices/ordersSlice';
import { selectCustomers } from '../store/slices/customersSlice';
import type { Order } from '../services/api';

type FilterType = 'All' | 'Pending' | 'Completed';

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

const OrderCard: React.FC<{ order: Order; customerName: string }> = ({ order, customerName }) => {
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
      setUpdateError('Failed to update status. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
  const date = new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div style={{ background: 'white', borderRadius: 20, padding: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 11, color: '#a3a3a3', fontWeight: 600, marginBottom: 2 }}>
            #{order.id.slice(0, 12).toUpperCase()}
          </p>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#525252', marginBottom: 2 }}>{customerName}</h3>
          <p style={{ fontSize: 13, color: '#a3a3a3' }}>{date}</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <StatusBadge status={order.status} />
          <p style={{ fontSize: 12, color: '#a3a3a3' }}>{order.items.length} items · {totalQty} units</p>
        </div>
      </div>

      {updateError && (
        <div style={{ marginBottom: 8, padding: '8px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#ef4444', fontSize: 13 }}>
          {updateError}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn-secondary" style={{ flex: 1, padding: '8px 16px', fontSize: 13 }} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Hide Items' : 'View Items'}
        </button>
        {order.status.toLowerCase() === 'pending' && (
          <button
            onClick={() => handleStatusUpdate('completed')}
            disabled={updating}
            style={{ padding: '8px 16px', borderRadius: 100, border: 'none', cursor: updating ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 600, color: 'white', background: updating ? '#e9e9e9' : 'linear-gradient(135deg, #22c55e, #4ade80)', fontFamily: 'var(--font)' }}
          >
            {updating ? '...' : 'Mark Complete'}
          </button>
        )}
      </div>

      {expanded && (
        <div style={{ marginTop: 12, borderTop: '1px solid #f3f4f6', paddingTop: 12 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Product', 'Metal', 'Quality', 'Weight', 'Qty'].map(h => (
                  <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#a3a3a3' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {order.items.map(item => (
                <tr key={item.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '8px 10px', color: '#525252', fontWeight: 500 }}>{item.product_name}</td>
                  <td style={{ padding: '8px 10px', color: '#525252' }}>{item.metal}</td>
                  <td style={{ padding: '8px 10px', color: '#525252' }}>{item.quality}</td>
                  <td style={{ padding: '8px 10px', color: '#525252' }}>{item.weight}g</td>
                  <td style={{ padding: '8px 10px', color: '#525252', fontWeight: 700 }}>{item.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const HistoryPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const orders = useAppSelector(selectOrders);
  const loading = useAppSelector(selectOrdersLoading);
  const customers = useAppSelector(selectCustomers);
  const [filter, setFilter] = useState<FilterType>('All');

  useEffect(() => {
    dispatch(fetchMyOrders());
  }, [dispatch]);

  const getCustomerName = (customerId: string) => {
    const c = customers.find(c => c.customer_id === customerId);
    return c?.customer_name || customerId;
  };

  const filtered = orders.filter(o => {
    if (filter === 'Pending') return o.status.toLowerCase() === 'pending';
    if (filter === 'Completed') return o.status.toLowerCase() === 'completed' || o.status.toLowerCase() === 'complete';
    return true;
  });

  const pending = orders.filter(o => o.status.toLowerCase() === 'pending').length;
  const completed = orders.filter(o => o.status.toLowerCase() === 'completed' || o.status.toLowerCase() === 'complete').length;

  return (
    <Layout>
      <TopBar
        title="Orders"
        rightContent={
          <button className="topbar-icon-btn" onClick={() => dispatch(fetchMyOrders())} title="Refresh">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          </button>
        }
      />
      <div style={{ padding: '24px 28px' }}>
        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          {[
            { label: 'Total Orders', value: orders.length, color: '#dbeafe' },
            { label: 'Pending', value: pending, color: '#fef3c7' },
            { label: 'Completed', value: completed, color: '#dcfce7' },
          ].map(stat => (
            <div key={stat.label} style={{ background: 'white', borderRadius: 20, padding: 20, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#525252', letterSpacing: -1 }}>{stat.value}</div>
              <div style={{ fontSize: 13, color: '#a3a3a3', fontWeight: 600 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {(['All', 'Pending', 'Completed'] as FilterType[]).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`chip${filter === f ? ' active' : ''}`}>{f}</button>
          ))}
        </div>

        {/* Orders List */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
            <div style={{ width: 40, height: 40, border: '3px solid #e9e9e9', borderTop: '3px solid #ef9121', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: 'white', borderRadius: 24, padding: 48, textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#e9e9e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
                <rect x="9" y="3" width="6" height="4" rx="1"/>
                <line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="12" y2="16"/>
              </svg>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, color: '#525252', marginBottom: 8 }}>No orders yet</h3>
            <p style={{ color: '#a3a3a3' }}>Orders you place will appear here</p>
          </div>
        ) : (
          filtered.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              customerName={getCustomerName(order.customer_id)}
            />
          ))
        )}
      </div>
    </Layout>
  );
};

export default HistoryPage;

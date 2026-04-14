import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import TopBar from '../components/TopBar';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchCustomers, selectCustomers, selectCustomersLoading } from '../store/slices/customersSlice';
import type { Customer } from '../services/api';

const PASTEL_COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#ede9fe', '#ffedd5'];

const StatusBadge: React.FC<{ status: string | null }> = ({ status }) => {
  const active = status === 'active' || status === 'Active';
  return (
    <span style={{
      padding: '4px 12px',
      borderRadius: 100,
      fontSize: 12,
      fontWeight: 600,
      background: active ? '#dcfce7' : '#f3f4f6',
      color: active ? '#16a34a' : '#6b7280',
    }}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
};

const StoreCard: React.FC<{ customer: Customer; index: number }> = ({ customer, index }) => {
  const navigate = useNavigate();
  const color = PASTEL_COLORS[index % PASTEL_COLORS.length];
  return (
    <div style={{
      background: 'white',
      borderRadius: 24,
      padding: 20,
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      display: 'flex',
      flexDirection: 'column',
      gap: 12,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 20,
          fontWeight: 700,
          color: '#525252',
        }}>
          {(customer.customer_name || 'S').charAt(0).toUpperCase()}
        </div>
        <StatusBadge status={customer.status} />
      </div>

      <div>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#525252', marginBottom: 2 }}>
          {customer.customer_name || 'Unnamed Store'}
        </h3>
        <p style={{ fontSize: 13, color: '#a3a3a3' }}>{customer.customer_code}</p>
        {customer.city && (
          <p style={{ fontSize: 13, color: '#a3a3a3', marginTop: 2 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 4, verticalAlign: 'middle' }}>
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {customer.city}
          </p>
        )}
      </div>

      {(customer.contact_person || customer.phone) && (
        <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 12 }}>
          {customer.contact_person && (
            <p style={{ fontSize: 13, color: '#525252', marginBottom: 4 }}>
              <span style={{ color: '#a3a3a3' }}>Contact: </span>{customer.contact_person}
            </p>
          )}
          {customer.phone && (
            <p style={{ fontSize: 13, color: '#525252' }}>
              <span style={{ color: '#a3a3a3' }}>Phone: </span>{customer.phone}
            </p>
          )}
        </div>
      )}

      <button
        onClick={() => navigate(`/store/${customer.customer_id}`)}
        className="btn-primary"
        style={{ width: '100%', marginTop: 4 }}
      >
        View Details
      </button>
    </div>
  );
};

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const customers = useAppSelector(selectCustomers);
  const loading = useAppSelector(selectCustomersLoading);
  const [search, setSearch] = useState('');

  useEffect(() => {
    dispatch(fetchCustomers());
  }, [dispatch]);

  const filtered = customers.filter(c =>
    (c.customer_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.city || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.customer_code || '').toLowerCase().includes(search.toLowerCase())
  );

  const totalStores = customers.length;
  const activeStores = customers.filter(c => c.status === 'active' || c.status === 'Active').length;

  return (
    <Layout>
      <TopBar
        title="My Stores"
        rightContent={
          <button className="btn-primary" onClick={() => navigate('/add-store')}>
            + Add Store
          </button>
        }
      />
      <div style={{ padding: '24px 28px' }} className="page-body">
        {/* Search */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ position: 'relative', maxWidth: 400 }}>
            <svg
              width="16" height="16"
              viewBox="0 0 24 24"
              fill="none" stroke="#a3a3a3"
              strokeWidth="2"
              style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search stores..."
              className="input-field"
              style={{ paddingLeft: 44, borderRadius: 100, background: 'white' }}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          {[
            { label: 'Total Stores', value: totalStores, color: '#dbeafe', iconColor: '#1e40af', icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            )},
            { label: 'Active Stores', value: activeStores, color: '#dcfce7', iconColor: '#16a34a', icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            )},
            { label: 'Pending Visits', value: totalStores - activeStores, color: '#fef3c7', iconColor: '#92400e', icon: (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
            )},
          ].map(stat => (
            <div key={stat.label} style={{
              background: 'white',
              borderRadius: 20,
              padding: 20,
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              textAlign: 'center',
            }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: stat.color, color: stat.iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>{stat.icon}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#525252', letterSpacing: -1 }}>{stat.value}</div>
              <div style={{ fontSize: 13, color: '#a3a3a3', fontWeight: 600 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="stores-grid">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} style={{
                background: 'white',
                borderRadius: 24,
                padding: 20,
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                height: 200,
                animation: 'pulse 1.5s ease-in-out infinite',
              }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: 24,
            padding: 48,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            textAlign: 'center',
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#e9e9e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
              </svg>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, color: '#525252', marginBottom: 8 }}>
              {search ? 'No stores found' : 'No stores yet'}
            </h3>
            <p style={{ color: '#a3a3a3', marginBottom: 24 }}>
              {search ? 'Try a different search term' : 'Add your first store to get started'}
            </p>
            {!search && (
              <button
                onClick={() => navigate('/add-store')}
                className="btn-primary"
              >
                Add First Store
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="stores-grid">
              {filtered.map((customer, i) => (
                <StoreCard key={customer.customer_id} customer={customer} index={i} />
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};

export default HomePage;

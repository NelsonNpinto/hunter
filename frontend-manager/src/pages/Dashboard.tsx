import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rolesApi, customersApi } from '../api';
import { useAuth } from '../AuthContext';

interface StatCard {
  label: string;
  value: string | number;
  icon: string;
  color: string;
  link?: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ salesmen: 0, stores: 0, assignments: 0 });
  const [loading, setLoading] = useState(true);
  const [recentSalesmen, setRecentSalesmen] = useState<any[]>([]);

  useEffect(() => {
    const managerId = user?.linked_entity_id ?? undefined;
    Promise.allSettled([
      managerId ? rolesApi.getSalesManAssignments(managerId) : rolesApi.getSalesMen(),
      customersApi.list(),
      managerId ? rolesApi.getSalesManAssignments(managerId) : rolesApi.getAssignments(),
    ]).then(([sm, stores, assignments]) => {
      const salesmen = sm.status === 'fulfilled' ? sm.value.data : [];
      const storeList: any[] = stores.status === 'fulfilled' ? (stores.value.data as any[]) : [];
      const assignmentList: any[] = assignments.status === 'fulfilled' ? (assignments.value.data as any[]) : [];

      setStats({
        salesmen: Array.isArray(salesmen) ? salesmen.length : 0,
        stores: Array.isArray(storeList) ? storeList.length : 0,
        assignments: Array.isArray(assignmentList) ? assignmentList.length : 0,
      });
      setRecentSalesmen(salesmen.slice(0, 5));
    }).finally(() => setLoading(false));
  }, []);

  const statCards: StatCard[] = [
    { label: 'Total Salesmen', value: stats.salesmen, icon: '👥', color: '#6366F1', link: '/salesmen' },
    { label: 'Total Stores', value: stats.stores, icon: '🏪', color: '#0891b2', link: '/stores' },
    { label: 'Active Assignments', value: stats.assignments, icon: '📋', color: '#15803d', link: '/assignments' },
    { label: 'Coverage Rate', value: stats.stores > 0 ? `${Math.min(100, Math.round((stats.assignments / stats.stores) * 100))}%` : '0%', icon: '📈', color: '#C8892A' },
  ];

  // Static performance data
  const performanceData = [
    { name: 'Top Performer', metric: 'Sales Target', value: '124%', trend: '+12%' },
    { name: 'Avg Achievement', metric: 'Team Quota', value: '87%', trend: '+5%' },
    { name: 'Store Visits', metric: 'This Month', value: '342', trend: '+28' },
    { name: 'New Orders', metric: 'This Week', value: '67', trend: '+8' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            Welcome back, {user?.first_name}! Here's what's happening.
          </p>
        </div>
        <Link to="/salesmen" className="btn btn-primary">
          + Add Salesman
        </Link>
      </div>

      {/* Stat cards */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <div className="spinner" />
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
            {statCards.map(card => (
              <div
                key={card.label}
                className="card"
                style={{ padding: '20px 24px', cursor: card.link ? 'pointer' : 'default' }}
                onClick={() => card.link && (window.location.href = card.link)}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 14,
                    background: `${card.color}14`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 20,
                  }}>{card.icon}</div>
                  {card.link && (
                    <span style={{ color: 'var(--muted)', fontSize: 18 }}>›</span>
                  )}
                </div>
                <div style={{ fontSize: 28, fontWeight: 800, color: card.color, lineHeight: 1 }}>{card.value}</div>
                <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>{card.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Recent Salesmen */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Your Sales Team</h3>
                <Link to="/salesmen" style={{ color: 'var(--primary)', fontSize: 13, fontWeight: 600 }}>View all →</Link>
              </div>
              {recentSalesmen.length === 0 ? (
                <div className="empty-state" style={{ padding: '24px 0' }}>
                  <p>No salesmen yet</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {recentSalesmen.map((s: any) => (
                    <div key={s.hunter_id ?? s.id} style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 14px', borderRadius: 14, background: 'var(--border-light)',
                    }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 10,
                        background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'white', fontWeight: 700, fontSize: 13, flexShrink: 0,
                      }}>
                        {(s.name ?? s.user?.first_name ?? '?')[0]}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s.name ?? `${s.user?.first_name ?? ''} ${s.user?.last_name ?? ''}`.trim()}
                        </div>
                        <div style={{ color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s.email ?? s.user?.email ?? ''}
                        </div>
                      </div>
                      <span className="badge badge-orange">{s.status ?? 'Active'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Static performance metrics */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Performance Overview</h3>
                <span className="badge badge-gray">This Month</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {performanceData.map(item => (
                  <div key={item.name} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 14px', borderRadius: 14, background: 'var(--border-light)',
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                      <div style={{ color: 'var(--muted)', fontSize: 12 }}>{item.metric}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--primary)' }}>{item.value}</div>
                      <div style={{ fontSize: 12, color: 'var(--success)' }}>{item.trend}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="card" style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Quick Actions</h3>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/salesmen" className="btn btn-primary">
                👥 New Salesman
              </Link>
              <Link to="/stores" className="btn btn-outline">
                🏪 Add Store
              </Link>
              <Link to="/assignments" className="btn btn-outline">
                📋 Assign Store
              </Link>
              <Link to="/profile" className="btn btn-ghost">
                👤 Edit Profile
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

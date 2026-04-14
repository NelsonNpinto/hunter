import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAssignments } from '../store/assignmentsSlice';
import type { Assignment } from '../store/assignmentsSlice';
import type { RootState, AppDispatch } from '../store';
import { useAuth } from '../AuthContext';

export default function Assignments() {
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const { items: hunters, status: aStatus } = useSelector((s: RootState) => s.assignments);
  const loading = aStatus === 'idle' || aStatus === 'loading';

  const [filterManager, setFilterManager] = useState('');
  const managerId = user?.linked_entity_id ?? undefined;

  useEffect(() => {
    if (aStatus === 'idle') dispatch(fetchAssignments(managerId));
  }, [aStatus, dispatch, managerId]);

  const initials = (name: string | null) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  };

  const managerIds: string[] = Array.from(new Set(hunters.map((h: Assignment) => h.manager_id ?? 'unassigned')));

  const filtered = filterManager
    ? hunters.filter((h: Assignment) => (h.manager_id ?? 'unassigned') === filterManager)
    : hunters;

  const grouped: Record<string, Assignment[]> = {};
  filtered.forEach((h: Assignment) => {
    const key = h.manager_id ?? 'unassigned';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(h);
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hunter Assignments</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            Hunters grouped by manager ({hunters.length} hunter{hunters.length !== 1 ? 's' : ''} total)
          </p>
        </div>
      </div>

      {/* Filter by manager */}
      <div style={{ marginBottom: 20 }}>
        <select
          className="input"
          style={{ maxWidth: 300 }}
          value={filterManager}
          onChange={e => setFilterManager(e.target.value)}
        >
          <option value="">All Managers</option>
          {managerIds.map(mid => (
            <option key={mid} value={mid}>{mid}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div style={{ fontSize: 40 }}>📋</div>
            <p>No hunters found</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {Object.entries(grouped).map(([managerId, list]) => (
            <div key={managerId} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--cream-bg)',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 700, fontSize: 13, flexShrink: 0,
                }}>
                  M
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Manager: {managerId}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>{list.length} hunter{list.length !== 1 ? 's' : ''}</div>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Hunter</th><th>Email</th><th>Region</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {list.map((h: Assignment) => (
                      <tr key={h.hunter_id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                              width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                              background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: 'white', fontWeight: 700, fontSize: 12,
                            }}>
                              {initials(h.name)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600 }}>{h.name ?? '—'}</div>
                              <div style={{ color: 'var(--muted)', fontSize: 11, fontFamily: 'monospace' }}>{h.hunter_id}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ color: 'var(--muted)' }}>{h.email ?? '—'}</td>
                        <td style={{ color: 'var(--muted)' }}>{h.region ?? '—'}</td>
                        <td>
                          <span className={`badge ${h.status === 'active' ? 'badge-green' : 'badge-gray'}`}>
                            {h.status ?? 'Unknown'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

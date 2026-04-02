import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { rolesApi } from '../api';
import { fetchAssignments, invalidateAssignments } from '../store/assignmentsSlice';
import type { Assignment } from '../store/assignmentsSlice';
import { fetchSalesmen } from '../store/salesmenSlice';
import { fetchStores } from '../store/storesSlice';
import type { RootState, AppDispatch } from '../store';

export default function Assignments() {
  const dispatch = useDispatch<AppDispatch>();
  const { items: assignments, status: aStatus } = useSelector((s: RootState) => s.assignments);
  const { items: salesmen, status: smStatus } = useSelector((s: RootState) => s.salesmen);
  const { items: stores, status: stStatus } = useSelector((s: RootState) => s.stores);
  const loading = aStatus === 'idle' || aStatus === 'loading' || smStatus === 'idle' || smStatus === 'loading' || stStatus === 'idle' || stStatus === 'loading';

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ salesman_id: '', customer_id: '' });
  const [assigning, setAssigning] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterSalesman, setFilterSalesman] = useState('');

  useEffect(() => {
    if (aStatus === 'idle') dispatch(fetchAssignments());
    if (smStatus === 'idle') dispatch(fetchSalesmen());
    if (stStatus === 'idle') dispatch(fetchStores());
  }, [aStatus, smStatus, stStatus, dispatch]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAssigning(true);
    try {
      await rolesApi.assignStore(form.salesman_id, form.customer_id);
      setSuccess('Store assigned successfully!');
      setShowModal(false);
      setForm({ salesman_id: '', customer_id: '' });
      dispatch(invalidateAssignments());
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to assign store');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemove = async (id: string) => {
    if (!window.confirm('Remove this assignment?')) return;
    setRemoving(id);
    try {
      await rolesApi.unassignStore(id);
      setSuccess('Assignment removed');
      dispatch(invalidateAssignments());
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      // ignore
    } finally {
      setRemoving(null);
    }
  };

  const getSalesManName = (id: string) => {
    const s = (salesmen as any[]).find(sm => sm.id === id);
    return s ? `${s.user.first_name} ${s.user.last_name}` : id;
  };

  const getStoreName = (customerId: string) => {
    const store = (stores as any[]).find(s => s.customer_id === customerId || s.customer_code === customerId);
    return store ? `${store.customer_name} (${store.customer_code})` : customerId;
  };

  const filtered = filterSalesman
    ? assignments.filter(a => a.salesman_id === filterSalesman)
    : assignments;

  // Group by salesman for better readability
  const grouped: Record<string, Assignment[]> = {};
  filtered.forEach(a => {
    if (!grouped[a.salesman_id]) grouped[a.salesman_id] = [];
    grouped[a.salesman_id].push(a);
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Assignments</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            Assign stores to salesmen ({assignments.length} assignment{assignments.length !== 1 ? 's' : ''})
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); setError(''); setForm({ salesman_id: '', customer_id: '' }); }}>
          + Assign Store
        </button>
      </div>

      {success && <div className="success-msg">{success}</div>}

      {/* Filter */}
      <div style={{ marginBottom: 20 }}>
        <select
          className="input"
          style={{ maxWidth: 280 }}
          value={filterSalesman}
          onChange={e => setFilterSalesman(e.target.value)}
        >
          <option value="">All Salesmen</option>
          {(salesmen as any[]).map(s => (
            <option key={s.id} value={s.id}>{s.user.first_name} {s.user.last_name}</option>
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
            <p>{filterSalesman ? 'No assignments for this salesman' : 'No assignments yet'}</p>
            <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
              Create First Assignment
            </button>
          </div>
        </div>
      ) : filterSalesman ? (
        // Flat view for filtered
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Store</th><th>Salesman</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 20 }}>🏪</span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{getStoreName(a.customer_id)}</div>
                          <div style={{ color: 'var(--muted)', fontSize: 12 }}>{a.customer_id}</div>
                        </div>
                      </div>
                    </td>
                    <td>{getSalesManName(a.salesman_id)}</td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemove(a.id)}
                        disabled={removing === a.id}
                      >
                        {removing === a.id ? '...' : 'Remove'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        // Grouped view
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {Object.entries(grouped).map(([salesmanId, list]) => (
            <div key={salesmanId} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {/* Salesman header */}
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
                  {(salesmen as any[]).find(s => s.id === salesmanId)?.user.first_name[0]}
                  {(salesmen as any[]).find(s => s.id === salesmanId)?.user.last_name[0]}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{getSalesManName(salesmanId)}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>{list.length} store{list.length !== 1 ? 's' : ''} assigned</div>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Store</th><th>Store ID</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {list.map(a => (
                      <tr key={a.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 18 }}>🏪</span>
                            <span style={{ fontWeight: 600 }}>{getStoreName(a.customer_id)}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--muted)', fontFamily: 'monospace', fontSize: 12 }}>{a.customer_id}</td>
                        <td>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemove(a.id)}
                            disabled={removing === a.id}
                          >
                            {removing === a.id ? '...' : 'Remove'}
                          </button>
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

      {/* Assign Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Assign Store to Salesman</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleAssign}>
              <div className="field">
                <label className="label">Salesman *</label>
                <select
                  className="input"
                  value={form.salesman_id}
                  onChange={e => setForm(f => ({ ...f, salesman_id: e.target.value }))}
                  required
                >
                  <option value="">Select a salesman...</option>
                  {(salesmen as any[]).map(s => (
                    <option key={s.id} value={s.id}>{s.user.first_name} {s.user.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label">Store *</label>
                <select
                  className="input"
                  value={form.customer_id}
                  onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}
                  required
                >
                  <option value="">Select a store...</option>
                  {(stores as any[]).map(s => (
                    <option key={s.customer_id} value={s.customer_id}>{s.customer_name} ({s.customer_code})</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={assigning}>
                  {assigning ? <><span className="spinner spinner-sm" /> Assigning...</> : 'Assign Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

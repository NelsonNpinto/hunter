import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { rolesApi } from '../api';
import { useAuth } from '../AuthContext';
import { fetchSalesmen, invalidateSalesmen } from '../store/salesmenSlice';
import { fetchStores } from '../store/storesSlice';
import type { RootState, AppDispatch } from '../store';

interface SalesMan {
  id: string;
  manager_id: string;
  user: { first_name: string; last_name: string; email: string };
}

interface CreateForm {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}

export default function Salesmen() {
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const { items: salesmen, status } = useSelector((s: RootState) => s.salesmen);
  const { items: stores, status: storesStatus } = useSelector((s: RootState) => s.stores);
  const loading = status === 'loading' || status === 'idle';

  const [showModal, setShowModal] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [form, setForm] = useState<CreateForm>({ first_name: '', last_name: '', email: '', password: '' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<SalesMan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [storeSearch, setStoreSearch] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [unassigning, setUnassigning] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchSalesmen());
    if (storesStatus === 'idle') dispatch(fetchStores());
  }, [status, storesStatus, dispatch]);

  useEffect(() => {
    if (selectedId) {
      setAssignmentsLoading(true);
      rolesApi.getSalesManAssignments(selectedId)
        .then(res => setAssignments(res.data))
        .catch(() => setAssignments([]))
        .finally(() => setAssignmentsLoading(false));
    }
  }, [selectedId]);

  const openDetail = (id: string) => {
    setSelectedId(id);
  };

  const getStoreName = (customerId: string) => {
    const store = (stores as any[]).find(s => s.customer_id === customerId);
    return store ? store.customer_name : customerId;
  };

  const getStoreCode = (customerId: string) => {
    const store = (stores as any[]).find(s => s.customer_id === customerId);
    return store ? store.customer_code : customerId;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setError('');
    setCreating(true);
    try {
      await rolesApi.createSalesMan({ ...form, manager_id: user.id });
      setSuccess('Salesman created successfully!');
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '', password: '' });
      dispatch(invalidateSalesmen());
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create salesman');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await rolesApi.deleteSalesMan(confirmDelete.id);
      setSuccess(`${confirmDelete.user.first_name} ${confirmDelete.user.last_name} deleted successfully.`);
      if (selectedId === confirmDelete.id) setSelectedId(null);
      setConfirmDelete(null);
      dispatch(invalidateSalesmen());
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete salesman');
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleAssignStores = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || selectedStoreIds.length === 0) return;
    setError('');
    setAssigning(true);
    try {
      await Promise.all(selectedStoreIds.map(cid => rolesApi.assignStore(selectedId, cid)));
      setSuccess(`${selectedStoreIds.length} store${selectedStoreIds.length !== 1 ? 's' : ''} assigned successfully!`);
      setShowAssignModal(false);
      setSelectedStoreIds([]);
      setStoreSearch('');
      const res = await rolesApi.getSalesManAssignments(selectedId);
      setAssignments(res.data);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to assign stores');
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassignStore = async (assignmentId: string) => {
    if (!window.confirm('Remove this store assignment?')) return;
    setUnassigning(assignmentId);
    try {
      await rolesApi.unassignStore(assignmentId);
      setSuccess('Store unassigned successfully!');
      // Refresh assignments
      if (selectedId) {
        const res = await rolesApi.getSalesManAssignments(selectedId);
        setAssignments(res.data);
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to unassign store');
    } finally {
      setUnassigning(null);
    }
  };

  const selected = (salesmen as SalesMan[]).find(s => s.id === selectedId);

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Salesmen</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            Manage your sales team · {salesmen.length} member{salesmen.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button className="btn btn-primary" style={{ padding: '12px 24px', fontSize: 16 }} onClick={() => { setShowModal(true); setError(''); }}>
          + New Salesman
        </button>
      </div>

      {success && <div className="success-msg">{success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: selectedId ? '1fr 400px' : '1fr', gap: 24 }}>
        {/* List */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 24 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
              <div className="spinner" />
            </div>
          ) : salesmen.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 40 }}>👥</div>
              <p>No salesmen yet</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
                Create First Salesman
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {salesmen.map(s => (
                    <tr
                      key={s.id}
                      style={{ cursor: 'pointer', background: selectedId === s.id ? 'var(--cream-bg)' : undefined }}
                      onClick={() => openDetail(s.id)}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                            background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white', fontWeight: 700, fontSize: 15,
                          }}>
                            {s.user.first_name[0]}{s.user.last_name[0]}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 15 }}>{s.user.first_name} {s.user.last_name}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--muted)' }}>{s.user.email}</td>
                      <td><span className="badge badge-green">Active</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={e => { e.stopPropagation(); openDetail(s.id); }}
                          >
                            View Stores →
                          </button>
                          <button
                            className="btn btn-sm"
                            style={{ background: '#FEE2E2', color: '#DC2626', border: 'none', cursor: 'pointer', borderRadius: 8, padding: '6px 12px', fontWeight: 600, fontSize: 13 }}
                            onClick={e => { e.stopPropagation(); setConfirmDelete(s); setError(''); }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selectedId && selected && (
          <div className="card" style={{ alignSelf: 'flex-start', borderRadius: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>Assigned Stores</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => { setShowAssignModal(true); setError(''); }}
                >
                  + Assign Store
                </button>
                <button
                  style={{ background: 'var(--border-light)', border: 'none', cursor: 'pointer', fontSize: 14, color: 'var(--text-secondary)', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={() => setSelectedId(null)}
                >✕</button>
              </div>
            </div>

            {/* Salesman info */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '16px', borderRadius: 16, background: 'var(--cream-bg)', marginBottom: 20,
            }}>
              <div style={{
                width: 56, height: 56, borderRadius: 14,
                background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontWeight: 700, fontSize: 18, flexShrink: 0,
              }}>
                {selected.user.first_name[0]}{selected.user.last_name[0]}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{selected.user.first_name} {selected.user.last_name}</div>
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>{selected.user.email}</div>
              </div>
            </div>

            {assignmentsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
                <div className="spinner" />
              </div>
            ) : assignments.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px 0' }}>
                <div style={{ fontSize: 32 }}>🏪</div>
                <p>No stores assigned</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {assignments.map((a: any) => (
                  <div key={a.id} style={{
                    padding: '14px 16px', borderRadius: 14, background: 'var(--border-light)',
                    display: 'flex', alignItems: 'center', gap: 12,
                    border: '1px solid var(--border)',
                  }}>
                    <span style={{ fontSize: 24 }}>🏪</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{getStoreName(a.customer_id)}</div>
                      <div style={{ color: 'var(--muted)', fontSize: 12 }}>{getStoreCode(a.customer_id)}</div>
                    </div>
                    <button
                      className="btn btn-sm"
                      style={{ background: '#FEE2E2', color: '#DC2626', border: 'none', padding: '4px 10px', fontSize: 12 }}
                      onClick={() => handleUnassignStore(a.id)}
                      disabled={unassigning === a.id}
                    >
                      {unassigning === a.id ? '...' : 'Remove'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal" style={{ borderRadius: 24, maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 12, color: 'var(--text)' }}>Delete Salesman</h3>
            <p style={{ color: 'var(--muted)', fontSize: 15, marginBottom: 24 }}>
              Are you sure you want to delete <strong>{confirmDelete.user.first_name} {confirmDelete.user.last_name}</strong>? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)} disabled={deleting}>Cancel</button>
              <button
                className="btn"
                style={{ background: '#DC2626', color: 'white' }}
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? <><span className="spinner spinner-sm" /> Deleting...</> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Stores Modal */}
      {showAssignModal && (() => {
        const assignedIds = new Set(assignments.map((a: any) => a.customer_id));
        const filteredStores = (stores as any[]).filter(s =>
          !assignedIds.has(s.customer_id) &&
          (s.customer_name?.toLowerCase().includes(storeSearch.toLowerCase()) ||
           s.customer_code?.toLowerCase().includes(storeSearch.toLowerCase()))
        );
        const allVisible = filteredStores.every(s => selectedStoreIds.includes(s.customer_id));
        const toggleAll = () => {
          if (allVisible && filteredStores.length > 0) {
            setSelectedStoreIds(prev => prev.filter(id => !filteredStores.find(s => s.customer_id === id)));
          } else {
            setSelectedStoreIds(prev => [...new Set([...prev, ...filteredStores.map(s => s.customer_id)])]);
          }
        };
        return (
          <div className="modal-backdrop" onClick={() => { setShowAssignModal(false); setSelectedStoreIds([]); setStoreSearch(''); }}>
            <div className="modal" style={{ borderRadius: 24, maxWidth: 520, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
              <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 4, color: 'var(--text)' }}>Assign Stores</h3>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 16 }}>
                Assign stores to {selected?.user.first_name} {selected?.user.last_name}
              </p>
              {error && <div className="error-msg">{error}</div>}
              <form onSubmit={handleAssignStores} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                {/* Search */}
                <div style={{ marginBottom: 12 }}>
                  <input
                    className="input"
                    placeholder="Search stores..."
                    value={storeSearch}
                    onChange={e => setStoreSearch(e.target.value)}
                    autoFocus
                  />
                </div>

                {/* Select All row */}
                {filteredStores.length > 0 && (
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, marginBottom: 6, cursor: 'pointer', background: 'var(--cream-bg)' }}
                    onClick={toggleAll}
                  >
                    <input
                      type="checkbox"
                      checked={allVisible && filteredStores.length > 0}
                      onChange={toggleAll}
                      onClick={e => e.stopPropagation()}
                      style={{ width: 16, height: 16, accentColor: 'var(--primary)', cursor: 'pointer' }}
                    />
                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>
                      {allVisible && filteredStores.length > 0 ? 'Deselect All' : 'Select All'}
                    </span>
                    <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--muted)' }}>
                      {selectedStoreIds.length} selected
                    </span>
                  </div>
                )}

                {/* Store list */}
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0, maxHeight: 320, paddingRight: 2 }}>
                  {filteredStores.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--muted)', fontSize: 14 }}>
                      {storeSearch ? 'No stores match your search' : 'All stores are already assigned'}
                    </div>
                  ) : (
                    filteredStores.map(s => {
                      const checked = selectedStoreIds.includes(s.customer_id);
                      return (
                        <div
                          key={s.customer_id}
                          onClick={() => setSelectedStoreIds(prev =>
                            checked ? prev.filter(id => id !== s.customer_id) : [...prev, s.customer_id]
                          )}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '10px 12px', borderRadius: 12, cursor: 'pointer',
                            border: `1.5px solid ${checked ? 'var(--primary)' : 'var(--border-light)'}`,
                            background: checked ? 'var(--cream-bg)' : 'white',
                            transition: 'all 0.15s',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            onClick={e => e.stopPropagation()}
                            style={{ width: 16, height: 16, accentColor: 'var(--primary)', cursor: 'pointer', flexShrink: 0 }}
                          />
                          <span style={{ fontSize: 20 }}>🏪</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {s.customer_name}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>{s.customer_code}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="modal-actions" style={{ marginTop: 16 }}>
                  <button type="button" className="btn btn-ghost" onClick={() => { setShowAssignModal(false); setSelectedStoreIds([]); setStoreSearch(''); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={assigning || selectedStoreIds.length === 0}>
                    {assigning ? <><span className="spinner spinner-sm" /> Assigning...</> : `Assign ${selectedStoreIds.length > 0 ? `(${selectedStoreIds.length})` : ''}`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Create Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ borderRadius: 28, maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 24, color: 'var(--text)', letterSpacing: '-0.02em' }}>Create New Salesman</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">First Name</label>
                  <input className="input" placeholder="John" value={form.first_name}
                    onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required />
                </div>
                <div className="field">
                  <label className="label">Last Name</label>
                  <input className="input" placeholder="Doe" value={form.last_name}
                    onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required />
                </div>
              </div>
              <div className="field">
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="john@example.com" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="field">
                <label className="label">Password</label>
                <input className="input" type="password" placeholder="Minimum 8 characters" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={8} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? <><span className="spinner spinner-sm" /> Creating...</> : 'Create Salesman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

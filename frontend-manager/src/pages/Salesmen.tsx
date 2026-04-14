import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { rolesApi } from '../api';
import { useAuth } from '../AuthContext';
import { fetchSalesmen, invalidateSalesmen } from '../store/salesmenSlice';
import type { SalesMan } from '../store/salesmenSlice';
import type { RootState, AppDispatch } from '../store';


interface CreateForm {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  region: string;
  specialization: string;
  capacity: string;
}

const EMPTY_FORM: CreateForm = { first_name: '', last_name: '', email: '', phone: '', region: '', specialization: '', capacity: '' };

export default function Salesmen() {
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const { items: salesmen, status } = useSelector((s: RootState) => s.salesmen);
  const loading = status === 'loading' || status === 'idle';

  const [showModal, setShowModal] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateForm>(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<SalesMan | null>(null);
  const [deleting, setDeleting] = useState(false);

  const managerId = user?.linked_entity_id ?? undefined;

  useEffect(() => {
    if (status === 'idle') dispatch(fetchSalesmen(managerId));
  }, [status, dispatch, managerId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      await rolesApi.createSalesMan({
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        region: form.region,
        specialization: form.specialization,
        manager_id: user?.linked_entity_id ?? user?.id ?? '',
      });
      setSuccess('Hunter created successfully!');
      setShowModal(false);
      setForm(EMPTY_FORM);
      dispatch(invalidateSalesmen());
      dispatch(fetchSalesmen(managerId));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create hunter');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await rolesApi.deleteSalesMan(confirmDelete.hunter_id);
      setSuccess(`${confirmDelete.name ?? confirmDelete.hunter_id} deleted successfully.`);
      if (selectedId === confirmDelete.hunter_id) setSelectedId(null);
      setConfirmDelete(null);
      dispatch(invalidateSalesmen());
      dispatch(fetchSalesmen(managerId));
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete hunter');
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const selected = salesmen.find(s => s.hunter_id === selectedId);

  const initials = (name: string | null) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hunters</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            Manage your sales team · {salesmen.length} member{salesmen.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button className="btn btn-primary" style={{ padding: '12px 24px', fontSize: 16 }} onClick={() => { setShowModal(true); setError(''); }}>
          + New Hunter
        </button>
      </div>

      {success && <div className="success-msg">{success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: selectedId ? '1fr 360px' : '1fr', gap: 24 }}>
        {/* List */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: 24 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
              <div className="spinner" />
            </div>
          ) : salesmen.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 40 }}>👥</div>
              <p>No hunters yet</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
                Create First Hunter
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Region</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {salesmen.map(s => (
                    <tr
                      key={s.hunter_id}
                      style={{ cursor: 'pointer', background: selectedId === s.hunter_id ? 'var(--cream-bg)' : undefined }}
                      onClick={() => setSelectedId(s.hunter_id)}
                    >
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                            background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white', fontWeight: 700, fontSize: 15,
                          }}>
                            {initials(s.name)}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 15 }}>{s.name ?? '—'}</div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--muted)' }}>{s.email ?? '—'}</td>
                      <td style={{ color: 'var(--muted)' }}>{s.region ?? '—'}</td>
                      <td>
                        <span className={`badge ${s.status === 'active' ? 'badge-green' : 'badge-gray'}`}>
                          {s.status ?? 'Unknown'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm"
                          style={{ background: '#FEE2E2', color: '#DC2626', border: 'none', cursor: 'pointer', borderRadius: 8, padding: '6px 12px', fontWeight: 600, fontSize: 13 }}
                          onClick={e => { e.stopPropagation(); setConfirmDelete(s); setError(''); }}
                        >
                          Delete
                        </button>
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text)' }}>Hunter Details</h3>
              <button
                style={{ background: 'var(--border-light)', border: 'none', cursor: 'pointer', fontSize: 14, width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setSelectedId(null)}
              >✕</button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, background: 'var(--cream-bg)', marginBottom: 16 }}>
              <div style={{
                width: 56, height: 56, borderRadius: 14, flexShrink: 0,
                background: 'linear-gradient(135deg, #D4922E 0%, #C8892A 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontWeight: 700, fontSize: 18,
              }}>
                {initials(selected.name)}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{selected.name ?? '—'}</div>
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>{selected.email ?? '—'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Hunter ID', value: selected.hunter_id },
                { label: 'Phone', value: selected.phone ?? '—' },
                { label: 'Region', value: selected.region ?? '—' },
                { label: 'Specialization', value: selected.specialization ?? '—' },
                { label: 'Capacity', value: selected.capacity != null ? String(selected.capacity) : '—' },
                { label: 'Manager ID', value: selected.manager_id ?? '—' },
                { label: 'Status', value: selected.status ?? '—' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ color: 'var(--muted)' }}>{row.label}</span>
                  <span style={{ fontWeight: 600 }}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal" style={{ borderRadius: 24, maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 12, color: 'var(--text)' }}>Delete Hunter</h3>
            <p style={{ color: 'var(--muted)', fontSize: 15, marginBottom: 24 }}>
              Are you sure you want to delete <strong>{confirmDelete.name ?? confirmDelete.hunter_id}</strong>? This action cannot be undone.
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

      {/* Create Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ borderRadius: 28, maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 24, color: 'var(--text)', letterSpacing: '-0.02em' }}>Create New Hunter</h3>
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">Email</label>
                  <input className="input" type="email" placeholder="john@example.com" value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="label">Phone</label>
                  <input className="input" placeholder="+91 9876543210" value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">Region</label>
                  <input className="input" placeholder="Mumbai" value={form.region}
                    onChange={e => setForm(f => ({ ...f, region: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="label">Specialization</label>
                  <input className="input" placeholder="Gold / Diamond" value={form.specialization}
                    onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? <><span className="spinner spinner-sm" /> Creating...</> : 'Create Hunter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

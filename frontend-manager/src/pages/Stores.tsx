import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { customersApi } from '../api';
import { fetchStores, invalidateStores } from '../store/storesSlice';
import type { RootState, AppDispatch } from '../store';

interface Store {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  customer_type: string;
  city?: string;
  phone?: string;
  address?: string;
  email?: string;
  price_tier?: string;
  margin_pct?: number;
  contact_person?: string;
  credit_limit?: number;
  credit_days?: number;
  lat?: number;
  lng?: number;
}

const EMPTY_FORM = {
  customer_code: '',
  customer_name: '',
  customer_type: 'RETAIL',
  price_tier: 'STANDARD',
  margin_pct: '0',
  contact_person: '',
  credit_limit: '0',
  credit_days: '30',
  city: '',
  phone: '',
  address: '',
  email: '',
};

export default function Stores() {
  const dispatch = useDispatch<AppDispatch>();
  const { items: stores, status } = useSelector((s: RootState) => s.stores);
  const loading = status === 'loading' || status === 'idle';

  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editStore, setEditStore] = useState<Store | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchStores());
  }, [status, dispatch]);

  const openCreate = () => {
    setEditStore(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowModal(true);
  };

  const openEdit = (store: Store) => {
    setEditStore(store);
    setForm({
      customer_code: store.customer_code,
      customer_name: store.customer_name,
      customer_type: store.customer_type,
      price_tier: store.price_tier ?? 'STANDARD',
      margin_pct: store.margin_pct != null ? String(store.margin_pct) : '0',
      contact_person: store.contact_person ?? '',
      credit_limit: store.credit_limit != null ? String(store.credit_limit) : '0',
      credit_days: store.credit_days != null ? String(store.credit_days) : '30',
      city: store.city ?? '',
      phone: store.phone ?? '',
      address: store.address ?? '',
      email: store.email ?? '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        margin_pct: parseFloat(form.margin_pct) || 0,
        credit_limit: parseFloat(form.credit_limit) || 0,
        credit_days: parseInt(form.credit_days, 10) || 0,
      };
      if (editStore) {
        await customersApi.update(editStore.customer_id, payload);
        setSuccess('Store updated!');
      } else {
        await customersApi.create(payload);
        setSuccess('Store created!');
      }
      setShowModal(false);
      dispatch(invalidateStores());
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save store');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customer_id: string) => {
    if (!window.confirm('Delete this store? This cannot be undone.')) return;
    setDeleting(customer_id);
    try {
      await customersApi.delete(customer_id);
      setSuccess('Store deleted');
      dispatch(invalidateStores());
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setSuccess('');
    } finally {
      setDeleting(null);
    }
  };

  const filtered = stores.filter(s =>
    s.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.customer_code?.toLowerCase().includes(search.toLowerCase()) ||
    s.city?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Stores</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            Manage all stores & customers ({stores.length} total)
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Store</button>
      </div>

      {success && <div className="success-msg">{success}</div>}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {/* Search bar */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <input
            className="input"
            placeholder="🔍  Search by name, code or city..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: 360 }}
          />
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
            <div className="spinner" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 40 }}>🏪</div>
            <p>{search ? 'No stores match your search' : 'No stores yet'}</p>
            {!search && (
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={openCreate}>
                Add First Store
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Store Name</th>
                  <th>Code</th>
                  <th>Type</th>
                  <th>City</th>
                  <th>Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(store => (
                  <tr key={store.customer_id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                          background: 'var(--cream-bg)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 18,
                        }}>🏪</div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{store.customer_name}</div>
                          {store.address && (
                            <div style={{ color: 'var(--muted)', fontSize: 12 }}>{store.address}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td><span className="badge badge-gray">{store.customer_code}</span></td>
                    <td><span className="badge badge-orange">{store.customer_type}</span></td>
                    <td style={{ color: 'var(--muted)' }}>{store.city || '—'}</td>
                    <td style={{ color: 'var(--muted)' }}>{store.phone || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(store)}>Edit</button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(store.customer_id)}
                          disabled={deleting === store.customer_id}
                        >
                          {deleting === store.customer_id ? '...' : 'Delete'}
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

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">{editStore ? 'Edit Store' : 'Add New Store'}</h3>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleSave}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">Store Name *</label>
                  <input className="input" placeholder="Jewel Palace" value={form.customer_name}
                    onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} required />
                </div>
                <div className="field">
                  <label className="label">Store Code *</label>
                  <input className="input" placeholder="STR001" value={form.customer_code}
                    onChange={e => setForm(f => ({ ...f, customer_code: e.target.value }))} required />
                </div>
                <div className="field">
                  <label className="label">Type</label>
                  <select className="input" value={form.customer_type}
                    onChange={e => setForm(f => ({ ...f, customer_type: e.target.value }))}>
                    <option value="RETAIL">RETAIL</option>
                    <option value="WHOLESALE">WHOLESALE</option>
                    <option value="FRANCHISE">FRANCHISE</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Price Tier</label>
                  <select className="input" value={form.price_tier}
                    onChange={e => setForm(f => ({ ...f, price_tier: e.target.value }))}>
                    <option value="STANDARD">STANDARD</option>
                    <option value="PREMIUM">PREMIUM</option>
                    <option value="ECONOMY">ECONOMY</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label className="label">Contact Person *</label>
                <input className="input" placeholder="John Smith" value={form.contact_person}
                  onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} required />
              </div>
              <div className="field">
                <label className="label">Address</label>
                <input className="input" placeholder="123 Main Street" value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">City</label>
                  <input className="input" placeholder="Mumbai" value={form.city}
                    onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="label">Phone</label>
                  <input className="input" placeholder="+91 9876543210" value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="field">
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="store@example.com" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <div className="field">
                  <label className="label">Margin %</label>
                  <input className="input" type="number" min="0" max="100" step="0.1" placeholder="0" value={form.margin_pct}
                    onChange={e => setForm(f => ({ ...f, margin_pct: e.target.value }))} required />
                </div>
                <div className="field">
                  <label className="label">Credit Limit (₹)</label>
                  <input className="input" type="number" min="0" placeholder="0" value={form.credit_limit}
                    onChange={e => setForm(f => ({ ...f, credit_limit: e.target.value }))} required />
                </div>
                <div className="field">
                  <label className="label">Credit Days</label>
                  <input className="input" type="number" min="0" placeholder="30" value={form.credit_days}
                    onChange={e => setForm(f => ({ ...f, credit_days: e.target.value }))} required />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><span className="spinner spinner-sm" /> Saving...</> : editStore ? 'Save Changes' : 'Create Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

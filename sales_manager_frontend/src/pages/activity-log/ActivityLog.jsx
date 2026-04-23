import { useState, useEffect } from 'react';
import { Filter, Download, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import { timeAgo } from '../../utils/formatDate';
import { SkeletonBlock } from '../../components/common/Skeleton';

const ENTITY_TYPES = ['PARTY', 'ORDER', 'HUNTER', 'TERRITORY', 'CUSTOMER', 'PRODUCT', 'ASSIGNMENT', 'DISCOUNT_RULE'];
const ACTION_OPTIONS = [
  'ASSIGNED', 'REASSIGNED', 'STAGE_CHANGED', 'NOTE_ADDED',
  'ORDER_SUBMITTED', 'ORDER_APPROVED', 'ORDER_REJECTED', 'ORDER_REWORK',
  'VISIT_LOGGED', 'CREATED', 'UPDATED', 'DEACTIVATED', 'AVAILABILITY_CHANGED',
];
const ACTION_COLORS = {
  ASSIGNED:              'bg-info-bg text-info',
  REASSIGNED:            'bg-info-bg text-info',
  STAGE_CHANGED:         'bg-gold-subtle text-gold-text',
  ORDER_SUBMITTED:       'bg-warning-bg text-warning',
  ORDER_APPROVED:        'bg-success-bg text-success',
  ORDER_REJECTED:        'bg-danger-bg text-danger',
  ORDER_REWORK:          'bg-rework-bg text-rework',
  NOTE_ADDED:            'bg-stone-100 text-stone-600',
  VISIT_LOGGED:          'bg-diamond-bg text-diamond',
  CREATED:               'bg-success-bg text-success',
  DEACTIVATED:           'bg-danger-bg text-danger',
  AVAILABILITY_CHANGED:  'bg-gold-subtle text-gold-text',
};
const ENTITY_LINKS = {
  PARTY:     (id) => `/leads/${id}`,
  ORDER:     (id) => `/orders/${id}`,
  HUNTER:    (id) => `/hunters/${id}`,
  TERRITORY: (id) => `/territories/${id}`,
  CUSTOMER:  (id) => `/customers/${id}`,
  PRODUCT:   (id) => `/products/${id}`,
};
const LIMIT = 50;

const Sel = ({ value, onChange, options, placeholder }) => (
  <select value={value} onChange={e => onChange(e.target.value)}
    className="border border-default rounded px-3 py-2 text-sm font-sans text-stone-700 bg-white focus:outline-none focus:border-gold transition-colors">
    <option value="">{placeholder}</option>
    {options.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
  </select>
);

export default function ActivityLog() {
  const [filters, setFilters]       = useState({ entity_type: '', action: '' });
  const [items, setItems]           = useState([]);
  const [total, setTotal]           = useState(0);
  const [skip, setSkip]             = useState(0);
  const [loading, setLoading]       = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => { document.title = 'Activity Log — StackLogix Sales Manager'; }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setSkip(0);
      try {
        const params = { skip: 0, limit: LIMIT };
        if (filters.entity_type) params.entity_type = filters.entity_type;
        if (filters.action)      params.action      = filters.action;
        const res = await client.get('/activity-log', { params });
        if (!cancelled) {
          setItems(Array.isArray(res.data?.items) ? res.data.items : []);
          setTotal(res.data?.total || 0);
        }
      } catch { if (!cancelled) setItems([]); }
      finally  { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [filters]);

  const handleLoadMore = async () => {
    const newSkip = skip + LIMIT;
    setLoadingMore(true);
    try {
      const params = { skip: newSkip, limit: LIMIT };
      if (filters.entity_type) params.entity_type = filters.entity_type;
      if (filters.action)      params.action      = filters.action;
      const res = await client.get('/activity-log', { params });
      const newItems = Array.isArray(res.data?.items) ? res.data.items : [];
      setItems(prev => [...prev, ...newItems]);
      setSkip(newSkip);
    } catch {}
    finally { setLoadingMore(false); }
  };

  const exportCSV = () => {
    const hdrs = ['Timestamp','Entity Type','Entity ID','Action','Actor','Role','Old Value','New Value','Note'];
    const rows = items.map(a =>
      [a.timestamp, a.entity_type, a.entity_id, a.action, a.actor_name, a.actor_role, a.old_value, a.new_value, a.note]
        .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const blob = new Blob([[hdrs.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `activity-log-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const setFilter = (key) => (val) => setFilters(f => ({ ...f, [key]: val }));
  const hasMore = items.length > 0 && items.length < total;

  const Th = ({ children }) => <th className="pb-2 pt-3 px-4 text-left font-sans font-semibold text-[10px] uppercase tracking-widest text-stone-400 whitespace-nowrap">{children}</th>;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Activity Log</h1>
        <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 border border-default rounded font-sans text-sm text-stone-600 hover:bg-stone-50 transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center bg-white border border-default rounded-lg px-4 py-3">
        <Filter size={14} className="text-stone-400 shrink-0" />
        <Sel value={filters.entity_type} onChange={setFilter('entity_type')} options={ENTITY_TYPES} placeholder="All Entity Types" />
        <Sel value={filters.action}      onChange={setFilter('action')}      options={ACTION_OPTIONS} placeholder="All Actions" />
        {(filters.entity_type || filters.action) && (
          <button onClick={() => setFilters({ entity_type: '', action: '' })} className="text-sm font-sans text-stone-400 hover:text-stone-700 underline">Clear</button>
        )}
        {total > 0 && <span className="ml-auto text-xs font-mono text-stone-400">{total.toLocaleString()} events</span>}
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-card border border-default overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="border-b border-default bg-stone-50">
              <tr><Th>When</Th><Th>Entity</Th><Th>ID</Th><Th>Action</Th><Th>Actor</Th><Th>Change</Th><Th>Note</Th></tr>
            </thead>
            <tbody>
              {loading && items.length === 0 && [...Array(8)].map((_, i) => (
                <tr key={i} className="border-b border-subtle">
                  {[...Array(7)].map((_, j) => <td key={j} className="px-4 py-3"><SkeletonBlock className="h-4 w-full" /></td>)}
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-14 text-center text-stone-400 font-sans text-sm">No activity matched your filters.</td></tr>
              )}
              {items.map(a => {
                const linkFn = ENTITY_LINKS[a.entity_type];
                const href   = linkFn && a.entity_id ? linkFn(a.entity_id) : null;
                const actionClass = ACTION_COLORS[a.action] || 'bg-stone-100 text-stone-600';
                return (
                  <tr key={a.activity_id} className="hover:bg-surface-muted border-b border-subtle">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs font-sans text-stone-500">{timeAgo(a.timestamp)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded uppercase tracking-wide">{a.entity_type}</span>
                    </td>
                    <td className="px-4 py-3">
                      {href ? (
                        <Link to={href} className="font-mono text-xs text-gold hover:underline">{a.entity_id}</Link>
                      ) : (
                        <span className="font-mono text-xs text-stone-400">{a.entity_id || '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded-pill uppercase tracking-wide whitespace-nowrap ${actionClass}`}>
                        {(a.action || '').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-sm font-sans text-stone-700">{a.actor_name || '—'}</p>
                      {a.actor_role && <p className="text-[10px] text-stone-400 uppercase tracking-wide">{a.actor_role}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {(a.old_value || a.new_value) ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {a.old_value && <span className="font-mono text-[10px] bg-danger-bg text-danger px-1.5 py-0.5 rounded line-through max-w-[90px] truncate">{a.old_value}</span>}
                          {a.old_value && a.new_value && <span className="text-stone-300 text-xs">→</span>}
                          {a.new_value && <span className="font-mono text-[10px] bg-success-bg text-success px-1.5 py-0.5 rounded max-w-[90px] truncate">{a.new_value}</span>}
                        </div>
                      ) : <span className="text-stone-300 text-sm">—</span>}
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="text-xs font-sans text-stone-500 truncate" title={a.note || ''}>{a.note || '—'}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {hasMore && (
          <div className="p-4 border-t border-default flex justify-center">
            <button onClick={handleLoadMore} disabled={loadingMore}
              className="flex items-center gap-2 px-5 py-2 border border-default rounded font-sans text-sm text-stone-600 hover:bg-stone-50 disabled:opacity-50 transition-colors">
              <ChevronDown size={14} />
              {loadingMore ? 'Loading…' : `Load More (${total - items.length} remaining)`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

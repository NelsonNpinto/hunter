import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, ClipboardCheck } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { formatINR } from '../../utils/formatINR';
import { formatDateTime, daysSince } from '../../utils/formatDate';
import { ORDER_STATUSES, STATUS_COLORS } from '../../utils/constants';

import DataTable from '../../components/common/DataTable';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';

export default function OrdersList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState('submitted_at');
  const [sortDir, setSortDir] = useState('desc');
  const handleSort = (key, dir) => { setSortKey(key); setSortDir(dir); setPage(1); };
  
  useEffect(() => { document.title = 'Orders — StackLogix Sales Manager'; }, []);

  // Sync basic filters from URL (e.g. from dashboard ?status=PENDING_APPROVAL)
  useEffect(() => {
    const status = searchParams.get('status');
    if (status) setFilters((f) => ({ ...f, status }));
  }, [searchParams]);

  // Status Tabs
  const activeStatus = filters.status || 'ALL';
  const TAB_LABELS = { DRAFT: 'Draft', SUBMITTED: 'Submitted', PENDING_APPROVAL: 'Pending Approval', APPROVED: 'Approved', REJECTED: 'Rejected', REWORK: 'Rework' };
  const tabs = [
    { key: 'ALL', label: 'All Orders' },
    ...ORDER_STATUSES.map(s => ({ key: s, label: TAB_LABELS[s] || s }))
  ];

  // Fetch Data
  const { data: ordersData, loading } = useApi('/orders', {
    skip: (page - 1) * 20,
    limit: 20,
    ...filters,
    search: searchQuery || undefined,
    sort_by: sortKey,
    sort_dir: sortDir,
  }, [page, filters, searchQuery, sortKey, sortDir]);

  const { data: huntersData } = useApi('/hunters');
  const hunters = Array.isArray(huntersData?.items) ? huntersData.items : [];

  const { data: territoriesData } = useApi('/territories');
  const territories = Array.isArray(territoriesData?.items) ? territoriesData.items : [];

  const orders = Array.isArray(ordersData?.items) ? ordersData.items : [];
  const totalOrders = ordersData?.total || 0;

  // Additional Filters
  const filterConfig = [
    { key: 'hunter_id', label: 'Hunter', options: hunters.map(h => ({ value: h.hunter_id, label: h.name })) },
    { key: 'territory_id', label: 'Territory', options: territories.map(t => ({ value: t.territory_id, label: t.name })) },
  ];

  const columns = [
    { key: 'so_id', label: 'Order #', sortable: true, render: (val, row) => (
      <button className="font-mono font-medium text-stone-800 hover:text-gold text-left" onClick={(e) => { e.stopPropagation(); navigate(`/orders/${row.so_id}`); }}>{val}</button>
    )},
    { key: 'customer_name', label: 'Store / Customer', render: (val, row) => <span className="font-sans">{val || row.party_name || '—'}</span> },
    { key: 'hunter_name', label: 'Hunter', render: (val) => <span className="text-stone-600 font-sans">{val || '—'}</span> },
    { key: 'order_type', label: 'Type', render: (val) => val ? <Badge label={val} colorBg="bg-stone-100" colorText="text-stone-600" /> : <span className="text-stone-300">—</span> },
    { key: 'order_date', label: 'Order Date', sortable: true, render: (val) => <span className="text-stone-500 font-mono text-xs">{formatDateTime(val)}</span> },
    { key: 'total_amount', label: 'Total (₹)', sortable: true, render: (val) => <span className="font-mono font-semibold text-stone-800 tabular-nums">{formatINR(val)}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (val) => <Badge type="status" label={val} /> },
    { key: 'submitted_at', label: 'Pending', sortable: true, render: (val, row) => {
      if (row.status !== 'PENDING_APPROVAL' || !val) return <span className="text-stone-300">—</span>;
      const d = daysSince(val);
      return d != null ? <span className={`font-mono text-xs font-semibold ${d > 2 ? 'text-danger' : 'text-stone-500'}`}>{d}d</span> : <span className="text-stone-300">—</span>;
    }},
    { key: '_actions', label: '', render: (_, row) => row.status === 'PENDING_APPROVAL' ? (
      <button
        onClick={(e) => { e.stopPropagation(); navigate(`/orders/${row.so_id}`); }}
        className="px-3 py-1 text-xs font-sans font-medium bg-warning-bg text-warning border border-warning/40 rounded hover:bg-warning hover:text-white transition-all whitespace-nowrap"
      >Review →</button>
    ) : null },
  ];

  return (
    <div className="flex flex-col h-full space-y-6">
      
      {/* ── Header ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Sales Orders</h1>
        <button className="flex items-center gap-2 px-4 py-2 border border-default rounded bg-white text-sm font-sans font-medium text-stone-600 hover:bg-surface-muted transition-colors shadow-sm">
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* ── Tabs ──────────────────────────────────────────────── */}
      <div className="flex gap-2 border-b border-default overflow-x-auto pb-px">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => { setFilters(f => ({ ...f, status: t.key === 'ALL' ? '' : t.key })); setPage(1); }}
            className={`px-4 py-3 text-sm font-sans font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
              activeStatus === t.key
                ? 'border-gold text-gold-text bg-gold-subtle/30'
                : 'border-transparent text-stone-500 hover:text-stone-800 hover:border-stone-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Filters ───────────────────────────────────────────── */}
      <FilterBar
        filters={filterConfig}
        values={filters}
        onChange={(f) => { setFilters(f); setPage(1); }}
        onSearch={(s) => { setSearchQuery(s); setPage(1); }}
        placeholder="Search Order ID..."
      />

      {/* ── Date Range ────────────────────────────────────────── */}
      <div className="flex items-center gap-3 flex-wrap text-xs font-sans">
        <span className="text-stone-400 font-medium">Order Date:</span>
        <input type="date" value={filters.date_from || ''}
          onChange={(e) => { setFilters(f => ({ ...f, date_from: e.target.value || undefined })); setPage(1); }}
          className="border border-default rounded px-2 py-1 font-mono text-stone-700 outline-none focus:border-gold bg-white" />
        <span className="text-stone-400">to</span>
        <input type="date" value={filters.date_to || ''}
          onChange={(e) => { setFilters(f => ({ ...f, date_to: e.target.value || undefined })); setPage(1); }}
          className="border border-default rounded px-2 py-1 font-mono text-stone-700 outline-none focus:border-gold bg-white" />
        {(filters.date_from || filters.date_to) && (
          <button onClick={() => { setFilters(f => { const {date_from, date_to, ...rest} = f; return rest; }); setPage(1); }}
            className="text-stone-400 hover:text-stone-700">Clear ×</button>
        )}
      </div>

      {/* ── Table ─────────────────────────────────────────────── */}
      <div className="flex-1">
        <DataTable
          columns={columns}
          data={orders}
          loading={loading}
          total={totalOrders}
          page={page}
          onPageChange={setPage}
          rowKey="so_id"
          onRowClick={(row) => navigate(`/orders/${row.so_id}`)}
          onSort={handleSort}
          sortKey={sortKey}
          sortDir={sortDir}
        />
      </div>

    </div>
  );
}

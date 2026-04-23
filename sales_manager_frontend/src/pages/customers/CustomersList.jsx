import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { formatINR } from '../../utils/formatINR';
import DataTable from '../../components/common/DataTable';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';

export default function CustomersList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({ city: '', status: '', territory_id: '' });

  const { data: customersData, loading } = useApi('/customers', {
    search: searchQuery || undefined,
    city: filters.city || undefined,
    status: filters.status || undefined,
    territory_id: filters.territory_id || undefined,
  });
  const { data: territoriesData } = useApi('/territories', { limit: 100 });

  useEffect(() => { document.title = 'Customers — StackLogix Sales Manager'; }, []);

  const customers = Array.isArray(customersData?.items) ? customersData.items : [];
  const territories = Array.isArray(territoriesData?.items) ? territoriesData.items : [];

  const filterConfig = [
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'INACTIVE', label: 'Inactive' },
        { value: 'SUSPENDED', label: 'Suspended' },
      ],
    },
    {
      key: 'territory_id',
      label: 'Territory',
      options: territories.map((t) => ({ value: t.territory_id, label: t.name })),
    },
  ];

  const columns = [
    { key: 'customer_name', label: 'Customer', render: (val, row) => (
      <div>
        <Link to={`/customers/${row.customer_id}`} className="font-serif font-semibold text-stone-800 hover:text-gold transition-colors">{val}</Link>
        {row.customer_code && <p className="font-mono text-[11px] text-stone-400 mt-0.5">{row.customer_code}</p>}
      </div>
    )},
    { key: 'city', label: 'City', render: (val) => val || '—' },
    { key: 'territory_name', label: 'Territory', render: (val, row) => val
      ? <Link to={`/territories/${row.territory_id}`} className="text-sm text-stone-600 hover:text-gold transition-colors">{val}</Link>
      : <span className="text-xs text-stone-400">—</span>
    },
    { key: 'hunter_name', label: 'Hunter', render: (val, row) => val
      ? <Link to={`/hunters/${row.assigned_hunter_id}`} className="text-sm text-stone-600 hover:text-gold transition-colors">{val}</Link>
      : <span className="text-xs text-stone-400">Unassigned</span>
    },
    { key: 'credit_limit', label: 'Credit Limit', render: (val) => <span className="font-mono text-stone-700">{formatINR(val)}</span> },
    { key: 'outstanding_balance', label: 'Outstanding', render: (val) => <span className={`font-mono font-semibold ${val > 0 ? 'text-danger' : 'text-stone-500'}`}>{formatINR(val)}</span> },
    { key: 'status', label: 'Status', render: (val) => val
      ? <Badge label={val} colorBg={val === 'ACTIVE' ? 'bg-success-bg' : val === 'SUSPENDED' ? 'bg-danger-bg' : 'bg-stone-100'} colorText={val === 'ACTIVE' ? 'text-success' : val === 'SUSPENDED' ? 'text-danger' : 'text-stone-500'} />
      : '—'
    },
  ];

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Customers</h1>
      </div>

      <FilterBar
        filters={filterConfig}
        values={filters}
        onChange={(f) => setFilters((prev) => ({ ...prev, ...f }))}
        onSearch={(s) => setSearchQuery(s)}
        placeholder="Search customer name, code, or GST..."
      />

      <div className="flex-1 bg-white rounded-lg shadow-card border border-default p-1 overflow-hidden">
        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          rowKey="customer_id"
        />
      </div>
    </div>
  );
}

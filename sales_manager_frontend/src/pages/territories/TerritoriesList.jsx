import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import DataTable from '../../components/common/DataTable';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';

export default function TerritoriesList() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  
  const { data: territoriesData, loading } = useApi('/territories', { search: searchQuery || undefined });

  useEffect(() => { document.title = 'Territories — StackLogix Sales Manager'; }, []);

  const territories = Array.isArray(territoriesData?.items) ? territoriesData.items : [];

  const columns = [
    { key: 'name', label: 'Territory', render: (val, row) => (
      <div>
        <span className="font-serif font-semibold text-stone-800 hover:text-gold cursor-pointer" onClick={() => navigate(`/territories/${row.territory_id}`)}>{val}</span>
        {row.city && <p className="text-xs text-stone-400 font-sans mt-0.5">{row.city}</p>}
      </div>
    )},
    { key: 'region', label: 'Region', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'primary_hunter_name', label: 'Primary Hunter', render: (val, row) => val
      ? <Link to={`/hunters/${row.primary_hunter}`} className="text-sm font-sans text-stone-700 hover:text-gold transition-colors" onClick={(e) => e.stopPropagation()}>{val}</Link>
      : <span className="text-xs text-stone-400">—</span>
    },
    { key: 'secondary_hunter_name', label: 'Secondary Hunter', render: (val, row) => val
      ? <Link to={`/hunters/${row.secondary_hunter}`} className="text-sm font-sans text-stone-500 hover:text-gold transition-colors" onClick={(e) => e.stopPropagation()}>{val}</Link>
      : <span className="text-xs text-stone-400">—</span>
    },
    { key: 'active_lead_count', label: 'Active Leads', render: (val) => <span className="font-mono text-sm text-stone-700">{val ?? '—'}</span> },
    { key: 'customer_count', label: 'Customers', render: (val) => <span className="font-mono text-sm text-stone-700">{val ?? '—'}</span> },
    { key: 'status', label: 'Status', render: (val) => val != null
      ? <Badge label={val ? 'Active' : 'Inactive'} colorBg={val ? 'bg-success-bg' : 'bg-stone-100'} colorText={val ? 'text-success' : 'text-stone-500'} />
      : '—'
    },
  ];

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Territories</h1>
      </div>

      <FilterBar
        onSearch={(s) => setSearchQuery(s)}
        placeholder="Search territory or region..."
      />

      <div className="flex-1 bg-white rounded-lg shadow-card border border-default p-1 overflow-hidden">
        <DataTable
          columns={columns}
          data={territories}
          loading={loading}
          rowKey="territory_id"
        />
      </div>
    </div>
  );
}

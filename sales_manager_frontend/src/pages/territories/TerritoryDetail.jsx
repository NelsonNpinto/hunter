import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Users, Building2, AlertTriangle, TrendingUp, IndianRupee } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { formatINR } from '../../utils/formatINR';

import TabGroup from '../../components/common/TabGroup';
import DataTable from '../../components/common/DataTable';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonBlock } from '../../components/common/Skeleton';
import Badge from '../../components/common/Badge';

export default function TerritoryDetail() {
  const { territoryId } = useParams();
  const navigate = useNavigate();

  const { data: territory, loading, error } = useApi(`/territories/${territoryId}`);

  useEffect(() => {
    if (territory) document.title = `${territory.name} — StackLogix Sales Manager`;
  }, [territory]);

  if (loading) return (
    <div className="space-y-5">
      <SkeletonBlock className="h-6 w-24" />
      <SkeletonBlock className="h-28 w-full rounded-lg" />
      <SkeletonBlock className="h-16 w-full rounded-lg" />
      <SkeletonBlock className="h-96 w-full rounded-lg" />
    </div>
  );

  if (error || !territory) return <EmptyState icon={AlertTriangle} title="Territory not found" message={error} />;

  const stats = territory.stats || {};

  const tabs = [
    { key: 'hunters', label: 'Assigned Hunters', icon: Users, count: territory.hunters?.length || 0 },
    { key: 'customers', label: 'Customers', icon: Building2, count: territory.customers?.length || 0 },
    { key: 'leads', label: 'Active Leads', icon: TrendingUp, count: territory.active_leads?.length || 0 },
  ];

  const hunterCols = [
    { key: 'name', label: 'Hunter', render: (val, row) => (
      <Link to={`/hunters/${row.hunter_id}`} className="font-medium text-stone-800 hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'role', label: 'Role', render: (val) => (
      <span className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${val === 'primary' ? 'bg-gold-subtle text-gold-text' : 'bg-stone-100 text-stone-600'}`}>
        {val === 'primary' ? 'Primary' : 'Secondary'}
      </span>
    )},
    { key: 'availability_status', label: 'Status', render: (val) => <Badge type="availability" label={val} /> },
    { key: 'current_lead_count', label: 'Active Leads', render: (val) => <span className="font-mono text-stone-700">{val ?? '—'}</span> },
  ];

  const customerCols = [
    { key: 'customer_name', label: 'Customer', render: (val, row) => (
      <Link to={`/customers/${row.customer_id}`} className="font-medium text-stone-800 hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'city', label: 'City' },
    { key: 'customer_type', label: 'Type', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'outstanding_balance', label: 'Outstanding', render: (val) => <span className={`font-mono text-sm ${val > 0 ? 'text-danger' : 'text-success'}`}>{formatINR(val)}</span> },
    { key: 'status', label: 'Status', render: (val) => val ? <Badge label={val} colorBg="bg-success-bg" colorText="text-success" /> : '—' },
  ];

  const leadCols = [
    { key: 'party_name', label: 'Store', render: (val, row) => (
      <Link to={`/leads/${row.party_id}`} className="font-medium text-stone-800 hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'stage', label: 'Stage', render: (val) => <Badge type="stage" label={val} /> },
    { key: 'priority', label: 'Priority', render: (val) => <Badge type="priority" label={val} /> },
    { key: 'hunter_name', label: 'Hunter', render: (val) => val || <span className="text-danger text-xs">Unassigned</span> },
  ];

  return (
    <div className="space-y-5 pb-12">
      
      <button onClick={() => navigate('/territories')} className="flex items-center gap-1 text-sm font-sans text-stone-500 hover:text-stone-800 transition-colors">
        <ArrowLeft size={14} /> Back to Territories
      </button>

      {/* Header */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gold-subtle flex items-center justify-center text-gold shrink-0">
            <MapPin size={22} />
          </div>
          <div>
            <h1 className="font-serif font-bold text-2xl text-stone-800">{territory.name}</h1>
            <p className="text-stone-500 text-sm font-sans mt-0.5">
              {territory.city && <span>{territory.city} · </span>}
              {territory.region}
            </p>
          </div>
        </div>
        {territory.status != null && (
          <Badge label={territory.status ? 'Active' : 'Inactive'} colorBg={territory.status ? 'bg-success-bg' : 'bg-stone-100'} colorText={territory.status ? 'text-success' : 'text-stone-500'} />
        )}
      </div>

      {/* Stats strip */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Leads', value: stats.total_leads ?? '—' },
            { label: 'Active Leads', value: stats.active_leads ?? '—' },
            { label: 'Converted', value: stats.converted != null ? `${stats.converted} (${stats.conversion_rate ?? 0}%)` : '—' },
            { label: 'Total Order Value', value: formatINR(stats.total_order_value), mono: true },
          ].map(({ label, value, mono }) => (
            <div key={label} className="bg-white border border-default rounded-lg p-4 shadow-sm">
              <p className="text-[10px] font-sans uppercase tracking-widest text-stone-400 mb-1">{label}</p>
              <p className={`font-semibold text-stone-800 ${mono ? 'font-mono text-sm' : 'font-serif text-xl'}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      <TabGroup tabs={tabs}>
        {(active) => (
          <div className="bg-white rounded-b-lg shadow-card border border-t-0 border-default p-6 min-h-[400px]">
            {active === 'hunters' && <DataTable columns={hunterCols} data={territory.hunters || []} rowKey="hunter_id" />}
            {active === 'customers' && <DataTable columns={customerCols} data={territory.customers || []} rowKey="customer_id" />}
            {active === 'leads' && <DataTable columns={leadCols} data={territory.active_leads || []} rowKey="party_id" />}
          </div>
        )}
      </TabGroup>
      
    </div>
  );
}

import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Building2, ClipboardCheck, FileText, AlertTriangle,
  Phone, Mail, MapPin, User, Link2,
} from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { formatINR } from '../../utils/formatINR';
import { formatDate } from '../../utils/formatDate';

import TabGroup from '../../components/common/TabGroup';
import DataTable from '../../components/common/DataTable';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonBlock } from '../../components/common/Skeleton';
import Badge from '../../components/common/Badge';

export default function CustomerDetail() {
  const { customerId } = useParams();
  const navigate = useNavigate();

  const { data: customer, loading, error } = useApi(`/customers/${customerId}`);

  useEffect(() => {
    if (customer) document.title = `${customer.customer_name} — StackLogix Sales Manager`;
  }, [customer]);

  if (loading) return (
    <div className="space-y-5">
      <SkeletonBlock className="h-6 w-24" />
      <SkeletonBlock className="h-44 w-full rounded-lg" />
      <SkeletonBlock className="h-96 w-full rounded-lg" />
    </div>
  );

  if (error || !customer) return <EmptyState icon={AlertTriangle} title="Customer not found" message={error} />;

  const utilization = customer.credit_limit > 0 ? (customer.outstanding_balance / customer.credit_limit) * 100 : 0;
  const totalOrdersValue = (customer.orders || []).reduce((s, o) => s + (o.total_amount || 0), 0);

  const tabs = [
    { key: 'orders', label: 'Sales Orders', icon: ClipboardCheck, count: customer.orders?.length || 0 },
    { key: 'invoices', label: 'Invoices', icon: FileText, count: customer.invoices?.length || 0 },
    { key: 'party', label: 'Linked Party', icon: Link2 },
    { key: 'history', label: 'Assignment History', icon: User, count: customer.assignment_history?.length || 0 },
  ];

  const orderCols = [
    { key: 'so_id', label: 'Order ID', render: (val) => (
      <Link to={`/orders/${val}`} className="font-mono font-semibold text-stone-800 hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'order_date', label: 'Date', render: (val) => <span className="text-xs text-stone-500">{formatDate(val)}</span> },
    { key: 'order_type', label: 'Type', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'total_amount', label: 'Value', render: (val) => <span className="font-mono font-semibold text-stone-800">{formatINR(val)}</span> },
    { key: 'status', label: 'Status', render: (val) => <Badge type="status" label={val} /> },
  ];

  const invoiceCols = [
    { key: 'sinv_id', label: 'Invoice ID', render: (val) => <span className="font-mono font-medium text-stone-800">{val}</span> },
    { key: 'invoice_date', label: 'Date', render: (val) => <span className="text-xs text-stone-500">{formatDate(val)}</span> },
    { key: 'total_invoice_value', label: 'Invoice Value', render: (val) => <span className="font-mono text-stone-800">{formatINR(val)}</span> },
    { key: 'amount_received', label: 'Received', render: (val) => <span className="font-mono text-success">{formatINR(val)}</span> },
    { key: 'balance_due', label: 'Balance Due', render: (val) => <span className={`font-mono font-semibold ${val > 0 ? 'text-danger' : 'text-stone-500'}`}>{formatINR(val)}</span> },
    { key: 'payment_status', label: 'Status', render: (val) => (
      <span className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${val === 'PAID' ? 'bg-success-bg text-success' : val === 'PARTIAL' ? 'bg-warning-bg text-warning' : 'bg-danger-bg text-danger'}`}>{val || '—'}</span>
    )},
  ];

  const historyCols = [
    { key: 'hunter_id', label: 'Hunter', render: (val) => val
      ? <Link to={`/hunters/${val}`} className="font-medium text-stone-700 hover:text-gold transition-colors text-sm">{val}</Link>
      : '—'
    },
    { key: 'role_type', label: 'Role', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'assigned_from', label: 'From', render: (val) => <span className="text-xs text-stone-500">{formatDate(val)}</span> },
    { key: 'assigned_to', label: 'To', render: (val) => val ? <span className="text-xs text-stone-500">{formatDate(val)}</span> : <span className="text-xs text-success font-medium">Current</span> },
    { key: 'reason', label: 'Reason', render: (val) => <span className="text-xs text-stone-500">{val || '—'}</span> },
  ];

  return (
    <div className="space-y-5 pb-12">
      
      <button onClick={() => navigate('/customers')} className="flex items-center gap-1 text-sm font-sans text-stone-500 hover:text-stone-800 transition-colors">
        <ArrowLeft size={14} /> Back to Customers
      </button>

      {/* Header */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-gold-subtle flex items-center justify-center text-gold shrink-0">
              <Building2 size={26} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="font-serif font-bold text-2xl text-stone-800">{customer.customer_name}</h1>
                {customer.status && (
                  <Badge label={customer.status} colorBg={customer.status === 'ACTIVE' ? 'bg-success-bg' : 'bg-danger-bg'} colorText={customer.status === 'ACTIVE' ? 'text-success' : 'text-danger'} />
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-sans text-stone-500 mt-1">
                {customer.city && <span className="flex items-center gap-1"><MapPin size={12} />{customer.city}</span>}
                {customer.territory_name && (
                  <Link to={`/territories/${customer.territory_id}`} className="flex items-center gap-1 hover:text-gold transition-colors"><MapPin size={12} />{customer.territory_name}</Link>
                )}
                {customer.gst_number && <span className="font-mono text-xs">{customer.gst_number}</span>}
                {customer.phone && <span className="flex items-center gap-1"><Phone size={12} />{customer.phone}</span>}
              </div>
              {customer.hunter_name && (
                <p className="text-xs font-sans text-stone-400 mt-1 flex items-center gap-1">
                  <User size={11} /> Hunter: <Link to={`/hunters/${customer.assigned_hunter_id}`} className="hover:text-gold transition-colors">{customer.hunter_name}</Link>
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-8 shrink-0">
            <div className="min-w-[140px]">
              <p className="text-[11px] uppercase tracking-widest text-stone-400 mb-1">Credit Utilization</p>
              <div className="flex items-end gap-2">
                <p className="font-mono text-xl font-semibold text-danger">{formatINR(customer.outstanding_balance)}</p>
                <p className="text-xs text-stone-500 mb-0.5">/ {formatINR(customer.credit_limit)}</p>
              </div>
              <div className="w-full bg-stone-100 h-1.5 rounded-full mt-2">
                <div className={`h-full rounded-full ${utilization > 90 ? 'bg-danger' : utilization > 70 ? 'bg-warning' : 'bg-success'}`} style={{ width: `${Math.min(utilization, 100)}%` }} />
              </div>
            </div>
            <div className="min-w-[120px]">
              <p className="text-[11px] uppercase tracking-widest text-stone-400 mb-1">Total Orders</p>
              <p className="font-mono text-xl font-semibold text-stone-800">{formatINR(totalOrdersValue)}</p>
              <p className="text-xs text-stone-400 mt-1">{customer.orders?.length || 0} orders</p>
            </div>
          </div>
        </div>
      </div>

      <TabGroup tabs={tabs}>
        {(active) => (
          <div className="bg-white rounded-b-lg shadow-card border border-t-0 border-default p-6 min-h-[400px]">
            {active === 'orders' && <DataTable columns={orderCols} data={customer.orders || []} rowKey="so_id" />}
            {active === 'invoices' && <DataTable columns={invoiceCols} data={customer.invoices || []} rowKey="sinv_id" />}
            {active === 'party' && (
              customer.party ? (
                <div className="max-w-lg space-y-4">
                  <h3 className="font-serif font-bold text-lg text-stone-800">Linked Lead Record</h3>
                  <div className="bg-surface-muted rounded-lg border border-default p-5 space-y-3">
                    {[
                      { label: 'Party ID', value: <Link to={`/leads/${customer.party.party_id}`} className="font-mono text-sm hover:text-gold">{customer.party.party_id}</Link> },
                      { label: 'Stage', value: <Badge type="stage" label={customer.party.stage} /> },
                      { label: 'Source', value: customer.party.source || '—' },
                      { label: 'Last Activity', value: formatDate(customer.party.last_activity_at) || '—' },
                      { label: 'Created', value: formatDate(customer.party.created_at) || '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between text-sm font-sans">
                        <span className="text-stone-400">{label}</span>
                        <span className="text-stone-700 font-medium">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon={Link2} title="No linked party record" message="This customer doesn't have a linked lead record." />
              )
            )}
            {active === 'history' && (
              customer.assignment_history?.length > 0
                ? <DataTable columns={historyCols} data={customer.assignment_history} rowKey="assignment_id" />
                : <EmptyState icon={User} title="No assignment history" message="No previous assignments recorded." />
            )}
          </div>
        )}
      </TabGroup>
      
    </div>
  );
}

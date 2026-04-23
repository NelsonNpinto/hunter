import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Target, Phone, Mail, Award,
  Users, ClipboardCheck, Activity, Clock, AlertTriangle,
  MessageSquare, Calendar, CheckCircle,
} from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import client from '../../api/client';
import { formatINR } from '../../utils/formatINR';
import { timeAgo, formatDate } from '../../utils/formatDate';
import { useToast } from '../../components/common/Toast';

import Badge from '../../components/common/Badge';
import TabGroup from '../../components/common/TabGroup';
import Timeline from '../../components/common/Timeline';
import DataTable from '../../components/common/DataTable';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonBlock } from '../../components/common/Skeleton';

// ─── Sub-components ────────────────────────────────────────────

const AVAILABILITY_OPTIONS = ['AVAILABLE', 'ON_FIELD', 'ON_LEAVE', 'INACTIVE'];

function StatBox({ icon: Icon, label, value, mono }) {
  return (
    <div className="bg-white rounded-lg shadow-card border border-default p-4 flex items-center gap-4">
      <div className="w-10 h-10 rounded-full bg-gold-subtle flex items-center justify-center text-gold shrink-0">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-widest text-stone-400 font-sans">{label}</p>
        <p className={`font-bold text-stone-800 ${mono ? 'font-mono text-base' : 'font-serif text-xl'}`}>{value}</p>
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────

export default function HunterDetail() {
  const { hunterId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: hunter, loading, error, refetch } = useApi(`/hunters/${hunterId}`);
  const [savingAvail, setSavingAvail] = useState(false);

  useEffect(() => {
    if (hunter) document.title = `${hunter.name} — StackLogix Sales Manager`;
  }, [hunter]);

  const handleAvailabilityChange = async (newStatus) => {
    setSavingAvail(true);
    try {
      await client.put(`/hunters/${hunterId}/availability`, { availability_status: newStatus });
      toast(`Availability updated to ${newStatus}`);
      refetch();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to update availability', 'error');
    } finally {
      setSavingAvail(false);
    }
  };

  if (loading) return (
    <div className="space-y-5">
      <SkeletonBlock className="h-6 w-24" />
      <div className="grid grid-cols-4 gap-4"><SkeletonBlock className="h-20" /><SkeletonBlock className="h-20" /><SkeletonBlock className="h-20" /><SkeletonBlock className="h-20" /></div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <SkeletonBlock className="h-[380px] col-span-1" />
        <SkeletonBlock className="h-[500px] col-span-3" />
      </div>
    </div>
  );

  if (error || !hunter) return <EmptyState icon={AlertTriangle} title="Hunter not found" message={error} />;

  const perf = hunter.performance || {};
  const workloadPct = hunter.capacity > 0 ? (hunter.current_lead_count / hunter.capacity) * 100 : 0;
  const workloadColor = workloadPct < 70 ? 'bg-success' : workloadPct <= 90 ? 'bg-warning' : 'bg-danger';

  const tabs = [
    { key: 'leads', label: 'Assigned Leads', icon: Users, count: hunter.assigned_leads?.length || 0 },
    { key: 'orders', label: 'Recent Orders', icon: ClipboardCheck, count: hunter.recent_orders?.length || 0 },
    { key: 'territories', label: 'Territories', icon: MapPin, count: hunter.assigned_territories?.length || 0 },
    { key: 'visits', label: 'Recent Visits', icon: Calendar, count: hunter.recent_visits?.length || 0 },
    { key: 'activity', label: 'Activity', icon: Activity },
    { key: 'notes', label: 'Notes', icon: MessageSquare, count: hunter.notes?.length || 0 },
  ];

  const leadCols = [
    { key: 'party_name', label: 'Store', render: (val, row) => (
      <Link to={`/leads/${row.party_id}`} className="font-medium text-stone-800 hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'city', label: 'City', render: (val) => val || '—' },
    { key: 'priority', label: 'Priority', render: (val) => <Badge type="priority" label={val} /> },
    { key: 'stage', label: 'Stage', render: (val) => <Badge type="stage" label={val} /> },
    { key: 'last_activity_at', label: 'Last Activity', render: (val) => (
      <span className={`text-xs font-sans ${val && (Date.now() - new Date(val).getTime()) > 7 * 86400000 ? 'text-danger' : 'text-stone-500'}`}>{timeAgo(val)}</span>
    )},
  ];

  const orderCols = [
    { key: 'so_id', label: 'Order ID', render: (val) => (
      <Link to={`/orders/${val}`} className="font-mono font-semibold hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'order_type', label: 'Type', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'total_amount', label: 'Value', render: (val) => <span className="font-mono font-semibold text-stone-800">{formatINR(val)}</span> },
    { key: 'status', label: 'Status', render: (val) => <Badge type="status" label={val} /> },
    { key: 'order_date', label: 'Date', render: (val) => <span className="text-xs text-stone-500">{formatDate(val)}</span> },
  ];

  const territoryCols = [
    { key: 'name', label: 'Territory', render: (val, row) => (
      <Link to={`/territories/${row.territory_id}`} className="font-medium text-stone-800 hover:text-gold transition-colors">{val}</Link>
    )},
    { key: 'city', label: 'City', render: (val) => val || '—' },
    { key: 'region', label: 'Region', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'role', label: 'Role', render: (val) => (
      <span className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${val === 'primary' ? 'bg-gold-subtle text-gold-text' : 'bg-stone-100 text-stone-500'}`}>
        {val === 'primary' ? 'Primary' : 'Secondary'}
      </span>
    )},
  ];

  const visitCols = [
    { key: 'visit_date', label: 'Date', render: (val) => <span className="text-sm text-stone-700">{formatDate(val)}</span> },
    { key: 'visit_type', label: 'Type', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-stone-100 text-stone-600">{val}</span> : '—' },
    { key: 'outcome', label: 'Outcome', render: (val) => val ? <span className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium bg-success-bg text-success">{val}</span> : '—' },
    { key: 'party_id', label: 'Party', render: (val) => val
      ? <Link to={`/leads/${val}`} className="font-mono text-xs text-stone-600 hover:text-gold">{val}</Link>
      : '—'
    },
    { key: 'remarks', label: 'Remarks', render: (val) => <span className="text-xs text-stone-500">{val || '—'}</span> },
  ];

  return (
    <div className="space-y-5 pb-12">
      
      <button onClick={() => navigate('/hunters')} className="flex items-center gap-1 text-sm font-sans text-stone-500 hover:text-stone-800 transition-colors">
        <ArrowLeft size={14} /> Back to Hunters
      </button>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatBox icon={Users} label="Total Leads" value={perf.total_leads ?? hunter.current_lead_count ?? '—'} />
        <StatBox icon={CheckCircle} label="Conversion Rate" value={`${perf.conversion_rate ?? 0}%`} />
        <StatBox icon={ClipboardCheck} label="Total Order Value" value={formatINR(perf.total_order_value)} mono />
        <StatBox icon={Activity} label="Total Visits" value={perf.total_visits ?? '—'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* Profile card */}
        <div className="col-span-1">
          <div className="bg-white rounded-lg shadow-card border border-default p-6 flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-16 bg-surface-muted" />
            <div className="w-20 h-20 rounded-full bg-gold-subtle border-4 border-white shadow-sm flex items-center justify-center text-2xl font-serif font-bold text-gold mb-3 relative z-10">
              {hunter.name?.charAt(0) || 'H'}
            </div>
            <h2 className="font-serif font-bold text-xl text-stone-800">{hunter.name}</h2>

            {/* Editable availability */}
            <div className="mt-2 relative">
              <select
                value={hunter.availability_status || ''}
                onChange={(e) => handleAvailabilityChange(e.target.value)}
                disabled={savingAvail}
                className="appearance-none bg-transparent font-sans text-xs font-medium cursor-pointer focus:outline-none pr-4 disabled:opacity-50"
                style={{ color: hunter.availability_status === 'AVAILABLE' ? '#166534' : hunter.availability_status === 'ON_FIELD' ? '#1E40AF' : hunter.availability_status === 'ON_LEAVE' ? '#92400E' : '#6B7280' }}
              >
                {AVAILABILITY_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
              </select>
              {savingAvail && <span className="ml-1 text-[10px] text-stone-400">saving…</span>}
            </div>

            <div className="w-full mt-5 space-y-3 text-left text-sm font-sans text-stone-600">
              {hunter.phone && <div className="flex items-center gap-3"><Phone size={14} className="text-stone-400 shrink-0" />{hunter.phone}</div>}
              {hunter.email && <div className="flex items-center gap-3 break-all"><Mail size={14} className="text-stone-400 shrink-0" />{hunter.email}</div>}
              {hunter.region && <div className="flex items-center gap-3"><MapPin size={14} className="text-stone-400 shrink-0" />{hunter.region}</div>}
              {hunter.specialization && <div className="flex items-center gap-3"><Award size={14} className="text-stone-400 shrink-0" />{hunter.specialization}</div>}
              {hunter.join_date && <div className="flex items-center gap-3"><Clock size={14} className="text-stone-400 shrink-0" />Joined {formatDate(hunter.join_date)}</div>}
            </div>

            <div className="w-full mt-5 pt-4 border-t border-default/50">
              <div className="flex justify-between text-[11px] font-sans font-medium uppercase tracking-widest text-stone-500 mb-1.5">
                <span>Workload</span>
                <span className="font-mono">{hunter.current_lead_count}/{hunter.capacity}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                <div className={`h-full rounded-full transition-all ${workloadColor}`} style={{ width: `${Math.min(workloadPct, 100)}%` }} />
              </div>
              <p className="text-[10px] text-stone-400 mt-1.5 text-right">{workloadPct.toFixed(0)}% capacity used</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="col-span-3">
          <TabGroup tabs={tabs}>
            {(active) => (
              <div className="bg-white rounded-b-lg shadow-card border border-t-0 border-default p-6 min-h-[500px]">
                {active === 'leads' && (
                  hunter.assigned_leads?.length > 0
                    ? <DataTable columns={leadCols} data={hunter.assigned_leads} rowKey="party_id" />
                    : <EmptyState icon={Users} title="No assigned leads" message="This hunter currently has no active leads." />
                )}
                {active === 'orders' && (
                  hunter.recent_orders?.length > 0
                    ? <DataTable columns={orderCols} data={hunter.recent_orders} rowKey="so_id" />
                    : <EmptyState icon={ClipboardCheck} title="No recent orders" message="No orders submitted yet." />
                )}
                {active === 'territories' && (
                  hunter.assigned_territories?.length > 0
                    ? <DataTable columns={territoryCols} data={hunter.assigned_territories} rowKey="territory_id" />
                    : <EmptyState icon={MapPin} title="No territories assigned" />
                )}
                {active === 'visits' && (
                  hunter.recent_visits?.length > 0
                    ? <DataTable columns={visitCols} data={hunter.recent_visits} rowKey="visit_id" />
                    : <EmptyState icon={Calendar} title="No visits recorded" />
                )}
                {active === 'activity' && (
                  <Timeline items={hunter.activity_log || []} emptyMessage="No activity tracked yet." />
                )}
                {active === 'notes' && (
                  hunter.notes?.length > 0 ? (
                    <div className="space-y-4">
                      {hunter.notes.map((note) => (
                        <div key={note.note_id} className="border border-default rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${note.note_type === 'COACHING' ? 'bg-info-bg text-info' : note.note_type === 'ESCALATION' ? 'bg-danger-bg text-danger' : 'bg-stone-100 text-stone-600'}`}>
                              {note.note_type || 'GENERAL'}
                            </span>
                            <span className="text-xs text-stone-400">{note.created_by_name} · {formatDate(note.created_at)}</span>
                          </div>
                          <p className="text-sm font-sans text-stone-700">{note.note_text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={MessageSquare} title="No notes yet" message="Manager notes will appear here." />
                  )
                )}
              </div>
            )}
          </TabGroup>
        </div>

      </div>
    </div>
  );
}

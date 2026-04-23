import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, CartesianGrid, PieChart, Pie, Legend,
} from 'recharts';
import { useApi } from '../../hooks/useApi';
import { formatINR } from '../../utils/formatINR';
import { SkeletonBlock } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import TabGroup from '../../components/common/TabGroup';
import { AlertTriangle, TrendingUp, Target, ClipboardCheck, Gem, MapPin, Users } from 'lucide-react';

const GOLD = '#B8860B';
const COLORS = ['#D4AF37', '#B8860B', '#92710C', '#475569', '#94A3B8', '#166534', '#991B1B', '#1E40AF'];
const PERIOD_OPTIONS = [
  { label: 'This Month', value: 1 },
  { label: '3 Months',   value: 3 },
  { label: '6 Months',   value: 6 },
  { label: 'Year',       value: 12 },
];

const ChartTip = ({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-default p-3 shadow-card rounded text-sm font-sans">
      <p className="font-semibold text-stone-800 mb-1">{label}</p>
      {payload.map((e, i) => <p key={i} style={{ color: e.color || e.fill }}>{e.name}: {fmt ? fmt(e.value) : e.value}</p>)}
    </div>
  );
};

const KpiCard = ({ icon: Icon, label, value, sub }) => (
  <div className="bg-white rounded-lg shadow-card border border-default p-5">
    <div className="flex items-center gap-3 mb-3">
      <div className="w-10 h-10 rounded-full bg-gold-subtle flex items-center justify-center text-gold"><Icon size={18} /></div>
      <p className="text-[11px] uppercase tracking-widest text-stone-400 font-sans">{label}</p>
    </div>
    <p className="font-serif font-bold text-2xl text-stone-800">{value}</p>
    {sub && <p className="text-xs text-stone-400 mt-1">{sub}</p>}
  </div>
);

const ChartCard = ({ title, icon: Icon, children }) => (
  <div className="bg-white rounded-lg shadow-card border border-default p-6">
    <h3 className="font-serif font-bold text-lg text-stone-800 mb-5 flex items-center gap-2">
      {Icon && <Icon size={18} className="text-gold" />} {title}
    </h3>
    {children}
  </div>
);

const Th = ({ children }) => <th className="pb-2 px-3 text-left font-sans font-semibold text-[10px] uppercase tracking-widest text-stone-400 whitespace-nowrap">{children}</th>;
const Td = ({ children, mono, right }) => <td className={`px-3 py-2.5 text-sm border-b border-subtle ${mono ? 'font-mono' : 'font-sans'} ${right ? 'text-right' : ''}`}>{children}</td>;

// ─── Tab 1: Hunter Performance ─────────────────────────────────────────
function HunterPerfTab({ data, loading }) {
  if (loading && !data) return <div className="space-y-4"><SkeletonBlock className="h-64" /><SkeletonBlock className="h-56" /></div>;
  const rows = Array.isArray(data) ? data : [];
  if (!rows.length) return <EmptyState icon={AlertTriangle} title="No hunter data" message="No performance data available." />;
  const chartData = rows.slice(0, 8).map(r => ({ name: (r.hunter_name || '').split(' ')[0], value: r.conversion_rate || 0 }));
  return (
    <div className="space-y-6">
      <ChartCard title="Conversion Rate by Hunter" icon={TrendingUp}>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ left: -15, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0EB" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
            <YAxis unit="%" tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTip fmt={v => `${v}%`} />} />
            <Bar dataKey="value" name="Conversion %" radius={[4,4,0,0]} fill={GOLD} />
          </BarChart>
        </ResponsiveContainer></div>
      </ChartCard>
      <div className="bg-white rounded-lg shadow-card border border-default overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-default bg-stone-50"><tr>
              <Th>Hunter</Th><Th>Region</Th><Th>Leads</Th><Th>Converted</Th>
              <Th>Conv %</Th><Th>Stale</Th><Th>Orders Approved</Th><Th>Approved Value</Th><Th>Visits</Th>
            </tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.hunter_id} className={`hover:bg-surface-muted ${i === 0 ? 'bg-success-bg/20' : rows.length > 2 && i === rows.length - 1 ? 'bg-danger-bg/10' : ''}`}>
                  <td className="px-3 py-2.5 border-b border-subtle">
                    <Link to={`/hunters/${r.hunter_id}`} className="font-sans font-semibold text-sm text-stone-800 hover:text-gold">{r.hunter_name}</Link>
                  </td>
                  <Td>{r.region || '—'}</Td><Td>{r.total_leads}</Td><Td>{r.converted}</Td>
                  <Td><span className={`font-mono text-xs px-1.5 py-0.5 rounded ${r.conversion_rate >= 30 ? 'bg-success-bg text-success' : r.conversion_rate >= 15 ? 'bg-warning-bg text-warning' : 'bg-danger-bg text-danger'}`}>{r.conversion_rate}%</span></Td>
                  <Td><span className={r.stale_lead_count > 0 ? 'text-danger font-mono' : 'font-mono'}>{r.stale_lead_count}</span></Td>
                  <Td>{r.total_orders_approved}</Td>
                  <Td mono right>{formatINR(r.total_approved_value)}</Td>
                  <Td>{r.total_visits}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Tab 2: Territory Performance ─────────────────────────────────────
function TerritoryPerfTab({ data, loading }) {
  if (loading && !data) return <div className="space-y-4"><SkeletonBlock className="h-64" /><SkeletonBlock className="h-56" /></div>;
  const rows = Array.isArray(data) ? data : [];
  if (!rows.length) return <EmptyState icon={MapPin} title="No territory data" message="" />;
  const chartData = rows.slice(0, 8).map(r => ({ name: (r.territory_name || '').slice(0, 14), value: r.total_approved_value || 0 }));
  return (
    <div className="space-y-6">
      <ChartCard title="Approved Value by Territory" icon={MapPin}>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ left: 15, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0EB" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => `₹${Math.round(v/1000)}k`} tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTip fmt={formatINR} />} />
            <Bar dataKey="value" name="Approved Value" radius={[4,4,0,0]} fill="#475569" />
          </BarChart>
        </ResponsiveContainer></div>
      </ChartCard>
      <div className="bg-white rounded-lg shadow-card border border-default overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px]">
            <thead className="border-b border-default bg-stone-50"><tr>
              <Th>Territory</Th><Th>City</Th><Th>Region</Th>
              <Th>Leads</Th><Th>Converted</Th><Th>Conv %</Th>
              <Th>Customers</Th><Th>Orders</Th><Th>Approved Value</Th>
            </tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.territory_id} className="hover:bg-surface-muted">
                  <td className="px-3 py-2.5 border-b border-subtle">
                    <Link to={`/territories/${r.territory_id}`} className="font-sans font-semibold text-sm text-stone-800 hover:text-gold">{r.territory_name}</Link>
                  </td>
                  <Td>{r.city || '—'}</Td><Td>{r.region || '—'}</Td>
                  <Td>{r.total_leads}</Td><Td>{r.converted}</Td>
                  <Td><span className="font-mono text-xs">{r.conversion_rate}%</span></Td>
                  <Td>{r.total_customers}</Td><Td>{r.total_orders}</Td>
                  <Td mono right>{formatINR(r.total_approved_value)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Tab 3: Order Analytics ────────────────────────────────────────────
function OrderAnalyticsTab({ summary, loading }) {
  if (loading && !summary) return <div className="space-y-4"><div className="grid grid-cols-5 gap-4">{[...Array(5)].map((_,i)=><SkeletonBlock key={i} className="h-24"/>)}</div><SkeletonBlock className="h-72" /></div>;
  if (!summary) return <EmptyState icon={AlertTriangle} title="No order data" message="" />;
  const statusData = [
    { name: 'Approved', value: summary.total_approved || 0, fill: '#166534' },
    { name: 'Pending',  value: summary.total_pending  || 0, fill: '#92400E' },
    { name: 'Rejected', value: summary.total_rejected || 0, fill: '#991B1B' },
    { name: 'Rework',   value: summary.total_rework   || 0, fill: '#7C2D12' },
  ].filter(d => d.value > 0);
  const trend = Array.isArray(summary.monthly_trend) ? summary.monthly_trend : [];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard icon={ClipboardCheck} label="Submitted"     value={summary.total_submitted || 0} />
        <KpiCard icon={TrendingUp}    label="Approved"       value={summary.total_approved  || 0} />
        <KpiCard icon={AlertTriangle} label="Rejected"       value={summary.total_rejected  || 0} />
        <KpiCard icon={Target}        label="Rework"         value={summary.total_rework    || 0} />
        <KpiCard icon={ClipboardCheck} label="Avg Approval"  value={`${summary.avg_approval_time_hours || 0}h`} sub="to approve" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Orders by Status">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius="50%" outerRadius="80%" dataKey="value" nameKey="name" paddingAngle={2}>
                {statusData.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'DM Sans' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Monthly Trend" icon={TrendingUp}>
          <div className="h-52"><ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ left: -15, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0EB" />
              <XAxis dataKey="period" tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTip />} />
              <Line type="monotone" dataKey="orders_submitted" name="Submitted" stroke={GOLD}      strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="orders_approved"  name="Approved"  stroke="#166534"   strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="orders_rejected"  name="Rejected"  stroke="#991B1B"   strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer></div>
        </ChartCard>
      </div>
    </div>
  );
}

// ─── Tab 4: Product Performance ─────────────────────────────────────────
function ProductPerfTab({ data, loading }) {
  if (loading && !data) return <div className="space-y-4"><SkeletonBlock className="h-64" /><SkeletonBlock className="h-64" /></div>;
  const cats = Array.isArray(data?.by_category) ? data.by_category : [];
  const top  = Array.isArray(data?.top_10_by_quantity) ? data.top_10_by_quantity : [];
  if (!cats.length) return <EmptyState icon={Gem} title="No product data" message="" />;
  const chartData = cats.slice(0, 8).map(r => ({ name: (r.category || '').slice(0, 14), value: r.total_revenue || 0 }));
  return (
    <div className="space-y-6">
      <ChartCard title="Revenue by Category" icon={Gem}>
        <div className="h-56"><ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ left: 15, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0EB" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v => `₹${Math.round(v/1000)}k`} tick={{ fontSize: 11, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTip fmt={formatINR} />} />
            <Bar dataKey="value" name="Revenue" radius={[4,4,0,0]}>
              {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer></div>
      </ChartCard>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-card border border-default overflow-hidden">
          <div className="px-5 py-3 border-b border-default"><h4 className="font-serif font-semibold text-stone-700">By Category</h4></div>
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-stone-50 border-b border-default"><tr><Th>Category</Th><Th>Orders</Th><Th>Qty</Th><Th>Revenue</Th><Th>Avg Margin</Th></tr></thead>
            <tbody>{cats.map(r => (
              <tr key={r.category} className="hover:bg-surface-muted">
                <Td>{r.category}</Td><Td>{r.order_count}</Td><Td>{r.total_quantity}</Td>
                <Td mono>{formatINR(r.total_revenue)}</Td>
                <Td><span className="font-mono text-xs">{r.avg_margin_pct}%</span></Td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
        <div className="bg-white rounded-lg shadow-card border border-default overflow-hidden">
          <div className="px-5 py-3 border-b border-default"><h4 className="font-serif font-semibold text-stone-700">Top Products by Volume</h4></div>
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-stone-50 border-b border-default"><tr><Th>Product</Th><Th>Category</Th><Th>Qty</Th><Th>Revenue</Th></tr></thead>
            <tbody>{top.map((r, i) => (
              <tr key={r.product_id || i} className="hover:bg-surface-muted">
                <td className="px-3 py-2.5 border-b border-subtle">
                  <Link to={`/products/${r.product_id}`} className="font-sans text-sm text-stone-800 hover:text-gold">{r.product_name || '—'}</Link>
                </td>
                <Td>{r.category}</Td><Td>{r.qty_ordered}</Td>
                <Td mono>{formatINR(r.total_revenue)}</Td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </div>
    </div>
  );
}

// ─── Tab 5: Visit Analytics ────────────────────────────────────────────
function VisitAnalyticsTab({ data, loading }) {
  if (loading && !data) return <div className="space-y-4"><div className="grid grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><SkeletonBlock key={i} className="h-24"/>)}</div><SkeletonBlock className="h-72" /></div>;
  if (!data) return <EmptyState icon={MapPin} title="No visit data" message="" />;
  const byHunter    = (data.visits_by_hunter    || []).slice(0, 8);
  const byOutcome   =  data.visits_by_outcome   || [];
  const byTerritory = (data.visits_by_territory || []).slice(0, 8);
  const outcomeColors = { POSITIVE: '#166534', NEUTRAL: '#475569', NEGATIVE: '#991B1B', FOLLOW_UP_REQUIRED: '#92400E' };
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <KpiCard icon={MapPin}     label="Total Visits"   value={data.total_visits || 0} />
        <KpiCard icon={TrendingUp} label="Visits / Day"   value={(data.avg_visits_per_day || 0).toFixed(1)} />
        <KpiCard icon={Users}      label="Outcome Types"  value={byOutcome.length} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Visits by Hunter" icon={Users}>
          <div className="h-56"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={byHunter} margin={{ left: -15, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0EB" />
              <XAxis dataKey="dimension" tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTip />} />
              <Bar dataKey="count" name="Visits" radius={[4,4,0,0]} fill={GOLD} />
            </BarChart>
          </ResponsiveContainer></div>
        </ChartCard>
        <ChartCard title="Visits by Outcome">
          <ResponsiveContainer width="100%" height={224}>
            <PieChart>
              <Pie data={byOutcome} cx="50%" cy="50%" innerRadius="40%" outerRadius="75%" dataKey="count" nameKey="dimension" paddingAngle={2}>
                {byOutcome.map((e, i) => <Cell key={i} fill={outcomeColors[e.dimension] || COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip content={<ChartTip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, fontFamily: 'DM Sans' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      {byTerritory.length > 0 && (
        <ChartCard title="Visits by Territory" icon={MapPin}>
          <div className="h-52"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={byTerritory} margin={{ left: -15, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0EB" />
              <XAxis dataKey="dimension" tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fontFamily: 'DM Sans', fill: '#78716C' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTip />} />
              <Bar dataKey="count" name="Visits" radius={[4,4,0,0]} fill="#475569" />
            </BarChart>
          </ResponsiveContainer></div>
        </ChartCard>
      )}
    </div>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────
export default function Analytics() {
  const [months, setMonths] = useState(6);

  const { data: hunterPerf,    loading: hunterLoading    } = useApi('/analytics/hunter-performance');
  const { data: territoryPerf, loading: territoryLoading } = useApi('/analytics/territory-performance');
  const { data: orderSummary,  loading: orderLoading     } = useApi('/analytics/order-summary',        { months });
  const { data: productPerf,   loading: productLoading   } = useApi('/analytics/product-performance',  { months });
  const { data: visitSummary,  loading: visitLoading     } = useApi('/analytics/visit-summary',        { months });

  useEffect(() => { document.title = 'Analytics — StackLogix Sales Manager'; }, []);

  const tabs = [
    { key: 'hunters',     label: 'Hunter Performance'    },
    { key: 'territories', label: 'Territory Performance' },
    { key: 'orders',      label: 'Order Analytics'       },
    { key: 'products',    label: 'Product Performance'   },
    { key: 'visits',      label: 'Visit Analytics'       },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Analytics & Insights</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-500 font-sans">Period:</span>
          <div className="flex gap-1 bg-stone-100 rounded-lg p-1">
            {PERIOD_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setMonths(opt.value)}
                className={`px-3 py-1 rounded text-xs font-sans font-medium transition-all ${months === opt.value ? 'bg-white shadow-sm text-gold font-semibold' : 'text-stone-500 hover:text-stone-700'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <TabGroup tabs={tabs} defaultTab="hunters">
        {(active) => (
          <div className="pt-2">
            {active === 'hunters'     && <HunterPerfTab     data={hunterPerf}    loading={hunterLoading}    />}
            {active === 'territories' && <TerritoryPerfTab  data={territoryPerf} loading={territoryLoading} />}
            {active === 'orders'      && <OrderAnalyticsTab summary={orderSummary} loading={orderLoading}   />}
            {active === 'products'    && <ProductPerfTab    data={productPerf}   loading={productLoading}   />}
            {active === 'visits'      && <VisitAnalyticsTab data={visitSummary}  loading={visitLoading}     />}
          </div>
        )}
      </TabGroup>
    </div>
  );
}

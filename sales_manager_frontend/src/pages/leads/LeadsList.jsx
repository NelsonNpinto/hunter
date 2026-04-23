import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, LayoutList, Kanban, Users, UserPlus, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApi } from '../../hooks/useApi';
import client from '../../api/client';
import { formatINR } from '../../utils/formatINR';
import { timeAgo } from '../../utils/formatDate';
import { LEAD_STAGES, STAGE_LABELS, PRIORITY_COLORS } from '../../utils/constants';

import DataTable from '../../components/common/DataTable';
import FilterBar from '../../components/common/FilterBar';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';

// ─── Sub-components ────────────────────────────────────────────

function AssignModal({ isOpen, onClose, lead, hunters = [], onSuccess }) {
  const [hunterId, setHunterId] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const handleAssign = async () => {
    if (!hunterId) return;
    setLoading(true);
    try {
      await client.put(`/leads/${lead.party_id}/assign`, { hunter_id: hunterId, priority, notes });
      toast(`Assigned manually to selected hunter`);
      onSuccess();
      onClose();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to assign lead', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Assign Lead" maxWidth="max-w-md">
      {lead && (
        <div className="space-y-5">
          <div className="bg-stone-50 p-4 rounded-lg border border-stone-100">
            <h3 className="font-serif font-bold text-lg text-stone-800">{lead.party_name}</h3>
            <p className="text-sm font-sans text-stone-500 mt-1">{lead.city} • {lead.interest_category}</p>
          </div>

          <div>
            <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Select Hunter</label>
            <select
              value={hunterId}
              onChange={(e) => setHunterId(e.target.value)}
              className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm font-sans text-stone-700 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold/40 transition-all"
            >
              <option value="">-- Choose Hunter --</option>
              {hunters.filter((h) => h.status && h.availability_status !== 'INACTIVE').map((h) => {
                const atCapacity = h.current_lead_count >= h.capacity;
                return (
                  <option key={h.hunter_id} value={h.hunter_id} disabled={atCapacity}>
                    {h.name} — {h.region} (Load: {h.current_lead_count}/{h.capacity})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Priority</label>
            <div className="flex gap-2">
              {['HIGH', 'MEDIUM', 'LOW'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className={`flex-1 py-2 rounded-lg text-xs font-sans font-medium transition-all border ${
                    priority === p ? `${PRIORITY_COLORS[p].bg} ${PRIORITY_COLORS[p].text} border-transparent shadow-sm` : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Initial instructions..."
              className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm font-sans text-stone-700 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold/40 transition-all"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
            <button
              onClick={handleAssign}
              disabled={loading || !hunterId}
              className="px-4 py-2 bg-gold-gradient text-white text-sm font-medium rounded shadow-sm hover:brightness-110 transition-all disabled:opacity-50"
            >
              {loading ? 'Assigning...' : 'Assign Lead'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── Main Page ──────────────────────────────────────────────────
export default function LeadsList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewMode = searchParams.get('mode') || 'table';
  
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  
  const [assignModal, setAssignModal] = useState({ open: false, lead: null });
  const [reassignModal, setReassignModal] = useState({ open: false, lead: null });
  const [sortKey, setSortKey] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');

  const handleSort = (key, dir) => { setSortKey(key); setSortDir(dir); setPage(1); };

  useEffect(() => { document.title = 'Leads — StackLogix Sales Manager'; }, []);

  // Sync basic filters from URL (e.g. from dashboard ?stage=UNASSIGNED)
  useEffect(() => {
    const stage = searchParams.get('stage');
    if (stage) setFilters((f) => ({ ...f, stage }));
  }, [searchParams]);

  // Fetch Data
  const { data: leadsData, loading, refetch } = useApi('/leads', {
    skip: (page - 1) * 20,
    limit: viewMode === 'table' ? 20 : 100,
    ...filters,
    search: searchQuery || undefined,
    sort_by: sortKey,
    sort_dir: sortDir,
  }, [page, filters, searchQuery, viewMode, sortKey, sortDir]);

  const { data: huntersData } = useApi('/hunters');
  const { data: territoriesData } = useApi('/territories');

  // Handle stage change drop (Kanban)
  const handleDrop = async (e, targetStage) => {
    e.preventDefault();
    const partyId = e.dataTransfer.getData('partyId');
    if (!partyId) return;
    try {
      await client.put(`/leads/${partyId}/stage`, { new_stage: targetStage });
      refetch();
    } catch (err) {
      console.error(err);
    }
  };

  const leads = Array.isArray(leadsData?.items) ? leadsData.items : [];
  const totalLeads = leadsData?.total || 0;
  const hunters = Array.isArray(huntersData?.items) ? huntersData.items : [];
  const territories = Array.isArray(territoriesData?.items) ? territoriesData.items : [];

  // Filter dropdown configuration
  const filterConfig = [
    { key: 'stage', label: 'Stage', options: LEAD_STAGES.map(s => ({ value: s, label: STAGE_LABELS[s] })) },
    { key: 'priority', label: 'Priority', options: ['HIGH', 'MEDIUM', 'LOW'].map(p => ({ value: p, label: p })) },
    { key: 'hunter_id', label: 'Hunter', options: hunters.map(h => ({ value: h.hunter_id, label: h.name })) },
    { key: 'territory_id', label: 'Territory', options: territories.map(t => ({ value: t.territory_id, label: t.name })) },
  ];

  const columns = [
    { key: 'party_name', label: 'Store Name', sortable: true, render: (val, row) => (
      <span className="font-medium text-stone-800 hover:text-gold cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate(`/leads/${row.party_id}`); }}>{val}</span>
    )},
    { key: 'party_type', label: 'Type', render: (val) => val ? <span className="text-xs text-stone-500">{val}</span> : '—' },
    { key: 'city', label: 'City / Area', render: (val, row) => `${val || ''} ${row.area ? `/ ${row.area}` : ''}`.trim() || '—' },
    { key: 'priority', label: 'Priority', sortable: true, render: (val) => <Badge type="priority" label={val} /> },
    { key: 'stage', label: 'Stage', sortable: true, render: (val) => <Badge type="stage" label={val} /> },
    { key: 'hunter_name', label: 'Assigned To', render: (val) => val ? val : <span className="text-danger text-xs">Unassigned</span> },
    { key: 'source', label: 'Source', render: (val) => val ? <span className="text-xs text-stone-500">{val}</span> : '—' },
    { key: 'last_activity_at', label: 'Last Activity', sortable: true, render: (val) => <span className="text-stone-500">{timeAgo(val)}</span> },
    { key: 'estimated_order_value', label: 'Est. Value', sortable: true, render: (val) => <span className="font-mono text-stone-700">{formatINR(val)}</span> },
    { key: 'actions', label: '', render: (_, row) => (
      row.stage === 'UNASSIGNED' ? (
        <button onClick={(e) => { e.stopPropagation(); setAssignModal({ open: true, lead: row }); }} className="text-xs bg-gold-subtle text-gold-text px-2 py-1 rounded hover:bg-gold hover:text-white transition-colors">Assign</button>
      ) : !['CONVERTED', 'LOST'].includes(row.stage) ? (
        <button onClick={(e) => { e.stopPropagation(); setReassignModal({ open: true, lead: row }); }} className="flex items-center gap-1 text-xs text-stone-500 border border-stone-300 px-2 py-1 rounded hover:bg-stone-100 transition-colors"><RefreshCw size={11} /> Reassign</button>
      ) : null
    )}
  ];

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif font-bold text-3xl text-stone-900">Leads</h1>
        
        <div className="flex items-center gap-4">
          <div className="bg-white border border-stone-200 p-1 rounded-xl flex shadow-sm">
            <button
              onClick={() => setSearchParams({ mode: 'table' })}
              className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-sans font-medium transition-colors ${viewMode === 'table' ? 'bg-gold-subtle text-gold-text' : 'text-stone-500 hover:text-stone-800'}`}
            >
              <LayoutList size={16} /> Table
            </button>
            <button
              onClick={() => setSearchParams({ mode: 'pipeline' })}
              className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-sans font-medium transition-colors ${viewMode === 'pipeline' ? 'bg-gold-subtle text-gold-text' : 'text-stone-500 hover:text-stone-800'}`}
            >
              <Kanban size={16} /> Pipeline
            </button>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-stone-200 rounded-lg bg-white text-sm font-sans font-medium text-stone-600 hover:bg-stone-50 transition-colors shadow-sm">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      <FilterBar
        filters={filterConfig}
        values={filters}
        onChange={(f) => { setFilters(f); setPage(1); }}
        onSearch={(s) => { setSearchQuery(s); setPage(1); }}
        placeholder="Search store name or city..."
      />

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="flex-1 min-h-0">
        {viewMode === 'table' ? (
          <DataTable
            columns={columns}
            data={leads}
            loading={loading}
            total={totalLeads}
            page={page}
            onPageChange={setPage}
            rowKey="party_id"
            onRowClick={(row) => navigate(`/leads/${row.party_id}`)}
            onSort={handleSort}
            sortKey={sortKey}
            sortDir={sortDir}
          />
        ) : (
          /* Kanban View */
          <div className="flex gap-4 h-full overflow-x-auto pb-4 snap-x relative">
            {loading && <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center"><span className="font-serif text-lg text-gold">Loading Pipeline...</span></div>}
            {LEAD_STAGES.map((stage) => {
              const columnLeads = leads.filter((l) => l.stage === stage);
              const columnValue = columnLeads.reduce((acc, l) => acc + (l.estimated_order_value || 0), 0);
              
              return (
                <div
                  key={stage}
                  className="flex-shrink-0 w-[280px] flex flex-col bg-stone-50/50 rounded-xl border border-stone-200 snap-start"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, stage)}
                >
                  <div className="p-3 border-b border-stone-200 bg-white/70 backdrop-blur rounded-t-xl">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-sans font-semibold text-[13px] text-stone-700 uppercase tracking-wide">{STAGE_LABELS[stage]}</h3>
                      <span className="font-mono text-[11px] text-stone-500 bg-stone-200/50 px-1.5 py-0.5 rounded">{columnLeads.length}</span>
                    </div>
                    {columnValue > 0 && <p className="font-mono text-xs text-stone-500">{formatINR(columnValue)}</p>}
                  </div>
                  
                  <div className="p-3 flex-1 overflow-y-auto space-y-3">
                    {columnLeads.map((lead) => (
                      <motion.div
                        layoutId={lead.party_id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('partyId', lead.party_id)}
                        key={lead.party_id}
                        className="kanban-card group relative"
                        onClick={() => navigate(`/leads/${lead.party_id}`)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <Badge type="priority" label={lead.priority} className="mb-2 inline-block scale-90 origin-top-left" />
                          {lead.stage === 'UNASSIGNED' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setAssignModal({ open: true, lead }); }}
                              className="opacity-0 group-hover:opacity-100 p-1 text-gold hover:bg-gold-subtle rounded transition-all"
                            >
                              <UserPlus size={14} />
                            </button>
                          )}
                        </div>
                        <h4 className="font-sans font-medium text-sm text-stone-800 leading-tight mb-1 group-hover:text-gold transition-colors">{lead.party_name}</h4>
                        <p className="font-sans text-[11px] text-stone-500 truncate mb-3">{lead.city}</p>
                        
                        <div className="flex items-center justify-between border-t border-stone-100 pt-2 mt-auto">
                          <span className={`text-[10px] font-medium ${lead.hunter_name ? 'text-stone-500' : 'text-danger'}`}>
                            {lead.hunter_name || 'Unassigned'}
                          </span>
                          <span className="font-mono text-[11px] text-stone-400">{timeAgo(lead.last_activity_at)}</span>
                        </div>
                      </motion.div>
                    ))}
                    {columnLeads.length === 0 && (
                      <div className="h-24 border-2 border-dashed border-stone-200 rounded-lg flex items-center justify-center text-[11px] text-stone-400 font-sans">
                        Drop here
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AssignModal
        isOpen={assignModal.open}
        onClose={() => setAssignModal({ open: false, lead: null })}
        lead={assignModal.lead}
        hunters={hunters}
        onSuccess={refetch}
      />
      <ReassignModal
        isOpen={reassignModal.open}
        onClose={() => setReassignModal({ open: false, lead: null })}
        lead={reassignModal.lead}
        hunters={hunters}
        onSuccess={refetch}
      />
    </div>
  );
}

function ReassignModal({ isOpen, onClose, lead, hunters = [], onSuccess }) {
  const [newHunterId, setNewHunterId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!isOpen) { setNewHunterId(''); setReason(''); }
  }, [isOpen]);

  const handleReassign = async () => {
    if (!newHunterId || !reason.trim()) return;
    setLoading(true);
    try {
      await client.put(`/leads/${lead.party_id}/reassign`, { new_hunter_id: newHunterId, reason });
      toast('Lead reassigned successfully');
      onSuccess();
      onClose();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to reassign', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Reassign Lead" maxWidth="max-w-md">
      {lead && (
        <div className="space-y-5">
          <div className="bg-stone-50 p-4 rounded-lg border border-stone-100">
            <p className="text-[11px] font-sans uppercase tracking-widest text-stone-400 mb-1">Lead</p>
            <p className="font-medium text-stone-800">{lead.party_name}</p>
            <p className="text-xs text-stone-500 mt-0.5">Currently: <span className="font-medium text-stone-700">{lead.hunter_name || 'Unassigned'}</span></p>
          </div>

          <div>
            <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">New Hunter</label>
            <select
              value={newHunterId}
              onChange={(e) => setNewHunterId(e.target.value)}
              className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm font-sans text-stone-700 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold/40 transition-all"
            >
              <option value="">-- Select Hunter --</option>
              {hunters
                .filter((h) => h.status && h.hunter_id !== lead.assigned_hunter_id)
                .map((h) => (
                  <option key={h.hunter_id} value={h.hunter_id} disabled={h.current_lead_count >= h.capacity}>
                    {h.name} — {h.region} ({h.current_lead_count}/{h.capacity})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Reason <span className="text-danger">*</span></label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Why is this lead being reassigned?"
              className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm font-sans text-stone-700 focus:outline-none focus:ring-2 focus:ring-gold/20 focus:border-gold/40 transition-all resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
            <button
              onClick={handleReassign}
              disabled={loading || !newHunterId || !reason.trim()}
              className="px-4 py-2 bg-gold-gradient text-white text-sm font-medium rounded shadow-sm hover:brightness-110 transition-all disabled:opacity-50"
            >
              {loading ? 'Reassigning...' : 'Reassign Lead'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

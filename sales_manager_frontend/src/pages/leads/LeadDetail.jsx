import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  FileText, MapPin, Activity, History, Link2, Clock, CheckCircle,
  Building2, Phone, Mail, AlertTriangle, ArrowLeft, ArrowRight,
  UserPlus, RefreshCw, ChevronDown, XCircle, Calendar, Users,
} from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import client from '../../api/client';
import { formatINR } from '../../utils/formatINR';
import { timeAgo, formatDate, formatDateTime, daysSince } from '../../utils/formatDate';
import { STAGE_LABELS, LEAD_STAGES } from '../../utils/constants';

import Badge from '../../components/common/Badge';
import TabGroup from '../../components/common/TabGroup';
import Timeline from '../../components/common/Timeline';
import Modal from '../../components/common/Modal';
import { SkeletonBlock } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { useToast } from '../../components/common/Toast';

const NOTE_TYPES = ['GENERAL', 'CALL', 'VISIT', 'OBSERVATION', 'INSTRUCTION'];
const ACTIVE_STAGES = ['ASSIGNED', 'CONTACTED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION'];

// ─── SLA mini-card ──────────────────────────────────────────────
function SlaCard({ label, value, status = 'ok', subtext }) {
  const colors = {
    ok:   'border-success/30 bg-success-bg text-success',
    warn: 'border-warning/30 bg-warning-bg text-warning',
    bad:  'border-danger/30  bg-danger-bg  text-danger',
    none: 'border-default    bg-surface-muted text-stone-500',
  };
  return (
    <div className={`rounded-lg border p-4 ${colors[status]}`}>
      <p className="text-[10px] font-sans uppercase tracking-widest opacity-70 mb-1">{label}</p>
      <p className="font-mono font-semibold text-lg leading-tight">{value}</p>
      {subtext && <p className="text-[11px] font-sans opacity-70 mt-0.5">{subtext}</p>}
    </div>
  );
}

// ─── Assign modal ───────────────────────────────────────────────
function AssignModal({ isOpen, onClose, partyId, hunters, onSuccess }) {
  const [hunterId, setHunterId] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => { if (!isOpen) { setHunterId(''); setNotes(''); setPriority('MEDIUM'); } }, [isOpen]);

  const handleAssign = async () => {
    if (!hunterId) return;
    setLoading(true);
    try {
      await client.put(`/leads/${partyId}/assign`, { hunter_id: hunterId, priority, notes });
      toast('Lead assigned successfully');
      onSuccess();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to assign', 'error');
    } finally { setLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Assign Hunter" maxWidth="max-w-md">
      <div className="space-y-4">
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Select Hunter</label>
          <select value={hunterId} onChange={(e) => setHunterId(e.target.value)}
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold">
            <option value="">-- Choose Hunter --</option>
            {hunters.filter((h) => h.status && h.availability_status !== 'INACTIVE').map((h) => (
              <option key={h.hunter_id} value={h.hunter_id} disabled={h.current_lead_count >= h.capacity}>
                {h.name} — {h.region} ({h.current_lead_count}/{h.capacity})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Priority</label>
          <div className="flex gap-2">
            {['HIGH', 'MEDIUM', 'LOW'].map((p) => (
              <button key={p} onClick={() => setPriority(p)}
                className={`flex-1 py-1.5 rounded-pill text-xs font-sans font-medium border transition-all ${priority === p ? 'bg-gold text-white border-transparent' : 'border-default text-stone-500 hover:bg-stone-50'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Notes (optional)</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Initial instructions..."
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold resize-none" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
          <button onClick={handleAssign} disabled={loading || !hunterId}
            className="px-4 py-2 bg-gold-gradient text-white text-sm font-medium rounded shadow-sm hover:brightness-110 transition-all disabled:opacity-50">
            {loading ? 'Assigning...' : 'Assign Lead'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Reassign modal ─────────────────────────────────────────────
function ReassignModal({ isOpen, onClose, lead, hunters, onSuccess }) {
  const [newHunterId, setNewHunterId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => { if (!isOpen) { setNewHunterId(''); setReason(''); } }, [isOpen]);

  const handleReassign = async () => {
    if (!newHunterId || !reason.trim()) return;
    setLoading(true);
    try {
      await client.put(`/leads/${lead.party_id}/reassign`, { new_hunter_id: newHunterId, reason });
      toast('Lead reassigned successfully');
      onSuccess();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to reassign', 'error');
    } finally { setLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Reassign Lead" maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="bg-surface-muted p-3 rounded border border-default text-sm font-sans">
          <p className="text-[11px] text-stone-400 uppercase tracking-wide mb-0.5">Current Hunter</p>
          <p className="font-medium text-stone-800">{lead?.hunter_name || 'Unassigned'}</p>
        </div>
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">New Hunter</label>
          <select value={newHunterId} onChange={(e) => setNewHunterId(e.target.value)}
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold">
            <option value="">-- Select New Hunter --</option>
            {hunters.filter((h) => h.status && h.hunter_id !== lead?.assigned_hunter_id).map((h) => (
              <option key={h.hunter_id} value={h.hunter_id} disabled={h.current_lead_count >= h.capacity}>
                {h.name} — {h.region} ({h.current_lead_count}/{h.capacity})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Reason <span className="text-danger">*</span></label>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Why is this lead being reassigned?"
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold resize-none" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
          <button onClick={handleReassign} disabled={loading || !newHunterId || !reason.trim()}
            className="px-4 py-2 bg-gold-gradient text-white text-sm font-medium rounded shadow-sm hover:brightness-110 transition-all disabled:opacity-50">
            {loading ? 'Reassigning...' : 'Reassign Lead'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Stage change modal ─────────────────────────────────────────
function StageChangeModal({ isOpen, onClose, partyId, currentStage, onSuccess }) {
  const [newStage, setNewStage] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const allowedStages = LEAD_STAGES.filter((s) => s !== 'UNASSIGNED' && s !== currentStage && s !== 'LOST');
  const needsReason = newStage === 'LOST';

  useEffect(() => { if (!isOpen) { setNewStage(''); setReason(''); } }, [isOpen]);

  const handleChange = async () => {
    if (!newStage) return;
    if (needsReason && !reason.trim()) return;
    setLoading(true);
    try {
      await client.put(`/leads/${partyId}/stage`, { new_stage: newStage, reason: reason || undefined });
      toast(`Stage changed to ${STAGE_LABELS[newStage] || newStage}`);
      onSuccess();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to change stage', 'error');
    } finally { setLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Change Stage" maxWidth="max-w-sm">
      <div className="space-y-4">
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">New Stage</label>
          <select value={newStage} onChange={(e) => setNewStage(e.target.value)}
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold">
            <option value="">-- Select Stage --</option>
            {allowedStages.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-sans font-medium uppercase tracking-widest text-stone-400 mb-1.5">Reason {needsReason && <span className="text-danger">*</span>}</label>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Optional reason..."
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold resize-none" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
          <button onClick={handleChange} disabled={loading || !newStage || (needsReason && !reason.trim())}
            className="px-4 py-2 bg-gold-gradient text-white text-sm font-medium rounded shadow-sm hover:brightness-110 transition-all disabled:opacity-50">
            {loading ? 'Saving...' : 'Change Stage'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Tab content ────────────────────────────────────────────────
function VisitsTab({ visits }) {
  if (!visits.length) return <EmptyState icon={MapPin} title="No visits logged" message="Visits appear here after a hunter logs one in the field." />;
  return (
    <div className="space-y-4">
      {visits.map((v) => (
        <div key={v.visit_id} className="bg-surface-muted p-4 rounded border border-default flex gap-4 items-start">
          <div className="w-10 h-10 rounded bg-info-bg text-info flex items-center justify-center shrink-0">
            <MapPin size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between mb-1">
              <h4 className="font-sans font-semibold text-stone-800">{v.visit_type || 'Store Visit'}</h4>
              <span className="text-[11px] font-mono text-stone-400">{formatDate(v.visit_date)}</span>
            </div>
            <p className="text-sm text-stone-600">{v.outcome || 'No outcome recorded.'}</p>
            {v.remarks && <p className="text-xs text-stone-500 mt-2 italic">{v.remarks}</p>}
            {v.next_followup_date && (
              <p className="text-[11px] text-gold-text flex items-center gap-1 mt-2 font-sans">
                <Calendar size={10} /> Follow-up: {formatDate(v.next_followup_date)}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function NotesTab({ notes, partyId, onRefetch }) {
  const [noteType, setNoteType] = useState('GENERAL');
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const handleSave = async () => {
    if (!noteText.trim()) return;
    setSaving(true);
    try {
      await client.post('/notes', { entity_type: 'PARTY', entity_id: partyId, note_type: noteType, note_text: noteText, is_private: false });
      toast('Note saved');
      setNoteText('');
      onRefetch();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to save note', 'error');
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      {/* Add note form */}
      <div className="bg-surface-muted p-4 rounded-lg border border-default">
        <div className="flex items-center gap-3 mb-3">
          <label className="text-[11px] font-sans uppercase tracking-widest text-stone-400">Type</label>
          <select value={noteType} onChange={(e) => setNoteType(e.target.value)}
            className="bg-white border border-default rounded px-2 py-1 text-xs font-sans text-stone-700 outline-none focus:border-gold">
            {NOTE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} rows={3}
          placeholder="Add a note about this lead..."
          className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-gold resize-none mb-3" />
        <div className="flex justify-end">
          <button onClick={handleSave} disabled={saving || !noteText.trim()}
            className="px-4 py-1.5 bg-gold-gradient text-white text-xs font-medium rounded shadow-sm hover:brightness-110 transition-all disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Note'}
          </button>
        </div>
      </div>

      {/* Note list */}
      {notes.length === 0 ? (
        <EmptyState icon={FileText} title="No notes yet" message="Add the first note above." />
      ) : (
        notes.map((n) => (
          <div key={n.note_id} className="bg-stone-50 p-4 rounded border border-stone-200">
            {n.note_type && (
              <span className="inline-block text-[10px] font-sans font-medium uppercase tracking-widest text-stone-400 border border-stone-300 rounded px-1.5 py-0.5 mb-2">{n.note_type}</span>
            )}
            <p className="text-sm font-sans text-stone-700 whitespace-pre-wrap leading-relaxed">{n.note_text}</p>
            <div className="mt-3 flex justify-between items-center text-[10px] text-stone-400 font-mono uppercase tracking-wide">
              <span>By {n.created_by_name || 'User'}</span>
              <span>{formatDateTime(n.created_at)}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function StageHistoryTab({ history }) {
  if (!history.length) return <EmptyState icon={History} title="No stage history" message="Stage changes will appear here." />;
  return (
    <div className="relative pl-8 before:content-[''] before:absolute before:left-[11px] before:top-4 before:bottom-4 before:w-[2px] before:bg-stone-200">
      {history.map((h) => (
        <div key={h.id} className="relative pb-6 last:pb-0">
          <div className="absolute -left-8 top-1 w-5 h-5 rounded-full bg-white border-[3px] border-gold z-10" />
          <div className="bg-white border border-default rounded p-3 shadow-sm inline-block min-w-[260px]">
            <div className="flex items-center gap-2 mb-1.5">
              {h.from_stage && <span className="text-xs text-stone-400 line-through">{STAGE_LABELS[h.from_stage] || h.from_stage}</span>}
              <ArrowRight size={11} className="text-stone-300" />
              <Badge type="stage" label={h.to_stage} />
            </div>
            <div className="flex justify-between items-center text-[10px] text-stone-400 font-mono uppercase tracking-wide">
              <span>{h.changed_by} {h.changed_by_role ? `(${h.changed_by_role})` : ''}</span>
              <span>{formatDateTime(h.transitioned_at)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RelatedTab({ assignments }) {
  if (!assignments.length) return <EmptyState icon={Users} title="No assignment history" message="Assignment changes appear here." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm font-sans">
        <thead>
          <tr className="border-b border-default">
            {['Hunter ID', 'Role', 'From', 'To', 'Status', 'Reason'].map((h) => (
              <th key={h} className="px-3 py-2 text-left text-[11px] font-sans font-semibold uppercase tracking-widest text-stone-400">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {assignments.map((a) => (
            <tr key={a.assignment_id} className="border-b border-default hover:bg-surface-muted transition-colors">
              <td className="px-3 py-2">
                <Link to={`/hunters/${a.hunter_id}`} className="font-mono text-xs text-gold hover:underline">{a.hunter_id}</Link>
              </td>
              <td className="px-3 py-2 text-stone-600 capitalize">{a.role_type?.toLowerCase() || '—'}</td>
              <td className="px-3 py-2 text-stone-500">{formatDate(a.assigned_from)}</td>
              <td className="px-3 py-2 text-stone-500">{a.assigned_to ? formatDate(a.assigned_to) : 'Active'}</td>
              <td className="px-3 py-2">
                <span className={`text-[10px] font-medium rounded-pill px-2 py-0.5 ${a.is_current === 'YES' ? 'bg-success-bg text-success' : 'bg-stone-100 text-stone-500'}`}>
                  {a.is_current === 'YES' ? 'Current' : 'Past'}
                </span>
              </td>
              <td className="px-3 py-2 text-xs text-stone-500 max-w-[160px] truncate">{a.reason || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────
export default function LeadDetail() {
  const { partyId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const { data: lead, loading, error, refetch } = useApi(`/leads/${partyId}`);
  const { data: huntersData } = useApi('/hunters');

  const [assignOpen, setAssignOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const [markLostOpen, setMarkLostOpen] = useState(false);
  const [lostReason, setLostReason] = useState('');
  const [markLostLoading, setMarkLostLoading] = useState(false);

  useEffect(() => {
    if (lead) document.title = `${lead.party_name} — StackLogix Sales Manager`;
  }, [lead]);

  if (loading) return (
    <div className="space-y-6">
      <SkeletonBlock className="h-8 w-32 mb-4" />
      <SkeletonBlock className="h-40 w-full rounded-lg" />
      <SkeletonBlock className="h-12 w-full rounded-lg" />
      <SkeletonBlock className="h-96 w-full rounded-lg" />
    </div>
  );

  if (error || !lead) return <EmptyState icon={AlertTriangle} title="Lead not found" message={error} />;

  const hunters = Array.isArray(huntersData?.items) ? huntersData.items : [];
  const isActive = ACTIVE_STAGES.includes(lead.stage);

  // SLA calculations
  const lastVisit = lead.visit_log?.[0];
  const nextFollowup = lastVisit?.next_followup_date;
  const followupDiff = nextFollowup ? daysSince(nextFollowup) : null;
  const lastStageEntry = lead.stage_history?.[0];
  const daysInStage = lastStageEntry ? daysSince(lastStageEntry.transitioned_at) : daysSince(lead.created_at);
  const daysSinceActivity = daysSince(lead.last_activity_at);

  const handleMarkLost = async () => {
    if (!lostReason.trim()) { toast('Reason is required to mark a lead as Lost', 'error'); return; }
    setMarkLostLoading(true);
    try {
      await client.put(`/leads/${partyId}/stage`, { new_stage: 'LOST', reason: lostReason });
      toast('Lead marked as Lost');
      setMarkLostOpen(false);
      setLostReason('');
      refetch();
    } catch (err) {
      toast(err.response?.data?.detail || 'Failed to update stage', 'error');
    } finally { setMarkLostLoading(false); }
  };

  const tabs = [
    { key: 'activity', label: 'Activity', count: lead.activity_log?.length },
    { key: 'visits',   label: 'Visits',   count: lead.visit_log?.length },
    { key: 'notes',    label: 'Notes',    count: lead.notes?.length },
    { key: 'history',  label: 'Stage History', count: lead.stage_history?.length },
    { key: 'related',  label: 'Related',  count: lead.assignment_history?.length },
  ];

  return (
    <div className="space-y-5 pb-12">
      <button onClick={() => navigate('/leads')} className="flex items-center gap-1 text-sm font-sans text-stone-500 hover:text-stone-800 transition-colors">
        <ArrowLeft size={14} /> Back to Leads
      </button>

      {/* ── Header card ──────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow-card border border-default p-6 relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gold-gradient" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-start gap-3 mb-3">
              <div>
                <h1 className="font-serif font-bold text-3xl text-stone-800 leading-tight">{lead.party_name}</h1>
                <p className="font-mono text-xs text-stone-400 mt-0.5">{lead.party_id}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <Badge type="stage" label={lead.stage} />
                <Badge type="priority" label={lead.priority} />
                {lead.source && <Badge label={lead.source} colorBg="bg-stone-100" colorText="text-stone-600" />}
              </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-sans text-stone-600 mb-3">
              {lead.city && <span className="flex items-center gap-1"><Building2 size={13} className="text-stone-400" />{lead.city}{lead.area ? `, ${lead.area}` : ''}</span>}
              {lead.contact_person && <span className="flex items-center gap-1 text-stone-700 font-medium">{lead.contact_person}</span>}
              {lead.phone && <a href={`tel:${lead.phone}`} className="flex items-center gap-1 hover:text-gold transition-colors"><Phone size={13} className="text-stone-400" />{lead.phone}</a>}
              {lead.email && <a href={`mailto:${lead.email}`} className="flex items-center gap-1 hover:text-gold transition-colors"><Mail size={13} className="text-stone-400" />{lead.email}</a>}
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-sans text-stone-500">
              {lead.territory_name && (
                <Link to={`/territories/${lead.territory_id}`} className="flex items-center gap-1 hover:text-gold transition-colors">
                  <MapPin size={11} />{lead.territory_name}
                </Link>
              )}
              {lead.manager_name && <span>Manager: <span className="font-medium text-stone-700">{lead.manager_name}</span></span>}
              {lead.interest_category && <span>Category: {lead.interest_category}</span>}
              {lead.gst_number && <span className="font-mono">GST: {lead.gst_number}</span>}
            </div>
          </div>

          <div className="flex flex-col items-end justify-between gap-4">
            {lead.estimated_order_value ? (
              <div className="text-right">
                <p className="text-[10px] font-sans uppercase tracking-widest text-stone-400 mb-1">Est. Order Value</p>
                <p className="font-mono font-bold text-2xl text-stone-800">{formatINR(lead.estimated_order_value)}</p>
              </div>
            ) : <div />}

            {lead.assigned_hunter_id ? (
              <div className="text-right">
                <p className="text-[10px] font-sans uppercase tracking-widest text-stone-400 mb-1">Assigned Hunter</p>
                <Link to={`/hunters/${lead.assigned_hunter_id}`} className="font-medium text-stone-800 hover:text-gold text-sm transition-colors">{lead.hunter_name}</Link>
                <p className="text-[11px] text-stone-400 mt-0.5">{timeAgo(lead.last_activity_at)}</p>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-danger">
                <AlertTriangle size={14} />
                <span className="font-sans text-sm font-medium">Unassigned</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Action bar ───────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow-card border border-default px-5 py-3 flex flex-wrap items-center gap-3">
        {lead.stage === 'UNASSIGNED' && (
          <button onClick={() => setAssignOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gold-gradient text-white text-sm font-medium rounded shadow-sm hover:brightness-110 transition-all">
            <UserPlus size={14} /> Assign Hunter
          </button>
        )}

        {isActive && (
          <>
            <button onClick={() => setReassignOpen(true)}
              className="flex items-center gap-2 px-4 py-2 border border-default rounded text-sm font-sans font-medium text-stone-600 hover:bg-surface-muted transition-colors">
              <RefreshCw size={14} /> Reassign
            </button>
            <button onClick={() => setStageOpen(true)}
              className="flex items-center gap-2 px-4 py-2 border border-default rounded text-sm font-sans font-medium text-stone-600 hover:bg-surface-muted transition-colors">
              <ChevronDown size={14} /> Change Stage
            </button>
            <button onClick={() => setMarkLostOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-sans font-medium text-danger border border-danger/30 rounded hover:bg-danger-bg transition-colors ml-auto">
              <XCircle size={14} /> Mark Lost
            </button>
          </>
        )}

        {lead.stage === 'CONVERTED' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-2 text-success text-sm font-sans">
              <CheckCircle size={14} /> Converted {lead.converted_at ? formatDate(lead.converted_at) : ''}
            </span>
            {lead.converted_customer_id && (
              <Link to={`/customers/${lead.converted_customer_id}`} className="flex items-center gap-1 text-sm text-gold hover:underline">
                View Customer <ArrowRight size={12} />
              </Link>
            )}
            {lead.converted_order_id && (
              <Link to={`/orders/${lead.converted_order_id}`} className="flex items-center gap-1 text-sm text-gold hover:underline">
                View First Order <ArrowRight size={12} />
              </Link>
            )}
          </div>
        )}

        {lead.stage === 'LOST' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 text-danger text-sm font-sans"><XCircle size={14} /> Lost</span>
            {lead.lost_reason && (
              <span className="text-sm font-sans text-stone-600 bg-danger-bg px-3 py-1 rounded italic">{lead.lost_reason}</span>
            )}
          </div>
        )}

        <span className="ml-auto text-[11px] text-stone-400 font-sans">
          <Clock size={11} className="inline mr-1" />Last activity: {timeAgo(lead.last_activity_at)}
        </span>
      </div>

      {/* ── SLA strip ────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-4">
        <SlaCard
          label="Next Follow-up"
          value={nextFollowup ? formatDate(nextFollowup) : 'Not set'}
          status={!nextFollowup ? 'none' : followupDiff > 0 ? 'bad' : followupDiff === 0 ? 'warn' : 'ok'}
          subtext={nextFollowup ? (followupDiff > 0 ? `${followupDiff}d overdue` : followupDiff < 0 ? `in ${Math.abs(followupDiff)}d` : 'Today') : 'Schedule a visit'}
        />
        <SlaCard
          label="Since Last Activity"
          value={daysSinceActivity != null ? `${daysSinceActivity}d` : '—'}
          status={daysSinceActivity > 14 ? 'bad' : daysSinceActivity > 7 ? 'warn' : 'ok'}
          subtext={timeAgo(lead.last_activity_at)}
        />
        <SlaCard
          label="Days in Stage"
          value={daysInStage != null ? `${daysInStage}d` : '—'}
          status={daysInStage > 21 ? 'bad' : daysInStage > 14 ? 'warn' : 'ok'}
          subtext={STAGE_LABELS[lead.stage] || lead.stage}
        />
      </div>

      {/* ── Tabs ─────────────────────────────────────────────── */}
      <div className="bg-white border border-default rounded-lg shadow-card overflow-hidden">
        <TabGroup tabs={tabs}>
          {(active) => (
            <div className="p-6 min-h-[400px]">
              {active === 'activity' && <Timeline items={lead.activity_log || []} emptyMessage="No activity logged yet." />}
              {active === 'visits'   && <VisitsTab visits={lead.visit_log || []} />}
              {active === 'notes'    && <NotesTab notes={lead.notes || []} partyId={partyId} onRefetch={refetch} />}
              {active === 'history'  && <StageHistoryTab history={lead.stage_history || []} />}
              {active === 'related'  && <RelatedTab assignments={lead.assignment_history || []} />}
            </div>
          )}
        </TabGroup>
      </div>

      {/* ── Modals ───────────────────────────────────────────── */}
      <AssignModal isOpen={assignOpen} onClose={() => setAssignOpen(false)} partyId={partyId} hunters={hunters}
        onSuccess={() => { refetch(); setAssignOpen(false); }} />
      <ReassignModal isOpen={reassignOpen} onClose={() => setReassignOpen(false)} lead={lead} hunters={hunters}
        onSuccess={() => { refetch(); setReassignOpen(false); }} />
      <StageChangeModal isOpen={stageOpen} onClose={() => setStageOpen(false)} partyId={partyId} currentStage={lead.stage}
        onSuccess={() => { refetch(); setStageOpen(false); }} />

      <Modal isOpen={markLostOpen} onClose={() => setMarkLostOpen(false)} title="Mark as Lost" maxWidth="max-w-sm">
        <div className="space-y-4">
          <p className="text-sm font-sans text-stone-600">Please provide a reason for marking this lead as lost.</p>
          <textarea value={lostReason} onChange={(e) => setLostReason(e.target.value)} rows={3}
            placeholder="e.g. Customer chose a competitor, budget constraints..."
            className="w-full bg-white border border-default rounded-md px-3 py-2 text-sm font-sans text-stone-700 outline-none focus:border-danger resize-none" />
          <div className="flex justify-end gap-3">
            <button onClick={() => setMarkLostOpen(false)} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-800">Cancel</button>
            <button onClick={handleMarkLost} disabled={markLostLoading || !lostReason.trim()}
              className="px-4 py-2 bg-danger text-white text-sm font-medium rounded hover:bg-red-800 transition-all disabled:opacity-50">
              {markLostLoading ? 'Marking...' : 'Mark Lost'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

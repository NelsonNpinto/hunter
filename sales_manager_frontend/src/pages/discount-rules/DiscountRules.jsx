import { useState, useEffect } from 'react';
import { Plus, Settings2, ShieldCheck, CheckCircle, XCircle, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import client from '../../api/client';
import { useToast } from '../../components/common/Toast';
import { formatDate } from '../../utils/formatDate';
import TabGroup from '../../components/common/TabGroup';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Badge from '../../components/common/Badge';

const SCOPE_TYPES = ['GLOBAL', 'PRODUCT_CATEGORY', 'PRODUCT', 'CUSTOMER', 'TERRITORY'];

const EMPTY_FORM = {
  rule_name: '', scope_type: 'GLOBAL', scope_reference_id: '',
  max_discount_pct: '', approval_threshold_pct: '', min_margin_pct: '',
  effective_from: '', effective_to: '', priority: 1,
};

const Label = ({ children, required }) => (
  <label className="block text-xs font-sans font-semibold uppercase tracking-widest text-stone-500 mb-1">
    {children}{required && <span className="text-danger ml-0.5">*</span>}
  </label>
);
const Input = ({ ...props }) => (
  <input {...props} className="w-full border border-default rounded px-3 py-2 text-sm font-sans focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-colors" />
);

export default function DiscountRules() {
  const [activeTab, setActiveTab] = useState('rules');
  const [ruleModal, setRuleModal]   = useState({ open: false, rule: null });
  const [form, setForm]             = useState(EMPTY_FORM);
  const [formError, setFormError]   = useState('');
  const [saving, setSaving]         = useState(false);
  const [deactivate, setDeactivate] = useState({ open: false, rule: null, loading: false });

  const { data: rulesData,      refetch: refetchRules      } = useApi('/discount-rules');
  const { data: exceptionsData, refetch: refetchExceptions } = useApi('/discount-exceptions', { status: 'PENDING' });
  const toast = useToast();

  useEffect(() => { document.title = 'Discount Config — StackLogix Sales Manager'; }, []);

  const rules      = Array.isArray(rulesData?.items)      ? rulesData.items      : [];
  const exceptions = Array.isArray(exceptionsData?.items) ? exceptionsData.items : [];

  const openCreate = () => { setForm(EMPTY_FORM); setFormError(''); setRuleModal({ open: true, rule: null }); };
  const openEdit   = (rule) => {
    setForm({
      rule_name: rule.rule_name || '',
      scope_type: rule.scope_type || 'GLOBAL',
      scope_reference_id: rule.scope_reference_id || '',
      max_discount_pct: rule.max_discount_pct ?? '',
      approval_threshold_pct: rule.approval_threshold_pct ?? '',
      min_margin_pct: rule.min_margin_pct ?? '',
      effective_from: rule.effective_from ? rule.effective_from.slice(0, 10) : '',
      effective_to: rule.effective_to ? rule.effective_to.slice(0, 10) : '',
      priority: rule.priority ?? 1,
    });
    setFormError('');
    setRuleModal({ open: true, rule });
  };

  const handleSave = async () => {
    if (!form.rule_name.trim()) { setFormError('Rule name is required.'); return; }
    if (form.approval_threshold_pct !== '' && form.max_discount_pct !== '' && Number(form.approval_threshold_pct) > Number(form.max_discount_pct)) {
      setFormError('Approval threshold must be ≤ max discount.'); return;
    }
    setSaving(true); setFormError('');
    try {
      const payload = {
        rule_name: form.rule_name,
        scope_type: form.scope_type,
        scope_reference_id: form.scope_reference_id || null,
        max_discount_pct: form.max_discount_pct !== '' ? Number(form.max_discount_pct) : null,
        approval_threshold_pct: form.approval_threshold_pct !== '' ? Number(form.approval_threshold_pct) : null,
        min_margin_pct: form.min_margin_pct !== '' ? Number(form.min_margin_pct) : null,
        effective_from: form.effective_from || null,
        effective_to: form.effective_to || null,
        priority: Number(form.priority) || 1,
      };
      if (ruleModal.rule) {
        await client.put(`/discount-rules/${ruleModal.rule.rule_id}`, payload);
        toast('Rule updated successfully.');
      } else {
        await client.post('/discount-rules', payload);
        toast('Rule created successfully.');
      }
      refetchRules();
      setRuleModal({ open: false, rule: null });
    } catch (e) {
      setFormError(e.response?.data?.detail || 'Failed to save rule.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivate.rule) return;
    setDeactivate(d => ({ ...d, loading: true }));
    try {
      await client.delete(`/discount-rules/${deactivate.rule.rule_id}`);
      toast('Rule deactivated.');
      refetchRules();
      setDeactivate({ open: false, rule: null, loading: false });
    } catch (e) {
      toast(e.response?.data?.detail || 'Failed to deactivate rule.', 'error');
      setDeactivate(d => ({ ...d, loading: false }));
    }
  };

  const handleExceptionDecision = async (exceptionId, status) => {
    try {
      await client.put(`/discount-exceptions/${exceptionId}/decide`, { status, decision_remarks: `${status} from sales manager portal` });
      toast(`Exception ${status.toLowerCase()} successfully.`);
      refetchExceptions();
    } catch (e) {
      toast(`Failed to ${status.toLowerCase()} exception`, 'error');
    }
  };

  const f = (key) => (e) => setForm(prev => ({ ...prev, [key]: e.target.value }));

  const tabs = [
    { key: 'rules',      label: 'Discount Rules',      icon: Settings2 },
    { key: 'exceptions', label: 'Pending Exceptions',  icon: ShieldCheck, count: exceptions.length },
  ];

  const Th = ({ children }) => <th className="pb-2 px-4 text-left font-sans font-semibold text-[10px] uppercase tracking-widest text-stone-400 whitespace-nowrap">{children}</th>;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Discount Configuration</h1>
        {activeTab === 'rules' && (
          <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-gold-gradient text-white rounded font-sans font-medium hover:brightness-110 shadow-sm transition-all">
            <Plus size={16} /> New Rule
          </button>
        )}
      </div>

      <TabGroup tabs={tabs} defaultTab="rules">
        {(active) => {
          if (active !== activeTab) setActiveTab(active);
          return (
            <div className="bg-white rounded-b-lg shadow-card border border-t-0 border-default min-h-[500px]">
              {active === 'rules' && (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-default bg-stone-50">
                      <tr><Th>Rule Name</Th><Th>Scope</Th><Th>Max Discount</Th><Th>Approval Threshold</Th><Th>Min Margin</Th><Th>Effective From</Th><Th>Priority</Th><Th>Status</Th><Th /></tr>
                    </thead>
                    <tbody>
                      {rules.length === 0 && (
                        <tr><td colSpan={9} className="px-4 py-12 text-center text-stone-400 font-sans text-sm">No rules configured yet.</td></tr>
                      )}
                      {rules.map(r => (
                        <tr key={r.rule_id} className="hover:bg-surface-muted border-b border-subtle">
                          <td className="px-4 py-3 font-sans font-semibold text-sm text-stone-800">{r.rule_name}</td>
                          <td className="px-4 py-3 text-sm"><span className="font-mono text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded">{r.scope_type}</span></td>
                          <td className="px-4 py-3"><span className="font-mono text-xs bg-gold-subtle text-gold-text px-2 py-0.5 rounded">{r.max_discount_pct != null ? `${r.max_discount_pct}%` : '—'}</span></td>
                          <td className="px-4 py-3"><span className="font-mono text-xs bg-warning-bg text-warning px-2 py-0.5 rounded">{r.approval_threshold_pct != null ? `${r.approval_threshold_pct}%` : '—'}</span></td>
                          <td className="px-4 py-3 font-mono text-sm text-stone-600">{r.min_margin_pct != null ? `${r.min_margin_pct}%` : '—'}</td>
                          <td className="px-4 py-3 text-sm text-stone-500 font-sans">{r.effective_from ? formatDate(r.effective_from) : '—'}</td>
                          <td className="px-4 py-3 font-mono text-sm text-stone-600">{r.priority}</td>
                          <td className="px-4 py-3"><Badge type="status" label={r.status || 'ACTIVE'} /></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 justify-end">
                              <button onClick={() => openEdit(r)} className="p-1.5 text-stone-400 hover:text-gold hover:bg-gold-subtle rounded transition-colors" title="Edit"><Pencil size={14} /></button>
                              <button onClick={() => setDeactivate({ open: true, rule: r, loading: false })} className="p-1.5 text-stone-400 hover:text-danger hover:bg-danger-bg rounded transition-colors" title="Deactivate"><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {active === 'exceptions' && (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-default bg-stone-50">
                      <tr><Th>Order</Th><Th>Requested By</Th><Th>Requested %</Th><Th>Allowed %</Th><Th>Variance</Th><Th>Reason</Th><Th /></tr>
                    </thead>
                    <tbody>
                      {exceptions.length === 0 && (
                        <tr><td colSpan={7} className="px-4 py-12 text-center text-stone-400 font-sans text-sm">No pending exceptions.</td></tr>
                      )}
                      {exceptions.map(e => (
                        <tr key={e.exception_id} className="hover:bg-surface-muted border-b border-subtle">
                          <td className="px-4 py-3">
                            <Link to={`/orders/${e.so_id}`} className="font-mono text-sm text-gold hover:underline">{e.so_id || '—'}</Link>
                          </td>
                          <td className="px-4 py-3 font-sans text-sm text-stone-700">{e.requested_by || '—'}</td>
                          <td className="px-4 py-3"><span className="font-mono text-sm text-danger font-semibold">{e.requested_discount_pct != null ? `${e.requested_discount_pct}%` : '—'}</span></td>
                          <td className="px-4 py-3"><span className="font-mono text-sm text-stone-700">{e.allowed_discount_pct != null ? `${e.allowed_discount_pct}%` : '—'}</span></td>
                          <td className="px-4 py-3"><span className={`font-mono text-xs px-1.5 py-0.5 rounded ${(e.requested_discount_pct - e.allowed_discount_pct) > 0 ? 'bg-danger-bg text-danger' : 'bg-success-bg text-success'}`}>{e.requested_discount_pct != null && e.allowed_discount_pct != null ? `+${(e.requested_discount_pct - e.allowed_discount_pct).toFixed(1)}%` : '—'}</span></td>
                          <td className="px-4 py-3 font-sans text-sm text-stone-600 max-w-[220px] truncate">{e.reason || '—'}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2 justify-end">
                              <button onClick={() => handleExceptionDecision(e.exception_id, 'APPROVED')} className="p-1.5 text-success hover:bg-success-bg rounded transition-colors" title="Approve"><CheckCircle size={16} /></button>
                              <button onClick={() => handleExceptionDecision(e.exception_id, 'REJECTED')} className="p-1.5 text-danger hover:bg-danger-bg rounded transition-colors" title="Reject"><XCircle size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        }}
      </TabGroup>

      {/* Create / Edit Rule Modal */}
      <Modal
        isOpen={ruleModal.open}
        onClose={() => setRuleModal({ open: false, rule: null })}
        title={ruleModal.rule ? 'Edit Rule' : 'New Discount Rule'}
        footer={
          <>
            <button onClick={() => setRuleModal({ open: false, rule: null })} className="px-4 py-2 text-sm font-sans text-stone-600 hover:text-stone-900">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-5 py-2 bg-gold-gradient text-white rounded font-sans font-medium text-sm hover:brightness-110 disabled:opacity-50 transition-all">
              {saving ? 'Saving…' : ruleModal.rule ? 'Update Rule' : 'Create Rule'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <div className="bg-danger-bg text-danger text-sm font-sans px-3 py-2 rounded">{formError}</div>}
          <div>
            <Label required>Rule Name</Label>
            <Input value={form.rule_name} onChange={f('rule_name')} placeholder="e.g. Gold Ring Max Discount" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label required>Scope Type</Label>
              <select value={form.scope_type} onChange={f('scope_type')} className="w-full border border-default rounded px-3 py-2 text-sm font-sans focus:outline-none focus:border-gold">
                {SCOPE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {form.scope_type !== 'GLOBAL' && (
              <div>
                <Label>Scope Reference</Label>
                <Input value={form.scope_reference_id} onChange={f('scope_reference_id')} placeholder="Category / Product ID / etc." />
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label required>Max Discount %</Label>
              <Input type="number" min="0" max="100" step="0.01" value={form.max_discount_pct} onChange={f('max_discount_pct')} placeholder="e.g. 15" />
            </div>
            <div>
              <Label>Approval Threshold %</Label>
              <Input type="number" min="0" max="100" step="0.01" value={form.approval_threshold_pct} onChange={f('approval_threshold_pct')} placeholder="e.g. 10" />
            </div>
            <div>
              <Label>Min Margin %</Label>
              <Input type="number" min="0" max="100" step="0.01" value={form.min_margin_pct} onChange={f('min_margin_pct')} placeholder="e.g. 5" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Effective From</Label>
              <Input type="date" value={form.effective_from} onChange={f('effective_from')} />
            </div>
            <div>
              <Label>Effective To</Label>
              <Input type="date" value={form.effective_to} onChange={f('effective_to')} />
            </div>
            <div>
              <Label>Priority</Label>
              <Input type="number" min="1" value={form.priority} onChange={f('priority')} placeholder="1" />
            </div>
          </div>
        </div>
      </Modal>

      {/* Deactivate ConfirmDialog */}
      <ConfirmDialog
        isOpen={deactivate.open}
        onClose={() => setDeactivate({ open: false, rule: null, loading: false })}
        onConfirm={handleDeactivate}
        loading={deactivate.loading}
        title="Deactivate Rule?"
        message={`This will deactivate "${deactivate.rule?.rule_name}". Existing orders already in progress will not be affected.`}
        confirmLabel="Deactivate"
      />
    </div>
  );
}

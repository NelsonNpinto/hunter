import { useEffect, useState, useCallback } from 'react'
import { Plus, Edit2, Trash2, Percent, Search, ShieldAlert, BadgeInfo, X } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { getDiscountRules, createDiscountRule, updateDiscountRule, deleteDiscountRule } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'

// --- Styles ---
const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

const btnPrimaryCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all disabled:opacity-50 tracking-[-0.374px]"
const btnGhostCls = "inline-flex items-center gap-1.5 px-[22px] py-[11px] rounded-full text-[17px] font-normal border bg-transparent text-[#ef9121] hover:bg-[#fffbf3] transition-all disabled:opacity-50 tracking-[-0.374px]"
const btnGhostBorder = { border: '1px solid #ef9121' }
const cardCls = "bg-white rounded-[18px] p-[24px]"
const cardBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }

// --- Modal Styles ---
const modalOverlayCls = "fixed inset-0 bg-black/65 flex items-center justify-center z-[100] p-5 animate-fade-in"
const modalCls = "bg-white rounded-[18px] w-full max-w-[500px] animate-slide-up max-h-[90vh] overflow-y-auto"
const modalBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }
const modalHeaderCls = "flex items-center justify-between px-[24px] py-[20px] border-b border-[#00000014]"
const modalBodyCls = "px-[24px] py-[24px] flex flex-col gap-4"
const modalFooterCls = "px-[24px] py-[20px] flex gap-2.5 justify-end border-t border-[#00000014]"
const formGroupCls = "flex flex-col gap-1.5"
const formLabelCls = "text-[14px] font-normal text-[#7a7a7a] tracking-[-0.224px]"
const formControlCls = "bg-white border text-[#1d1d1f] px-[14px] py-[11px] rounded-[11px] text-[17px] w-full focus:outline-none tracking-[-0.374px]"
const formControlBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }

function RuleModal({ type, rule, onClose, onSuccess }) {
  const isEdit = type === 'edit'
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({
    rule_name: rule?.rule_name || '',
    scope_type: rule?.scope_type || 'GLOBAL',
    scope_reference_id: rule?.scope_reference_id || '',
    max_discount_pct: rule?.max_discount_pct || '',
    approval_threshold_pct: rule?.approval_threshold_pct || '',
    min_margin_pct: rule?.min_margin_pct || '',
    priority: rule?.priority || 1,
    effective_from: rule?.effective_from || today,
    effective_to: rule?.effective_to || '',
  })

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        ...form,
        max_discount_pct: parseFloat(form.max_discount_pct),
        approval_threshold_pct: parseFloat(form.approval_threshold_pct),
        min_margin_pct: form.min_margin_pct ? parseFloat(form.min_margin_pct) : undefined,
        priority: parseInt(form.priority, 10),
        effective_from: form.effective_from || undefined,
        effective_to: form.effective_to || undefined,
      }
      
      if (isEdit) {
        await updateDiscountRule(rule.rule_id, payload)
        toast('Rule updated successfully', 'success')
      } else {
        await createDiscountRule(payload)
        toast('Rule created successfully', 'success')
      }
      onSuccess()
    } catch (err) {
      toast(err.response?.data?.detail ?? 'Failed to save rule', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={modalOverlayCls} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={modalCls} style={modalBorder}>
        <div className={modalHeaderCls}>
          <span className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>
            {isEdit ? 'Edit Discount Rule' : 'Add Discount Rule'}
          </span>
          <button className="bg-none border-none text-[#7a7a7a] hover:text-[#1d1d1f]" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={submit}>
          <div className={modalBodyCls}>
            <div className={formGroupCls}>
              <label className={formLabelCls} style={sfProText}>Rule Name *</label>
              <input required name="rule_name" value={form.rule_name} onChange={handleChange} className={formControlCls} style={formControlBorder} placeholder="e.g. Diwali Special" />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Scope Type *</label>
                <select name="scope_type" value={form.scope_type} onChange={handleChange} className={formControlCls} style={formControlBorder}>
                  <option value="GLOBAL">Global</option>
                  <option value="CUSTOMER_TYPE">Customer Type</option>
                  <option value="CUSTOMER">Specific Customer</option>
                  <option value="PRODUCT">Specific Product</option>
                  <option value="CATEGORY">Product Category</option>
                </select>
              </div>
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Reference ID</label>
                <input name="scope_reference_id" value={form.scope_reference_id} onChange={handleChange} disabled={form.scope_type === 'GLOBAL'} className={formControlCls} style={{...formControlBorder, opacity: form.scope_type === 'GLOBAL' ? 0.5 : 1}} placeholder="ID/Type" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Max Discount (%) *</label>
                <input required type="number" step="0.01" name="max_discount_pct" value={form.max_discount_pct} onChange={handleChange} className={formControlCls} style={formControlBorder} />
              </div>
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Approval Threshold (%) *</label>
                <input required type="number" step="0.01" name="approval_threshold_pct" value={form.approval_threshold_pct} onChange={handleChange} className={formControlCls} style={formControlBorder} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Min Margin (%)</label>
                <input type="number" step="0.01" name="min_margin_pct" value={form.min_margin_pct} onChange={handleChange} className={formControlCls} style={formControlBorder} placeholder="e.g. 18" />
              </div>
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Priority *</label>
                <input required type="number" name="priority" value={form.priority} onChange={handleChange} className={formControlCls} style={formControlBorder} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Effective From *</label>
                <input required type="date" name="effective_from" value={form.effective_from} onChange={handleChange} className={formControlCls} style={formControlBorder} />
              </div>
              <div className={formGroupCls}>
                <label className={formLabelCls} style={sfProText}>Effective To <span className="text-[12px] text-[#a3a3a3]">(optional)</span></label>
                <input type="date" name="effective_to" value={form.effective_to} min={form.effective_from || undefined} onChange={handleChange} className={formControlCls} style={formControlBorder} />
              </div>
            </div>
          </div>
          
          <div className={modalFooterCls}>
            <button type="button" className={btnGhostCls} style={{...btnGhostBorder, ...sfProText}} onClick={onClose}>Cancel</button>
            <button type="submit" className={btnPrimaryCls} style={sfProText} disabled={loading}>
              {loading ? 'Saving...' : 'Save Rule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function computeStatus(rule) {
  const today = new Date().toISOString().slice(0, 10)
  if (rule.effective_to && rule.effective_to < today) return 'EXPIRED'
  return rule.status || 'ACTIVE'
}

export default function DiscountRules() {
  const toast = useToast()
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getDiscountRules({ limit: 100, status: 'ALL' })
      setRules(data?.items || [])
    } catch (e) {
      toast('Failed to load discount rules', 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    document.title = 'Discount Rules — StackLogix'
    load()
  }, [load])

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this rule?')) return
    try {
      await deleteDiscountRule(id)
      toast('Rule deleted successfully', 'success')
      load()
    } catch (e) {
      toast(e.response?.data?.detail ?? 'Delete failed', 'error')
    }
  }

  if (loading) return <Spinner />

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]" style={sfProDisplay}>
            Discount Rules
          </h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>
            Configure standard discounts and approval thresholds
          </p>
        </div>
        <button className={btnPrimaryCls} style={sfProText} onClick={() => setModal({ type: 'create' })}>
          <Plus size={18} /> Add Rule
        </button>
      </div>

      <div className={cardCls} style={cardBorder}>
        {rules.length === 0 ? (
          <div className="text-center py-12 text-[#7a7a7a]">No active discount rules found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e5e5ea]">
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Rule Name</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Scope</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Max Discount</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Approval Threshold</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Min Margin</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Effective Period</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider" style={sfProText}>Status</th>
                  <th className="pb-3 text-[14px] font-semibold text-[#7a7a7a] uppercase tracking-wider text-right" style={sfProText}>Actions</th>
                </tr>
              </thead>
              <tbody className="text-[14px] text-[#1d1d1f]" style={sfProText}>
                {rules.map((rule) => {
                  const displayStatus = computeStatus(rule)
                  const isExpired = displayStatus === 'EXPIRED'
                  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—'
                  return (
                  <tr key={rule.rule_id} className={`border-b border-[#f0f0f0] last:border-0 transition-colors ${isExpired ? 'opacity-60 bg-[#fafafa]' : 'hover:bg-[#fafafc]'}`}>
                    <td className="py-4 font-semibold">{rule.rule_name}</td>
                    <td className="py-4">
                      {rule.scope_type}
                      {rule.scope_reference_id && <span className="text-[#7a7a7a]"> ({rule.scope_reference_id})</span>}
                    </td>
                    <td className="py-4 font-mono font-medium text-[#10b981]">{rule.max_discount_pct}%</td>
                    <td className="py-4 font-mono text-[#f59e0b]">{rule.approval_threshold_pct}%</td>
                    <td className="py-4 font-mono text-[#ef9121]">{rule.min_margin_pct ? `${rule.min_margin_pct}%` : '—'}</td>
                    <td className="py-4 text-[13px] text-[#7a7a7a]">
                      <span>{fmtDate(rule.effective_from)}</span>
                      {rule.effective_to && (
                        <span className={`ml-1 ${isExpired ? 'text-[#ef4444]' : ''}`}> → {fmtDate(rule.effective_to)}</span>
                      )}
                      {!rule.effective_to && <span className="ml-1 text-[#10b981] text-[11px] font-medium">No expiry</span>}
                    </td>
                    <td className="py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                        displayStatus === 'ACTIVE'  ? 'bg-green-100 text-green-700' :
                        displayStatus === 'EXPIRED' ? 'bg-red-100 text-red-600' :
                        'bg-gray-100 text-gray-600'
                      }`}>{displayStatus}</span>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setModal({ type: 'edit', rule })} className="p-1.5 text-[#ef9121] hover:bg-[#fffbf3] rounded-md transition-colors">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(rule.rule_id)} className="p-1.5 text-[#ef4444] hover:bg-[#fef2f2] rounded-md transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <RuleModal 
          type={modal.type} 
          rule={modal.rule} 
          onClose={() => setModal(null)} 
          onSuccess={() => { setModal(null); load(); }} 
        />
      )}
    </div>
  )
}

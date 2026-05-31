import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, ExternalLink, Plus, X } from 'lucide-react'
import { useToast } from '../components/common/Toast'
import { getHunters, createHunter, getLeadFormOptions } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINRLakhs } from '../utils'

// ── Dropdown option constants ────────────────────────────────────
const SPECIALIZATIONS = [
  'Gold Jewellery',
  'Diamond Jewellery',
  'Rings & Earrings',
  'Necklaces & Chains',
  'Bangles & Bracelets',
  'Platinum Jewellery',
  'Mixed / All Categories',
]

// ── Field helper ─────────────────────────────────────────────────
function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-[14px] font-normal text-[#7a7a7a] mb-1.5 tracking-[-0.224px]" style={sfProText}>
        {label}{required && <span className="text-[#ef4444] ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }
const inputCls = 'w-full text-[17px] border rounded-[11px] px-[14px] py-[11px] focus:outline-none tracking-[-0.374px] bg-white text-[#1d1d1f]'
const inputBorder = { border: '1px solid rgba(0, 0, 0, 0.08)' }

// ── Add Hunter Modal ─────────────────────────────────────────────
function AddHunterModal({ onClose, onCreated, toast, managerRegion, regionCities }) {
  const EMPTY_FORM = {
    name: '',
    region: managerRegion || '',
    specialization: '',
    capacity: '',
    phone: '',
    email: '',
    join_date: '',
    primary_city: '',
  }
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  function validate() {
    const e = {}
    if (!form.name.trim())         e.name         = 'Name is required'
    if (!form.region)              e.region       = 'Region is required'
    if (!form.specialization)      e.specialization = 'Specialization is required'
    if (!form.primary_city)        e.primary_city = 'City is required'
    if (!form.capacity || isNaN(Number(form.capacity)) || Number(form.capacity) < 1)
                                   e.capacity     = 'Enter a valid capacity (≥ 1)'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSaving(true)
    try {
      const payload = {
        name:           form.name.trim(),
        region:         form.region,
        specialization: form.specialization,
        capacity:       Number(form.capacity),
        phone:          form.phone.trim() || null,
        email:          form.email.trim() || null,
        join_date:      form.join_date || null,
        primary_city:   form.primary_city,
      }
      const newHunter = await createHunter(payload)
      toast('Hunter created successfully', 'success')
      onCreated(newHunter)
      onClose()
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to create hunter'
      toast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  // close on backdrop click
  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={handleBackdrop}
    >
      <div className="bg-white rounded-[18px] w-full max-w-lg max-h-[90vh] flex flex-col" style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-[24px] py-[20px]" style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <div>
            <h2 className="text-[21px] font-semibold text-[#1d1d1f] tracking-[-0.374px]" style={sfProText}>Add New Hunter</h2>
            <p className="text-[14px] text-[#7a7a7a] mt-1 tracking-[-0.224px]" style={sfProText}>Hunter ID will be auto-assigned (e.g. HNT-025)</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#fffbf3] text-[#7a7a7a] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-[24px] py-[24px] space-y-4 flex-1">
          {/* Name */}
          <Field label="Full Name" required>
            <input
              id="hunter-name"
              type="text"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className={inputCls}
              style={{ ...inputBorder, ...sfProText }}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </Field>

          {/* Region + City */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Region" required>
              <input
                id="hunter-region"
                type="text"
                value={form.region}
                readOnly
                className={inputCls}
                style={{ ...inputBorder, ...sfProText, background: '#f5f5f7', color: '#7a7a7a', cursor: 'not-allowed' }}
              />
              <p className="text-[11px] text-[#7a7a7a] mt-1">Auto-set to your region</p>
            </Field>

            <Field label="Primary City" required>
              <input
                id="hunter-city"
                type="text"
                value={form.primary_city}
                onChange={(e) => set('primary_city', e.target.value)}
                list="hunter-city-list"
                autoComplete="off"
                placeholder="Type or select city…"
                className={inputCls}
                style={{ ...inputBorder, ...sfProText }}
              />
              <datalist id="hunter-city-list">
                {regionCities.map((c) => <option key={c} value={c} />)}
              </datalist>
              {errors.primary_city && <p className="text-xs text-red-500 mt-1">{errors.primary_city}</p>}
            </Field>
          </div>

          {/* Specialization */}
          <Field label="Specialization" required>
            <select
              id="hunter-specialization"
              value={form.specialization}
              onChange={(e) => set('specialization', e.target.value)}
              className={inputCls}
              style={{ ...inputBorder, ...sfProText }}
            >
              <option value="">Select specialization</option>
              {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            {errors.specialization && <p className="text-xs text-red-500 mt-1">{errors.specialization}</p>}
          </Field>

          {/* Capacity + Join Date */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Capacity (max leads)" required>
              <input
                id="hunter-capacity"
                type="number"
                min="1"
                value={form.capacity}
                onChange={(e) => set('capacity', e.target.value)}
                placeholder="e.g. 15"
                className={inputCls}
              style={{ ...inputBorder, ...sfProText }}
              />
              {errors.capacity && <p className="text-xs text-red-500 mt-1">{errors.capacity}</p>}
            </Field>

            <Field label="Join Date">
              <input
                id="hunter-join-date"
                type="date"
                value={form.join_date}
                onChange={(e) => set('join_date', e.target.value)}
                className={inputCls}
              style={{ ...inputBorder, ...sfProText }}
              />
            </Field>
          </div>

          {/* Phone + Email */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone">
              <input
                id="hunter-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                placeholder="+91 98765 43210"
                className={inputCls}
              style={{ ...inputBorder, ...sfProText }}
              />
            </Field>

            <Field label="Email">
              <input
                id="hunter-email"
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="hunter@company.com"
                className={inputCls}
              style={{ ...inputBorder, ...sfProText }}
              />
            </Field>
          </div>

          {/* Info banner */}
          <div className="rounded-[11px] bg-[#f5f5f7] px-[16px] py-[12px] text-[14px] text-[#1d1d1f] space-y-0.5 tracking-[-0.224px]" style={{ ...inputBorder, ...sfProText }}>
            <p>✅ <strong>Availability</strong> will be set to <em>Available</em> by default</p>
            <p>✅ <strong>Manager</strong> will be linked to your account automatically</p>
            <p>✅ <strong>Current leads</strong> will start at 0</p>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-[24px] py-[20px]" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.08)' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-[22px] py-[11px] text-[17px] font-normal text-[#ef9121] hover:bg-[#fffbf3] rounded-full transition-colors tracking-[-0.374px]"
            style={{ ...sfProText, border: '1px solid #ef9121' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            onClick={handleSubmit}
            className="px-[22px] py-[11px] text-[17px] font-normal bg-[#ef9121] hover:bg-[#db8310] text-white rounded-full transition-colors disabled:opacity-50 flex items-center gap-2 tracking-[-0.374px]"
            style={sfProText}
          >
            {saving ? (
              <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Creating…</>
            ) : (
              <><Plus size={15} /> Create Hunter</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main Hunters Page ────────────────────────────────────────────
export default function Hunters() {
  const toast = useToast()
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [managerRegion, setManagerRegion] = useState('')
  const [regionCities, setRegionCities] = useState([])
  const nav = useNavigate()

  function load() {
    setLoading(true)
    getHunters()
      .then(setHunters)
      .catch(() => toast('Failed to load hunters', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    document.title = 'Hunters — StackLogix'
    load()
    getLeadFormOptions()
      .then(data => {
        setManagerRegion(data.manager_region || '')
        setRegionCities(data.cities || [])
      })
      .catch(() => {})
  }, [])

  function handleCreated(newHunter) {
    // Optimistically add to list and also refresh from server
    setHunters((prev) => [
      { ...newHunter, assigned_area: newHunter.primary_city, current_load: 0 },
      ...prev,
    ])
    load()
  }

  if (loading) return <Spinner />

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3 mb-[32px]">
        <div>
          <h1 className="text-[40px] font-semibold text-[#1d1d1f] tracking-[0px] leading-[1.1]" style={sfProDisplay}>Hunters</h1>
          <p className="text-[17px] text-[#7a7a7a] tracking-[-0.374px] mt-[12px] leading-[1.47]" style={sfProText}>
            Sales representatives — capacity, performance, and territory overview
          </p>
        </div>
        <button
          id="add-hunter-btn"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-[22px] py-[11px] bg-[#ef9121] hover:bg-[#db8310]
                     text-white text-[17px] font-normal rounded-full transition-colors tracking-[-0.374px]"
          style={sfProText}
        >
          <Plus size={16} /> Add Hunter
        </button>
      </div>

      {/* Cards grid */}
      {hunters.length === 0 ? (
        <div className="text-center py-16 text-txt-muted">
          <p className="text-base font-medium">No hunters yet</p>
          <p className="text-sm mt-1">Click <strong>Add Hunter</strong> to onboard your first sales rep.</p>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[24px]">
          {hunters.map((h) => {
            const util = Math.round(((h.current_load ?? 0) / (h.capacity || 1)) * 100)
            const utilColor = util >= 90 ? '#ef4444' : util >= 70 ? '#f59e0b' : '#10b981'
            const initials = h.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()

            return (
              <div
                key={h.hunter_id}
                className="bg-white rounded-[18px] p-[24px] cursor-pointer
                           transition-all duration-150 hover:scale-[1.02]"
                style={{ border: '1px solid rgba(0, 0, 0, 0.08)' }}
                onClick={() => nav(`/hunters/${h.hunter_id}`)}
              >
                {/* Top row */}
                <div className="flex justify-between items-start mb-3">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[17px] font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #ef9121, #db8310)' }}
                  >
                    {initials}
                  </div>
                  <Badge value={h.status} />
                </div>

                <div className="text-[17px] font-semibold mb-0.5 tracking-[-0.374px] text-[#1d1d1f]" style={sfProText}>{h.name}</div>
                {/* <div className="text-[14px] text-[#7a7a7a] flex items-center gap-1 mb-3 tracking-[-0.224px]" style={sfProText}>
                  <MapPin size={12} /> {h.assigned_area || h.primary_city}
                </div> */}

                {/* Stats */}
                <div className="flex gap-4 mb-3 flex-wrap">
                  <div className="text-[12px] text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>
                    <span className="font-semibold text-[17px] text-[#10b981] block tracking-[-0.374px]">{h.converted_leads ?? 0}</span>
                    Conversions
                  </div>
                  <div className="text-[12px] text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>
                    <span className="font-semibold text-[17px] text-[#ef9121] block tracking-[-0.374px]">{h.conversion_rate ?? 0}%</span>
                    Conv. Rate
                  </div>
                  <div className="text-[12px] text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>
                    <span className="font-semibold text-[17px] text-[#ef9121] block tracking-[-0.374px]">{formatINRLakhs(h.total_order_value ?? 0)}</span>
                    Revenue
                  </div>
                </div>

                {/* Capacity bar */}
                <div>
                  <div className="flex justify-between text-[12px] mb-1 text-[#7a7a7a] tracking-[-0.12px]" style={sfProText}>
                    <span className="font-normal">Capacity Utilization</span>
                    <span className="font-semibold" style={{ color: utilColor }}>
                      {h.current_load}/{h.capacity} — {util}%
                    </span>
                  </div>
                  <div className="h-[5px] bg-[#f0f0f0] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{ width: `${Math.min(util, 100)}%`, background: utilColor }}
                    />
                  </div>
                </div>

                {/* CTA */}
                <div className="mt-3.5 pt-3" style={{ borderTop: '1px solid rgba(0, 0, 0, 0.08)' }}>
                  <Link
                    to={`/hunters/${h.hunter_id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[14px] text-[#ef9121] font-normal flex items-center gap-1 no-underline hover:text-[#db8310] tracking-[-0.224px]"
                    style={sfProText}
                  >
                    <ExternalLink size={12} /> View Full Profile
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Hunter Modal */}
      {showModal && (
        <AddHunterModal
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
          toast={toast}
          managerRegion={managerRegion}
          regionCities={regionCities}
        />
      )}
    </div>
  )
}

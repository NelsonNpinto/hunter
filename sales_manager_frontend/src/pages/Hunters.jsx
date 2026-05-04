import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, ExternalLink, Plus, X } from 'lucide-react'
import { getHunters, createHunter } from '../api'
import Spinner from '../components/Spinner'
import Badge from '../components/Badge'
import { formatINRLakhs } from '../utils'

// ── Dropdown option constants ────────────────────────────────────
const REGIONS = ['North', 'South', 'East', 'West']

const SPECIALIZATIONS = [
  'Gold Jewellery',
  'Diamond Jewellery',
  'Rings & Earrings',
  'Necklaces & Chains',
  'Bangles & Bracelets',
  'Platinum Jewellery',
  'Mixed / All Categories',
]

const PRIMARY_CITIES = [
  'Mumbai', 'Delhi', 'Surat', 'Jaipur', 'Kolkata',
  'Hyderabad', 'Bangalore', 'Chennai', 'Ahmedabad', 'Pune',
  'Coimbatore', 'Rajkot', 'Thrissur', 'Ludhiana', 'Chandigarh',
  'Nagpur', 'Indore', 'Bhopal', 'Lucknow', 'Patna',
]

const EMPTY_FORM = {
  name: '',
  region: '',
  specialization: '',
  capacity: '',
  phone: '',
  email: '',
  join_date: '',
  primary_city: '',
}

// ── Field helper ─────────────────────────────────────────────────
function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls =
  'w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent bg-white'

// ── Add Hunter Modal ─────────────────────────────────────────────
function AddHunterModal({ onClose, onCreated, toast }) {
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
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">Add New Hunter</h2>
            <p className="text-xs text-gray-500 mt-0.5">Hunter ID will be auto-assigned (e.g. HNT-025)</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
          {/* Name */}
          <Field label="Full Name" required>
            <input
              id="hunter-name"
              type="text"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className={inputCls}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </Field>

          {/* Region + City */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Region" required>
              <select
                id="hunter-region"
                value={form.region}
                onChange={(e) => set('region', e.target.value)}
                className={inputCls}
              >
                <option value="">Select region</option>
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              {errors.region && <p className="text-xs text-red-500 mt-1">{errors.region}</p>}
            </Field>

            <Field label="Primary City" required>
              <select
                id="hunter-city"
                value={form.primary_city}
                onChange={(e) => set('primary_city', e.target.value)}
                className={inputCls}
              >
                <option value="">Select city</option>
                {PRIMARY_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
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
              />
            </Field>
          </div>

          {/* Info banner */}
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800 space-y-0.5">
            <p>✅ <strong>Availability</strong> will be set to <em>Available</em> by default</p>
            <p>✅ <strong>Manager</strong> will be linked to your account automatically</p>
            <p>✅ <strong>Current leads</strong> will start at 0</p>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            onClick={handleSubmit}
            className="px-5 py-2 text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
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
export default function Hunters({ toast }) {
  const [hunters, setHunters] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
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
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold text-txt">Hunters</h1>
          <p className="text-[13px] text-txt-muted mt-0.5">
            Sales representatives — capacity, performance, and territory overview
          </p>
        </div>
        <button
          id="add-hunter-btn"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600
                     text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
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
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {hunters.map((h) => {
            const util = Math.round(((h.current_load ?? 0) / (h.capacity || 1)) * 100)
            const utilColor = util >= 90 ? '#ef4444' : util >= 70 ? '#f59e0b' : '#10b981'
            const initials = h.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()

            return (
              <div
                key={h.hunter_id}
                className="bg-surface border border-border rounded-lg p-5 shadow-card cursor-pointer
                           transition-all duration-150 hover:border-gold hover:-translate-y-0.5"
                onClick={() => nav(`/hunters/${h.hunter_id}`)}
              >
                {/* Top row */}
                <div className="flex justify-between items-start mb-3">
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-[17px] font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #D4AF37, #B8860B)' }}
                  >
                    {initials}
                  </div>
                  <Badge value={h.status} />
                </div>

                <div className="text-[15px] font-semibold mb-0.5">{h.name}</div>
                <div className="text-xs text-txt-muted flex items-center gap-1 mb-3">
                  <MapPin size={12} /> {h.assigned_area || h.primary_city}
                </div>

                {/* Stats */}
                <div className="flex gap-4 mb-3 flex-wrap">
                  <div className="text-[11px] text-txt-muted">
                    <span className="font-bold text-sm text-success block">{h.converted_leads ?? 0}</span>
                    Conversions
                  </div>
                  <div className="text-[11px] text-txt-muted">
                    <span className="font-bold text-sm text-gold block">{h.conversion_rate ?? 0}%</span>
                    Conv. Rate
                  </div>
                  <div className="text-[11px] text-txt-muted">
                    <span className="font-bold text-sm text-info block">{formatINRLakhs(h.total_order_value ?? 0)}</span>
                    Revenue
                  </div>
                </div>

                {/* Capacity bar */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1 text-txt-muted">
                    <span className="font-semibold">Capacity Utilization</span>
                    <span className="font-bold" style={{ color: utilColor }}>
                      {h.current_load}/{h.capacity} — {util}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{ width: `${Math.min(util, 100)}%`, background: utilColor }}
                    />
                  </div>
                </div>

                {/* CTA */}
                <div className="mt-3.5 pt-3 border-t border-border">
                  <Link
                    to={`/hunters/${h.hunter_id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs text-info font-semibold flex items-center gap-1 hover:underline"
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
        />
      )}
    </div>
  )
}

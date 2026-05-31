import { useState, useEffect } from 'react'
import { X, MapPin, Loader2, Navigation, Map } from 'lucide-react'
import { createLead, getLeadFormOptions, getTerritories } from '../api'
import MapPickerModal from './MapPickerModal'
import { toast } from 'react-hot-toast'

export default function AddLeadModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    party_name: '',
    source: '',
    customer_type: '',
    city: '',
    priority: 'MEDIUM',
    interest_category: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    area: '',
    state: '',
    gst_number: '',
    lat: '',
    lng: '',
  })

  const [isMapOpen, setIsMapOpen] = useState(false)
  const [geocoding, setGeocoding] = useState(false)

  const [options, setOptions] = useState({
    sources: [],
    customer_types: [],
    priorities: [],
    cities: [],
    interest_categories: [],
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [loadingOptions, setLoadingOptions] = useState(true)
  const [citySuggestions, setCitySuggestions] = useState([])

  useEffect(() => {
    if (isOpen) {
      loadFormOptions()
    }
  }, [isOpen])

  const loadFormOptions = async () => {
    try {
      setLoadingOptions(true)
      const [data, territories] = await Promise.all([getLeadFormOptions(), getTerritories()])
      setOptions(data)
      const cities = [...new Set(territories.map(t => t.city).filter(Boolean))].sort()
      setCitySuggestions(cities)
    } catch (err) {
      console.error('Failed to load form options:', err)
      setError('Failed to load form options')
    } finally {
      setLoadingOptions(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const payload = { ...formData }
      // Convert lat/lng to float if present
      if (payload.lat && payload.lng) {
        payload.lat = parseFloat(payload.lat)
        payload.lng = parseFloat(payload.lng)
      } else {
        payload.lat = null
        payload.lng = null
      }

      const result = await createLead(payload)
      onSuccess(result)
      
      setFormData({
        party_name: '',
        source: '',
        customer_type: '',
        city: '',
        priority: 'MEDIUM',
        interest_category: '',
        contact_person: '',
        phone: '',
        email: '',
        address: '',
        area: '',
        state: '',
        gst_number: '',
        lat: '',
        lng: '',
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create lead')
    } finally {
      setLoading(false)
    }
  }

  const autoLocate = async () => {
    const q = [formData.address, formData.area, formData.city, formData.state].filter(Boolean).join(', ')
    if (!q) {
      toast.error('Please enter at least a City or Address to auto-locate')
      return
    }

    setGeocoding(true)
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`)
      const data = await res.json()
      if (data && data.length > 0) {
        setFormData(prev => ({
          ...prev,
          lat: data[0].lat,
          lng: data[0].lon
        }))
        toast.success('Location found successfully!')
      } else {
        toast.error('Could not find location. Please try manually picking on the map.')
      }
    } catch (err) {
      toast.error('Failed to auto-locate. Try again.')
    } finally {
      setGeocoding(false)
    }
  }

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-900">Add New Lead</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="p-6 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}

            {loadingOptions ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="animate-spin text-amber-500" size={32} />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Business Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="party_name"
                      value={formData.party_name}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Enter business name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Source <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="source"
                      value={formData.source}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    >
                      <option value="">Select source</option>
                      {options.sources.map(s => (
                        <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Customer Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="customer_type"
                      value={formData.customer_type}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    >
                      <option value="">Select type</option>
                      {options.customer_types.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      required
                      list="city-suggestions"
                      autoComplete="off"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Type or select a city…"
                    />
                    <datalist id="city-suggestions">
                      {citySuggestions.map(c => <option key={c} value={c} />)}
                    </datalist>
                    {formData.city && !citySuggestions.some(c => c.toLowerCase() === formData.city.toLowerCase()) && (
                      <p className="text-xs text-amber-600 mt-1">✦ New city — a territory will be auto-created</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    >
                      {options.priorities.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Interest Category
                    </label>
                    <input
                      type="text"
                      name="interest_category"
                      value={formData.interest_category}
                      onChange={handleChange}
                      list="interest-categories"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="e.g., Gold Jewelry, Diamond Rings"
                    />
                    <datalist id="interest-categories">
                      {options.interest_categories.map(ic => (
                        <option key={ic} value={ic} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-6">
                  <h3 className="text-sm font-semibold text-gray-900 mb-4">Contact Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Person
                      </label>
                      <input
                        type="text"
                        name="contact_person"
                        value={formData.contact_person}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="Contact name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="+91 XXXXX XXXXX"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="email@example.com"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Address
                      </label>
                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="Street address"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Area
                      </label>
                      <input
                        type="text"
                        name="area"
                        value={formData.area}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="Area/Locality"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="State"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        GST Number
                      </label>
                      <input
                        type="text"
                        name="gst_number"
                        value={formData.gst_number}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                        placeholder="GST Number"
                      />
                    </div>
                    
                    {/* ── Location Section ── */}
                    <div className="col-span-2 mt-4 pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-md font-semibold text-gray-800">Map Location</h3>
                        <div className="flex gap-2">
                          <button 
                            type="button" 
                            onClick={autoLocate} 
                            disabled={geocoding}
                            className="text-xs flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors"
                          >
                            {geocoding ? <Loader2 size={14} className="animate-spin" /> : <Navigation size={14} />}
                            Auto-Locate via Address
                          </button>
                          <button 
                            type="button" 
                            onClick={() => setIsMapOpen(true)}
                            className="text-xs flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-md transition-colors"
                          >
                            <Map size={14} />
                            Pick on Map
                          </button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Latitude</label>
                          <input type="number" step="any" name="lat" value={formData.lat} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent" placeholder="e.g. 19.0760" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1">Longitude</label>
                          <input type="number" step="any" name="lng" value={formData.lng} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent" placeholder="e.g. 72.8777" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 bg-gray-50 gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || loadingOptions}
              className="px-4 py-2 text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Create Lead
            </button>
          </div>
        </form>
      </div>
      </div>

      {/* Map Picker Modal */}
      <MapPickerModal 
        isOpen={isMapOpen} 
        onClose={() => setIsMapOpen(false)} 
        initialLat={formData.lat}
        initialLng={formData.lng}
        onConfirm={(lat, lng) => {
          setFormData(prev => ({ ...prev, lat, lng }))
          setIsMapOpen(false)
        }}
      />

      {/* Datalist for Interest Category */}
      <datalist id="interest-categories">
        {options.interest_categories.map(cat => (
          <option key={cat} value={cat} />
        ))}
      </datalist>
    </>
  )   
}

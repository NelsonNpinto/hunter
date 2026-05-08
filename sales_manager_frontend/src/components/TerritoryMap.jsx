import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
import { getTerritoriesMapData, quickAssignHunter } from '../api'
import Spinner from './Spinner'

// ── Fix Leaflet default icon issue ────────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

// ── Icon factory ──────────────────────────────────────────────────────────────
function makePinIcon(label, fill, size = 36) {
  const h = Math.round(size * 1.38)
  return L.divIcon({
    html: `<svg width="${size}" height="${h}" viewBox="0 0 36 50" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 1C8.6 1 1 8.6 1 18c0 13.5 17 31 17 31S35 31.5 35 18C35 8.6 27.4 1 18 1z"
            fill="${fill}" stroke="rgba(255,255,255,0.9)" stroke-width="2"/>
      <circle cx="18" cy="18" r="10" fill="rgba(0,0,0,0.12)"/>
      <text x="18" y="23" text-anchor="middle" dominant-baseline="middle"
            fill="#fff" font-size="13" font-weight="700"
            font-family="Inter,system-ui,sans-serif">${label}</text>
    </svg>`,
    className: '',
    iconSize: [size, h],
    iconAnchor: [size / 2, h],
    popupAnchor: [0, -h + 6],
  })
}

function makeHunterIcon(size = 34) {
  return L.divIcon({
    html: `<svg width="${size}" height="${size}" viewBox="0 0 34 34" xmlns="http://www.w3.org/2000/svg">
      <circle cx="17" cy="17" r="15" fill="#7c3aed" stroke="rgba(255,255,255,0.9)" stroke-width="2.5"/>
      <circle cx="17" cy="17" r="13" fill="rgba(0,0,0,0.08)"/>
      <text x="17" y="22" text-anchor="middle" fill="#fff" font-size="13" font-weight="700"
            font-family="Inter,system-ui,sans-serif">H</text>
    </svg>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 6)],
  })
}

// Pre-built icons (module-level, created once)
const LEAD_ICONS = {
  green: makePinIcon('L', '#059669'),
  amber: makePinIcon('L', '#d97706'),
  red:   makePinIcon('L', '#dc2626'),
  grey:  makePinIcon('L', '#a3a3a3'),
}
const STORE_ICONS = {
  green: makePinIcon('S', '#0f766e'),
  amber: makePinIcon('S', '#b45309'),
  red:   makePinIcon('S', '#b91c1c'),
  grey:  makePinIcon('S', '#4b5563'),
}
const HUNTER_ICON = makeHunterIcon()

const REGION_COLORS = {
  WEST: '#6366f1', NORTH: '#0ea5e9', SOUTH: '#10b981', EAST: '#f59e0b',
}

// ── Nearest-neighbor route algorithm ─────────────────────────────────────────
function nearestNeighbor(start, pts) {
  const rem = [...pts]
  const route = []
  let cur = start
  while (rem.length) {
    let best = 0, bestD = Infinity
    rem.forEach((p, i) => {
      const d = Math.hypot(p.lat - cur[0], p.lng - cur[1])
      if (d < bestD) { bestD = d; best = i }
    })
    route.push(rem[best])
    cur = [rem[best].lat, rem[best].lng]
    rem.splice(best, 1)
  }
  return route
}

// ── Heatmap layer (circle-based, no extra package) ────────────────────────────
function HeatmapLayer({ points, visible }) {
  const map = useMap()
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current) { ref.current.remove(); ref.current = null }
    if (!visible || !points.length) return
    const maxI = Math.max(...points.map(p => p.intensity || 1), 1)
    const circles = points.map(p => {
      const norm = (p.intensity || 1) / maxI
      return L.circle([p.lat, p.lng], {
        radius: 18000 + norm * 38000,
        color: 'transparent',
        fillColor: norm > 0.65 ? '#dc2626' : norm > 0.3 ? '#f59e0b' : '#3b82f6',
        fillOpacity: 0.07 + norm * 0.22,
        interactive: false,
      })
    })
    ref.current = L.layerGroup(circles).addTo(map)
    return () => { if (ref.current) { ref.current.remove(); ref.current = null } }
  }, [map, points, visible])

  return null
}

// ── Route layer ───────────────────────────────────────────────────────────────
function RouteLayer({ hunter, allPoints, visible }) {
  const map = useMap()
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current) { ref.current.remove(); ref.current = null }
    if (!visible || !hunter || !hunter.lat || !hunter.lng) return

    const assigned = allPoints.filter(
      p => p.lat && p.lng && p.assigned_hunter_id === hunter.hunter_id
    )
    if (!assigned.length) return

    const startPt = [hunter.lat, hunter.lng]
    const route = nearestNeighbor(startPt, assigned)
    const coords = [startPt, ...route.map(p => [p.lat, p.lng])]

    const polyline = L.polyline(coords, {
      color: '#7c3aed', weight: 3, opacity: 0.85, dashArray: '10 6',
    })

    const numMarkers = route.map((p, i) =>
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({
          html: `<div style="width:22px;height:22px;border-radius:50%;background:#7c3aed;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff;box-shadow:0 2px 6px rgba(0,0,0,.3)">${i + 1}</div>`,
          className: '',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
        zIndexOffset: 500,
      }).bindTooltip(`${i + 1}. ${p.party_name}`, { direction: 'top', offset: [0, -12] })
    )

    // Start marker (hunter)
    const startMarker = L.circleMarker(startPt, {
      radius: 10, color: '#7c3aed', fillColor: '#7c3aed', fillOpacity: 0.3, weight: 3,
    }).bindTooltip(`Start: ${hunter.name}`, { direction: 'top' })

    ref.current = L.layerGroup([polyline, startMarker, ...numMarkers]).addTo(map)
    return () => { if (ref.current) { ref.current.remove(); ref.current = null } }
  }, [map, hunter, allPoints, visible])

  return null
}

// ── Popups ───────────────────────────────────────────────────────────────────
const STAGE_COLOR = {
  CONVERTED: '#059669', NEGOTIATION: '#d97706', QUALIFIED: '#ca8a04',
  NEW: '#3b82f6', LOST: '#c8c8c8', CONTACTED: '#7c3aed',
}

function LeadPopup({ lead, hunters, onReload, toast }) {
  const [assigning, setAssigning] = useState(false)
  const [hunterId, setHunterId] = useState(lead.assigned_hunter_id || '')
  const [saving, setSaving] = useState(false)

  const canSave = hunterId !== (lead.assigned_hunter_id || '')

  const save = async () => {
    setSaving(true)
    try {
      await quickAssignHunter({ party_id: lead.party_id, hunter_id: hunterId || null })
      toast?.('Hunter assigned successfully')
      onReload?.()
      setAssigning(false)
    } catch { toast?.('Failed to assign hunter', 'error') }
    finally { setSaving(false) }
  }

  const sc = STAGE_COLOR[lead.stage] || '#a3a3a3'

  return (
    <div style={{ minWidth: 240, fontFamily: 'Inter,system-ui,sans-serif', fontSize: 13 }}>
      <div style={{ fontWeight: 700, fontSize: 16, color: '#111827', marginBottom: 3 }}>
        {lead.party_name}
      </div>
      <div style={{ fontSize: 12, color: '#a3a3a3', marginBottom: 12 }}>
        {[lead.city, lead.area].filter(Boolean).join(' · ')}
      </div>

      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10, marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 24, marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Stage</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: sc }}>{lead.stage || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Priority</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>{lead.priority || '—'}</div>
          </div>
          {lead.visits_this_week > 0 && (
            <div>
              <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Visits 7d</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#059669' }}>{lead.visits_this_week}</div>
            </div>
          )}
        </div>
        <div>
          <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Hunter</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{lead.hunter_name || 'Unassigned'}</div>
        </div>
        {lead.interest_category && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Category</div>
            <div style={{ fontSize: 12, color: '#374151' }}>{lead.interest_category}</div>
          </div>
        )}
      </div>

      {assigning && (
        <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>Assign Hunter</div>
          <select
            value={hunterId}
            onChange={e => setHunterId(e.target.value)}
            style={{ width: '100%', padding: '7px 8px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8, outline: 'none' }}
          >
            <option value="">— Unassigned —</option>
            {hunters.map(h => (
              <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
            ))}
          </select>
          {canSave && (
            <button
              onClick={save}
              disabled={saving}
              style={{ width: '100%', padding: '8px', fontSize: 12, fontWeight: 700, background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 6, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}
            >
              {saving ? 'Saving…' : 'Confirm Assignment'}
            </button>
          )}
        </div>
      )}

      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Link
          to={`/leads/${lead.party_id}`}
          style={{ fontSize: 12, color: '#2563eb', fontWeight: 600, textDecoration: 'none', flex: 1 }}
        >
          View lead →
        </Link>
        <button
          onClick={() => setAssigning(v => !v)}
          style={{
            padding: '6px 12px', fontSize: 12, fontWeight: 700, borderRadius: 6, border: 'none', cursor: 'pointer',
            background: assigning ? '#f3f4f6' : '#7c3aed',
            color: assigning ? '#374151' : '#fff',
            transition: 'all .15s',
          }}
        >
          {assigning ? '✕ Cancel' : 'Assign Hunter'}
        </button>
      </div>
    </div>
  )
}

function HunterPopup({ hunter, allPoints }) {
  const leadCount = allPoints.filter(p => p.assigned_hunter_id === hunter.hunter_id).length
  const avail = hunter.availability_status
  const availColor = { ON_FIELD: '#059669', AVAILABLE: '#2563eb', BUSY: '#d97706', OFF: '#c8c8c8' }[avail] || '#a3a3a3'

  return (
    <div style={{ minWidth: 210, fontFamily: 'Inter,system-ui,sans-serif', fontSize: 13 }}>
      <div style={{ fontWeight: 700, fontSize: 16, color: '#111827', marginBottom: 14 }}>{hunter.name}</div>

      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10, marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 24, marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>City</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{hunter.primary_city || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Status</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: availColor }}>{avail || (hunter.status ? 'ACTIVE' : 'INACTIVE')}</div>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 3 }}>Leads</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#7c3aed', lineHeight: 1 }}>{leadCount}</div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10 }}>
        <Link
          to={`/hunters/${hunter.hunter_id}`}
          style={{ fontSize: 12, color: '#7c3aed', fontWeight: 600, textDecoration: 'none' }}
        >
          View hunter →
        </Link>
      </div>
    </div>
  )
}

function StorePopup({ store, hunters, onReload, toast }) {
  const [hunterId, setHunterId] = useState(store.assigned_hunter_id || '')
  const [saving, setSaving] = useState(false)
  const canSave = hunterId !== (store.assigned_hunter_id || '')

  const save = async () => {
    setSaving(true)
    try {
      await quickAssignHunter({ party_id: store.party_id, hunter_id: hunterId || null })
      toast?.('Hunter assigned')
      onReload?.()
    } catch { toast?.('Failed', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div style={{ minWidth: 230, fontFamily: 'Inter,system-ui,sans-serif', fontSize: 13 }}>
      <div style={{ fontWeight: 700, fontSize: 16, color: '#111827', marginBottom: 3 }}>{store.party_name}</div>
      <div style={{ fontSize: 12, color: '#a3a3a3', marginBottom: 12 }}>{[store.city, store.area].filter(Boolean).join(' · ')}</div>

      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10, marginBottom: 10 }}>
        {[
          { label: 'Territory', value: store.territory_name || '—' },
          { label: 'Region', value: store.region || '—' },
          { label: 'Visits (7d)', value: store.visits_this_week || 0 },
        ].map(row => (
          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
            <span style={{ color: '#a3a3a3' }}>{row.label}:</span>
            <span style={{ fontWeight: 600, color: '#374151' }}>{row.value}</span>
          </div>
        ))}
      </div>

      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 10 }}>
        <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>Assigned Hunter</div>
        <select
          value={hunterId}
          onChange={e => setHunterId(e.target.value)}
          style={{ width: '100%', padding: '7px 8px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db', marginBottom: 8 }}
        >
          <option value="">— Unassigned —</option>
          {hunters.map(h => <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>)}
        </select>
        {canSave && (
          <button
            onClick={save}
            disabled={saving}
            style={{ width: '100%', padding: '8px', fontSize: 12, fontWeight: 700, background: '#ef9121', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}
          >
            {saving ? 'Saving…' : 'Assign Hunter'}
          </button>
        )}
      </div>
    </div>
  )
}

// ── Cluster icons ─────────────────────────────────────────────────────────────
const makeCluster = (from, to) => cluster => {
  const count = cluster.getChildCount()
  return L.divIcon({
    html: `<div style="background:linear-gradient(135deg,${from},${to});color:#fff;border-radius:50%;width:38px;height:38px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.25)">${count}</div>`,
    className: '',
    iconSize: [38, 38],
  })
}

const LEAD_CLUSTER_FN  = makeCluster('#059669', '#10b981')
const STORE_CLUSTER_FN = makeCluster('#0f766e', '#14b8a6')

// ── Layer config ──────────────────────────────────────────────────────────────
const LAYER_CONFIG = [
  { key: 'territories', label: 'Territories', color: '#ef9121', dotColor: '#ef9121' },
  { key: 'stores',      label: 'Stores',      color: '#0f766e', dotColor: '#14b8a6' },
  { key: 'leads',       label: 'Leads',        color: '#059669', dotColor: '#10b981' },
  { key: 'hunters',     label: 'Hunters',      color: '#7c3aed', dotColor: '#7c3aed' },
  { key: 'heatmap',     label: 'Heatmap',      color: '#ef4444', dotColor: '#ef4444' },
  { key: 'routes',      label: 'Routes',       color: '#3b82f6', dotColor: '#3b82f6' },
]

const LEGEND_DOTS = [
  { color: '#ef9121', label: 'Territories' },
  { color: '#14b8a6', label: 'Stores' },
  { color: '#10b981', label: 'Leads' },
  { color: '#7c3aed', label: 'Hunters' },
]

// ── Main Component ────────────────────────────────────────────────────────────
export default function TerritoryMap({ toast, onBack }) {
  const [mapData, setMapData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [layers, setLayers] = useState({
    territories: true, stores: true, leads: true,
    hunters: true, heatmap: false, routes: false,
  })
  const [filters, setFilters] = useState({ region: '', city: '', hunter: '', status: '' })
  const [routeHunter, setRouteHunter] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const data = await getTerritoriesMapData()
      setMapData(data)
    } catch { toast?.('Failed to load map data', 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const toggleLayer = key => setLayers(prev => ({ ...prev, [key]: !prev[key] }))
  const setFilter   = (key, val) => setFilters(prev => ({ ...prev, [key]: val }))
  const clearFilters = () => setFilters({ region: '', city: '', hunter: '', status: '' })

  if (loading) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
      <Spinner />
    </div>
  )
  if (!mapData) return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#a3a3a3' }}>
      No map data available.
    </div>
  )

  // ── Apply filters ──
  const filterParty = p => {
    if (filters.region && p.region !== filters.region) return false
    if (filters.city   && p.city   !== filters.city)   return false
    if (filters.hunter && p.assigned_hunter_id !== filters.hunter) return false
    return true
  }

  const stores      = (mapData.stores      || []).filter(s => filterParty(s) && (!filters.status || s.status === filters.status))
  const leads       = (mapData.leads       || []).filter(l => filterParty(l))
  const hunters     = (mapData.hunters     || []).filter(h => !filters.region || h.region === filters.region)
  const territories = (mapData.territories || []).filter(t => !filters.region || t.region === filters.region)

  const allPoints   = [...stores, ...leads]
  const heatPoints  = allPoints.map(p => ({ lat: p.lat, lng: p.lng, intensity: (p.visits_this_week || 0) + 1 }))
  const missingCoords = mapData.missing_coords || []
  const activeRouteHunter = routeHunter ? mapData.hunters?.find(h => h.hunter_id === routeHunter) : null
  const filtersActive = Object.values(filters).some(Boolean)

  // ── Filter dropdown options ──
  const filterOptions = [
    {
      key: 'region', placeholder: 'All Regions',
      options: (mapData.filters?.regions || []).map(r => ({ value: r, label: r })),
    },
    {
      key: 'city', placeholder: 'All Cities',
      options: (mapData.filters?.cities || []).map(c => ({ value: c, label: c })),
    },
    {
      key: 'hunter', placeholder: 'All Hunters',
      options: (mapData.filters?.hunters || []).map(h => ({ value: h.hunter_id, label: h.name })),
    },
    {
      key: 'status', placeholder: 'All Statuses',
      options: [{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }],
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#fff', overflow: 'hidden' }}>

      {/* ── Header ────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '13px 20px', borderBottom: '1px solid #e5e7eb',
        background: '#fff', flexShrink: 0, gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {onBack && (
            <button
              onClick={onBack}
              style={{
                padding: '6px 12px', fontSize: 12, fontWeight: 600,
                background: '#f9fafb', border: '1px solid #e5e7eb',
                borderRadius: 8, cursor: 'pointer', color: '#374151',
                display: 'flex', alignItems: 'center', gap: 5,
              }}
            >
              ← List
            </button>
          )}
          <h1 style={{ fontSize: 21, fontWeight: 800, color: '#111827', margin: 0 }}>Territory Map</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          {LEGEND_DOTS.map(d => (
            <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#a3a3a3' }}>
              <div style={{ width: 9, height: 9, borderRadius: '50%', background: d.color }} />
              {d.label}
            </div>
          ))}
          {missingCoords.length > 0 && (
            <button style={{
              padding: '6px 13px', fontSize: 12, fontWeight: 700,
              background: '#fef3c7', color: '#92400e',
              border: '1px solid #fbbf24', borderRadius: 8, cursor: 'default',
              display: 'flex', alignItems: 'center', gap: 5,
            }}>
              ⊕ Auto-Locate {missingCoords.length} pins
            </button>
          )}
        </div>
      </div>

      {/* ── Toolbar ───────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
        padding: '10px 20px', borderBottom: '1px solid #e5e7eb',
        background: '#f9fafb', flexShrink: 0,
      }}>
        {/* Layer toggle pills */}
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {LAYER_CONFIG.map(btn => (
            <button
              key={btn.key}
              onClick={() => toggleLayer(btn.key)}
              style={{
                padding: '5px 13px', fontSize: 11, fontWeight: 600,
                borderRadius: 20,
                border: `1.5px solid ${layers[btn.key] ? btn.color : '#d1d5db'}`,
                background: layers[btn.key] ? `${btn.color}15` : 'transparent',
                color: layers[btn.key] ? btn.color : '#c8c8c8',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                transition: 'all .15s',
              }}
            >
              <div style={{
                width: 7, height: 7, borderRadius: '50%',
                background: layers[btn.key] ? btn.dotColor : '#d1d5db',
              }} />
              {btn.label}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 22, background: '#e5e7eb', flexShrink: 0 }} />

        {/* Filter dropdowns */}
        {filterOptions.map(f => (
          <select
            key={f.key}
            value={filters[f.key]}
            onChange={e => setFilter(f.key, e.target.value)}
            style={{
              padding: '6px 10px', fontSize: 12, borderRadius: 8, outline: 'none', cursor: 'pointer',
              border: `1.5px solid ${filters[f.key] ? '#3b82f6' : '#d1d5db'}`,
              background: '#fff',
              color: filters[f.key] ? '#1d4ed8' : '#a3a3a3',
              fontWeight: filters[f.key] ? 600 : 400,
            }}
          >
            <option value="">{f.placeholder}</option>
            {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}

        {/* Route hunter selector */}
        {layers.routes && (
          <select
            value={routeHunter}
            onChange={e => setRouteHunter(e.target.value)}
            style={{
              padding: '6px 10px', fontSize: 12, borderRadius: 8, outline: 'none', cursor: 'pointer',
              border: '1.5px solid #7c3aed', background: '#f5f3ff',
              color: '#7c3aed', fontWeight: 600,
            }}
          >
            <option value="">Select Hunter for Route</option>
            {(mapData.hunters || []).map(h => (
              <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
            ))}
          </select>
        )}

        {filtersActive && (
          <button
            onClick={clearFilters}
            style={{ fontSize: 11, color: '#a3a3a3', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
          >
            Clear filters
          </button>
        )}

        {/* Stats summary */}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 14, fontSize: 12, color: '#a3a3a3', alignItems: 'center' }}>
          <span><strong style={{ color: '#ef9121' }}>{territories.length}</strong> territories</span>
          <span><strong style={{ color: '#0f766e' }}>{stores.length}</strong> stores</span>
          <span><strong style={{ color: '#059669' }}>{leads.length}</strong> leads</span>
          <span><strong style={{ color: '#7c3aed' }}>{hunters.length}</strong> hunters</span>
        </div>
      </div>

      {/* ── Map ───────────────────────────────────────────────────── */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
        <MapContainer
          center={[20.5937, 78.9629]}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Heatmap overlay */}
          <HeatmapLayer points={heatPoints} visible={layers.heatmap} />

          {/* Route overlay */}
          <RouteLayer hunter={activeRouteHunter} allPoints={allPoints} visible={layers.routes} />

          {/* Territory boundaries */}
          {layers.territories && territories.map(t => t.boundary && (
            <Polygon
              key={t.territory_id}
              positions={t.boundary}
              pathOptions={{
                color: REGION_COLORS[t.region] || '#a3a3a3',
                weight: 2,
                fillOpacity: 0.07,
                dashArray: '6 4',
              }}
            >
              <Popup>
                <div style={{ minWidth: 200, fontFamily: 'Inter,system-ui,sans-serif' }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#111827', marginBottom: 3 }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: '#a3a3a3', marginBottom: 10 }}>{t.city} · {t.region}</div>
                  <div style={{ display: 'flex', gap: 20 }}>
                    {[
                      { label: 'Stores', value: t.total_stores, color: '#0f766e' },
                      { label: 'Unassigned', value: t.unassigned, color: '#ef4444' },
                      { label: 'Visits 7d', value: t.visits_this_week, color: '#059669' },
                    ].map(s => (
                      <div key={s.label} style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 800, fontSize: 16, color: s.color }}>{s.value}</div>
                        <div style={{ fontSize: 10, color: '#c8c8c8', textTransform: 'uppercase', letterSpacing: '.04em' }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </Popup>
            </Polygon>
          ))}

          {/* Store markers */}
          {layers.stores && (
            <MarkerClusterGroup
              chunkedLoading maxClusterRadius={50} showCoverageOnHover={false}
              iconCreateFunction={STORE_CLUSTER_FN}
            >
              {stores.map(s => (
                <Marker key={`s-${s.party_id}`} position={[s.lat, s.lng]} icon={STORE_ICONS[s.color] || STORE_ICONS.grey}>
                  <Popup maxWidth={280}>
                    <StorePopup store={s} hunters={mapData.filters?.hunters || []} onReload={load} toast={toast} />
                  </Popup>
                </Marker>
              ))}
            </MarkerClusterGroup>
          )}

          {/* Lead markers */}
          {layers.leads && (
            <MarkerClusterGroup
              chunkedLoading maxClusterRadius={50} showCoverageOnHover={false}
              iconCreateFunction={LEAD_CLUSTER_FN}
            >
              {leads.map(l => (
                <Marker key={`l-${l.party_id}`} position={[l.lat, l.lng]} icon={LEAD_ICONS[l.color] || LEAD_ICONS.grey}>
                  <Popup maxWidth={280}>
                    <LeadPopup lead={l} hunters={mapData.filters?.hunters || []} onReload={load} toast={toast} />
                  </Popup>
                </Marker>
              ))}
            </MarkerClusterGroup>
          )}

          {/* Hunter markers */}
          {layers.hunters && hunters.filter(h => h.lat && h.lng).map(h => (
            <Marker key={`h-${h.hunter_id}`} position={[h.lat, h.lng]} icon={HUNTER_ICON}>
              <Popup maxWidth={250}>
                <HunterPopup hunter={h} allPoints={allPoints} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* ── Missing Coords Panel ──────────────────────────────────── */}
      {missingCoords.length > 0 && (
        <div style={{
          borderTop: '1px solid #fde68a', background: '#fffbeb',
          padding: '12px 20px', flexShrink: 0, maxHeight: 200, overflowY: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 15 }}>⚡</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#92400e' }}>
                {missingCoords.length} entities without coordinates
              </span>
            </div>
            <span style={{ fontSize: 11, color: '#b45309' }}>
              Click "Place" to set location by clicking on the map
            </span>
          </div>

          <div style={{ display: 'grid', gap: 6 }}>
            {missingCoords.map(m => (
              <div key={m.party_id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '8px 12px', background: '#fff', borderRadius: 8,
                border: '1px solid #fde68a',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%',
                    background: m.party_type === 'LEAD' ? '#059669' : '#0f766e',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, color: '#fff',
                  }}>
                    {m.party_type === 'LEAD' ? 'L' : 'S'}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>{m.party_name}</span>
                  {m.city && <span style={{ fontSize: 11, color: '#a3a3a3' }}>({m.city})</span>}
                </div>
                <button style={{
                  padding: '5px 11px', fontSize: 11, fontWeight: 600,
                  background: '#fff', border: '1px solid #d97706',
                  color: '#d97706', borderRadius: 6, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  ⊕ Place
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

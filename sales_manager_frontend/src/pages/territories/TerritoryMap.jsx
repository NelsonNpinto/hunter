import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin, Store, Users, Eye, EyeOff, Flame, Route, Filter,
  ChevronDown, Loader2, X, UserCheck, Crosshair, Globe, MousePointerClick,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import client from '../../api/client';
import { useToast } from '../../components/common/Toast';
import { SkeletonBlock } from '../../components/common/Skeleton';

// ─── Fix default Leaflet marker icons ───────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ─── Custom icon factory ────────────────────────────────────────────────────
const svgIcon = (color, glyph = '') =>
  L.divIcon({
    className: '',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -34],
    html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.27 21.73 0 14 0z" fill="${color}"/>
      <circle cx="14" cy="13" r="7" fill="white" fill-opacity="0.9"/>
      <text x="14" y="17" text-anchor="middle" font-size="10" font-weight="bold" fill="${color}">${glyph}</text>
    </svg>`,
  });

const ICONS = {
  territory: svgIcon('#B8860B', 'T'),
  store:     svgIcon('#2563EB', 'S'),
  storeUnassigned: svgIcon('#9CA3AF', '?'),
  lead:      svgIcon('#059669', 'L'),
  leadHot:   svgIcon('#DC2626', 'L'),
  hunter:    svgIcon('#7C3AED', 'H'),
};

// ─── Stage/priority color helpers ──────────────────────────────────────────
const STAGE_COLORS = {
  CONVERTED: '#059669', NEGOTIATION: '#B8860B', PROPOSAL_SENT: '#2563EB',
  MEETING_SCHEDULED: '#7C3AED', CONTACTED: '#06B6D4', ASSIGNED: '#6366F1',
  UNASSIGNED: '#9CA3AF', LOST: '#DC2626',
};
const storeIcon = (s) => s.assigned_hunter_id ? ICONS.store : ICONS.storeUnassigned;
const leadIcon  = (l) => l.priority === 'HOT' ? ICONS.leadHot : ICONS.lead;

// ─── Heatmap layer (loaded dynamically) ─────────────────────────────────────
function HeatLayer({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points?.length) return;
    import('leaflet.heat').then(() => {
      const data = points.map(p => [p.lat, p.lng, 0.6]);
      const heat = L.heatLayer(data, { radius: 25, blur: 15, maxZoom: 17, gradient: { 0.2: '#ffffb2', 0.5: '#fd8d3c', 0.8: '#e31a1c' } });
      heat.addTo(map);
      return () => map.removeLayer(heat);
    });
  }, [map, points]);
  return null;
}

// ─── Cluster helper ─────────────────────────────────────────────────────────
function MarkerClusterLayer({ children }) {
  const map = useMap();
  const groupRef = useRef(null);
  useEffect(() => {
    import('leaflet.markercluster').then(() => {
      import('leaflet.markercluster/dist/MarkerCluster.css');
      import('leaflet.markercluster/dist/MarkerCluster.Default.css');
      // cluster is handled by Leaflet, but react-leaflet doesn't wrap it natively.
      // For simplicity we render markers directly without clustering.
    });
  }, []);
  return children;
}

// ─── Auto-fit map to bounds ─────────────────────────────────────────────────
function FitBounds({ bounds }) {
  const map = useMap();
  useEffect(() => {
    if (bounds?.length) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }, [map, bounds]);
  return null;
}

// ─── Click-to-place handler ─────────────────────────────────────────────────
const PLACE_ICON = L.divIcon({
  className: '',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  html: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="16" cy="16" r="14" stroke="#B8860B" stroke-width="3" fill="white" fill-opacity="0.85"/>
    <line x1="16" y1="6" x2="16" y2="26" stroke="#B8860B" stroke-width="2"/>
    <line x1="6" y1="16" x2="26" y2="16" stroke="#B8860B" stroke-width="2"/>
  </svg>`,
});

function MapClickHandler({ active, onPlace }) {
  useMapEvents({
    click(e) {
      if (active) onPlace(e.latlng);
    },
  });
  return null;
}

// ─── Main component ─────────────────────────────────────────────────────────
const INDIA_CENTER = [22.5, 78.9];

export default function TerritoryMap() {
  const toast = useToast();

  // Data
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [hunters, setHunters] = useState([]);

  // Layer toggles
  const [show, setShow] = useState({
    territories: true, stores: true, leads: true, hunters: true, heatmap: false, routes: false,
  });
  const toggle = (key) => setShow(s => ({ ...s, [key]: !s[key] }));

  // Filters
  const [filterRegion, setFilterRegion]   = useState('');
  const [filterCity, setFilterCity]       = useState('');
  const [filterHunter, setFilterHunter]   = useState('');
  const [filterStatus, setFilterStatus]   = useState('');

  // Quick-assign
  const [assignTarget, setAssignTarget]     = useState(null); // store or lead object
  const [assignHunter, setAssignHunter]     = useState('');
  const [assignReason, setAssignReason]     = useState('');
  const [assigning, setAssigning]           = useState(false);

  // Route view
  const [routeHunter, setRouteHunter] = useState('');

  // Geocoding
  const [geocoding, setGeocoding] = useState(false);

  // Place-pin mode: { type: 'territory'|'customer'|'lead', id, name }
  const [placeTarget, setPlaceTarget] = useState(null);
  const [placedLatLng, setPlacedLatLng] = useState(null);
  const [saving, setSaving]           = useState(false);

  useEffect(() => { document.title = 'Territory Map — StackLogix Sales Manager'; }, []);

  // Fetch data
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [mapRes, hunterRes] = await Promise.all([
          client.get('/territories/map-data'),
          client.get('/hunters', { params: { limit: 100 } }),
        ]);
        setData(mapRes.data);
        setHunters(Array.isArray(hunterRes.data?.items) ? hunterRes.data.items : []);
      } catch (e) {
        toast('Failed to load map data', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Derived filtered data
  const filtered = useMemo(() => {
    if (!data) return { territories: [], stores: [], leads: [], hunters: [], visit_heatmap: [] };
    let t = data.territories || [];
    let s = data.stores      || [];
    let l = data.leads       || [];
    let h = data.hunters     || [];

    if (filterRegion) {
      const ids = new Set(t.filter(x => x.region === filterRegion).map(x => x.territory_id));
      t = t.filter(x => x.region === filterRegion);
      s = s.filter(x => ids.has(x.territory_id));
      l = l.filter(x => ids.has(x.territory_id));
    }
    if (filterCity) {
      const ids = new Set(t.filter(x => x.city === filterCity).map(x => x.territory_id));
      t = t.filter(x => x.city === filterCity);
      s = s.filter(x => ids.has(x.territory_id));
      l = l.filter(x => ids.has(x.territory_id));
    }
    if (filterHunter) {
      s = s.filter(x => x.assigned_hunter_id === filterHunter);
      l = l.filter(x => x.assigned_hunter_id === filterHunter);
      h = h.filter(x => x.hunter_id === filterHunter);
    }
    if (filterStatus) {
      s = s.filter(x => x.status === filterStatus);
    }

    // Only pins with coords
    t = t.filter(x => x.latitude && x.longitude);
    s = s.filter(x => x.latitude && x.longitude);
    l = l.filter(x => x.latitude && x.longitude);
    h = h.filter(x => x.latitude && x.longitude);

    return { territories: t, stores: s, leads: l, hunters: h, visit_heatmap: data.visit_heatmap || [] };
  }, [data, filterRegion, filterCity, filterHunter, filterStatus]);

  // Compute bounds
  const bounds = useMemo(() => {
    const pts = [];
    filtered.territories.forEach(t => pts.push([t.latitude, t.longitude]));
    filtered.stores.forEach(s => pts.push([s.latitude, s.longitude]));
    filtered.leads.forEach(l => pts.push([l.latitude, l.longitude]));
    return pts.length >= 2 ? pts : null;
  }, [filtered]);

  // Route line for selected hunter
  const routeLine = useMemo(() => {
    if (!routeHunter) return null;
    const points = filtered.stores
      .filter(s => s.assigned_hunter_id === routeHunter && s.latitude && s.longitude)
      .map(s => [s.latitude, s.longitude]);
    return points.length >= 2 ? points : null;
  }, [routeHunter, filtered.stores]);

  // Extract unique values for filters
  const regions  = useMemo(() => [...new Set((data?.territories || []).map(t => t.region).filter(Boolean))].sort(), [data]);
  const cities   = useMemo(() => [...new Set((data?.territories || []).map(t => t.city).filter(Boolean))].sort(), [data]);
  const statuses = useMemo(() => [...new Set((data?.stores || []).map(s => s.status).filter(Boolean))].sort(), [data]);
  const hunterOptions = useMemo(() => hunters.filter(h => h.status !== false).map(h => ({ id: h.hunter_id, name: h.name })), [hunters]);

  // Quick-assign handler
  const handleAssign = async () => {
    if (!assignTarget || !assignHunter) return;
    setAssigning(true);
    try {
      const body = {
        hunter_id: assignHunter,
        role_type: 'PRIMARY',
        reason: assignReason || 'Assigned from Territory Map',
      };
      if (assignTarget._type === 'lead') {
        body.party_id = assignTarget.party_id;
      }
      body.territory_id = assignTarget.territory_id || null;
      await client.post('/assignments/', body);
      toast('Hunter assigned successfully', 'success');
      setAssignTarget(null);
      setAssignHunter('');
      setAssignReason('');
      // Refresh data
      const res = await client.get('/territories/map-data');
      setData(res.data);
    } catch (e) {
      toast(e?.response?.data?.detail || 'Assignment failed', 'error');
    } finally {
      setAssigning(false);
    }
  };

  // ─── Geocode all handler ─────────────────────────────────────────────────
  const handleGeocodeAll = async () => {
    setGeocoding(true);
    try {
      const res = await client.post('/territories/geocode-all');
      const u = res.data.updated;
      toast(`Geocoded ${u.territories} territories, ${u.customers} stores, ${u.leads} leads`, 'success');
      if (res.data.skipped_cities?.length) {
        toast(`Skipped cities: ${res.data.skipped_cities.join(', ')}`, 'warning');
      }
      // Refresh
      const mapRes = await client.get('/territories/map-data');
      setData(mapRes.data);
    } catch (e) {
      toast(e?.response?.data?.detail || 'Geocoding failed', 'error');
    } finally {
      setGeocoding(false);
    }
  };

  // ─── Place-pin save handler ─────────────────────────────────────────────
  const handlePlaceSave = async () => {
    if (!placeTarget || !placedLatLng) return;
    setSaving(true);
    try {
      const endpoint =
        placeTarget.type === 'territory' ? `/territories/${placeTarget.id}/coordinates` :
        placeTarget.type === 'customer'  ? `/territories/customer/${placeTarget.id}/coordinates` :
                                           `/territories/lead/${placeTarget.id}/coordinates`;
      await client.patch(endpoint, { latitude: placedLatLng.lat, longitude: placedLatLng.lng });
      toast(`Location set for ${placeTarget.name}`, 'success');
      setPlaceTarget(null);
      setPlacedLatLng(null);
      const mapRes = await client.get('/territories/map-data');
      setData(mapRes.data);
    } catch (e) {
      toast(e?.response?.data?.detail || 'Failed to save location', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ─── Unlocated entities ──────────────────────────────────────────────────
  const unlocated = useMemo(() => {
    if (!data) return [];
    const items = [];
    (data.territories || []).filter(t => !t.latitude).forEach(t =>
      items.push({ type: 'territory', id: t.territory_id, name: t.name || t.territory_id, city: t.city })
    );
    (data.stores || []).filter(s => !s.latitude).forEach(s =>
      items.push({ type: 'customer', id: s.customer_id, name: s.customer_name || s.customer_id, city: s.city })
    );
    (data.leads || []).filter(l => !l.latitude).forEach(l =>
      items.push({ type: 'lead', id: l.party_id, name: l.party_name || l.party_id, city: l.city })
    );
    return items;
  }, [data]);

  // ─── Select helpers ────────────────────────────────────────────────────────
  const Sel = ({ value, onChange, options, placeholder, className = '' }) => (
    <select value={value} onChange={e => onChange(e.target.value)}
      className={`border border-default rounded px-2 py-1.5 text-xs font-sans text-stone-700 bg-white focus:outline-none focus:border-gold ${className}`}>
      <option value="">{placeholder}</option>
      {options.map(o => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.id || o.value} value={o.id || o.value}>{o.name || o.label}</option>
      )}
    </select>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Territory Map</h1>
        <SkeletonBlock className="h-[calc(100vh-180px)] w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="font-serif font-bold text-3xl text-stone-800">Territory Map</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-sans text-stone-500">
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#B8860B]" /> Territories</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#2563EB]" /> Stores</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#059669]" /> Leads</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#7C3AED]" /> Hunters</span>
          </div>
          {unlocated.length > 0 && (
            <button onClick={handleGeocodeAll} disabled={geocoding}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gold text-white text-xs font-sans font-medium rounded hover:brightness-110 disabled:opacity-50 transition-all">
              {geocoding ? <Loader2 size={12} className="animate-spin" /> : <Globe size={12} />}
              {geocoding ? 'Geocoding…' : `Auto-Locate ${unlocated.length} pins`}
            </button>
          )}
        </div>
      </div>

      {/* Controls bar */}
      <div className="bg-white rounded-lg border border-default shadow-card px-4 py-3 flex flex-wrap gap-3 items-center">
        {/* Layer toggles */}
        <div className="flex items-center gap-1.5">
          {[
            { key: 'territories', label: 'Territories', icon: MapPin, color: '#B8860B' },
            { key: 'stores',      label: 'Stores',      icon: Store,  color: '#2563EB' },
            { key: 'leads',       label: 'Leads',       icon: Users,  color: '#059669' },
            { key: 'hunters',     label: 'Hunters',     icon: UserCheck, color: '#7C3AED' },
            { key: 'heatmap',     label: 'Heatmap',     icon: Flame,  color: '#e31a1c' },
            { key: 'routes',      label: 'Routes',      icon: Route,  color: '#6366F1' },
          ].map(({ key, label, icon: Ic, color }) => (
            <button key={key} onClick={() => toggle(key)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-sans font-medium border transition-all ${
                show[key] ? 'border-stone-300 bg-stone-50 text-stone-800' : 'border-transparent text-stone-400 hover:text-stone-600'
              }`}>
              {show[key] ? <Eye size={12} style={{ color }} /> : <EyeOff size={12} />}
              {label}
            </button>
          ))}
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-stone-200 hidden sm:block" />

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={12} className="text-stone-400" />
          <Sel value={filterRegion} onChange={setFilterRegion} options={regions} placeholder="All Regions" />
          <Sel value={filterCity}   onChange={setFilterCity}   options={cities}  placeholder="All Cities" />
          <Sel value={filterHunter} onChange={setFilterHunter}
            options={hunterOptions.map(h => ({ value: h.id, label: h.name }))} placeholder="All Hunters" />
          <Sel value={filterStatus} onChange={setFilterStatus} options={statuses} placeholder="All Statuses" />
          {(filterRegion || filterCity || filterHunter || filterStatus) && (
            <button onClick={() => { setFilterRegion(''); setFilterCity(''); setFilterHunter(''); setFilterStatus(''); }}
              className="text-xs text-stone-400 hover:text-stone-700 underline">Clear</button>
          )}
        </div>

        {/* Route planner */}
        {show.routes && (
          <>
            <div className="w-px h-6 bg-stone-200 hidden sm:block" />
            <div className="flex items-center gap-2">
              <Route size={12} className="text-indigo-500" />
              <Sel value={routeHunter} onChange={setRouteHunter}
                options={hunterOptions.map(h => ({ value: h.id, label: h.name }))} placeholder="Route for hunter…" />
            </div>
          </>
        )}
      </div>

      {/* Place-pin banner */}
      {placeTarget && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-sans">
            <Crosshair size={16} className="text-amber-600" />
            <span className="text-stone-700">
              <b>Click on the map</b> to set location for <b className="text-amber-700">{placeTarget.name}</b>
              {placeTarget.city && <span className="text-stone-400"> ({placeTarget.city})</span>}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {placedLatLng && (
              <span className="text-xs text-stone-500 font-mono">
                {placedLatLng.lat.toFixed(4)}, {placedLatLng.lng.toFixed(4)}
              </span>
            )}
            {placedLatLng && (
              <button onClick={handlePlaceSave} disabled={saving}
                className="px-3 py-1.5 bg-gold text-white text-xs font-medium rounded hover:brightness-110 disabled:opacity-50">
                {saving ? 'Saving…' : 'Save Location'}
              </button>
            )}
            <button onClick={() => { setPlaceTarget(null); setPlacedLatLng(null); }}
              className="px-2 py-1.5 text-xs text-stone-500 hover:text-stone-700">Cancel</button>
          </div>
        </div>
      )}

      {/* Map */}
      <div className={`rounded-lg border shadow-card overflow-hidden ${placeTarget ? 'border-amber-400 ring-2 ring-amber-200' : 'border-default'}`}
        style={{ height: 'calc(100vh - 260px)', minHeight: 500, cursor: placeTarget ? 'crosshair' : undefined }}>
        <MapContainer center={INDIA_CENTER} zoom={5} scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }} className="z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler active={!!placeTarget} onPlace={(latlng) => setPlacedLatLng(latlng)} />
          {placedLatLng && <Marker position={[placedLatLng.lat, placedLatLng.lng]} icon={PLACE_ICON} />}
          {bounds && <FitBounds bounds={bounds} />}

          {/* Territory pins */}
          {show.territories && filtered.territories.map(t => (
            <Marker key={`t-${t.territory_id}`} position={[t.latitude, t.longitude]} icon={ICONS.territory}>
              <Popup maxWidth={280}>
                <div className="font-sans text-xs space-y-1.5">
                  <p className="font-semibold text-sm text-stone-800">{t.name}</p>
                  <p className="text-stone-500">{t.city} &middot; {t.region}</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t">
                    <span>Stores: <b>{t.total_stores ?? t.customer_count ?? 0}</b></span>
                    <span>Leads: <b>{t.active_lead_count ?? 0}</b></span>
                    <span>Hunter: <b>{t.primary_hunter_name || '—'}</b></span>
                    <span>Status: <b>{t.status || '—'}</b></span>
                  </div>
                  <Link to={`/territories/${t.territory_id}`} className="text-blue-600 hover:underline block pt-1">View detail →</Link>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Store pins */}
          {show.stores && filtered.stores.map(s => (
            <Marker key={`s-${s.customer_id}`} position={[s.latitude, s.longitude]} icon={storeIcon(s)}>
              <Popup maxWidth={300}>
                <div className="font-sans text-xs space-y-1.5">
                  <p className="font-semibold text-sm text-stone-800">{s.customer_name}</p>
                  <p className="text-stone-500">{s.city} &middot; {s.territory_name}</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t">
                    <span>Type: <b>{s.customer_type || '—'}</b></span>
                    <span>Status: <b>{s.status || '—'}</b></span>
                    <span>Hunter: <b>{s.hunter_name || <i className="text-stone-400">Unassigned</i>}</b></span>
                    <span>Stage: <b>{s.stage || '—'}</b></span>
                  </div>
                  <div className="pt-2 border-t flex items-center gap-2 flex-wrap">
                    <Link to={`/customers/${s.customer_id}`} className="text-blue-600 hover:underline">View store →</Link>
                    <button onClick={() => { setAssignTarget({ ...s, _type: 'store' }); setAssignHunter(s.assigned_hunter_id || ''); }}
                      className="px-2 py-1 rounded bg-indigo-600 text-white text-[10px] font-medium hover:bg-indigo-700 transition-colors">
                      Assign Hunter
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Lead pins */}
          {show.leads && filtered.leads.map(l => (
            <Marker key={`l-${l.party_id}`} position={[l.latitude, l.longitude]} icon={leadIcon(l)}>
              <Popup maxWidth={280}>
                <div className="font-sans text-xs space-y-1.5">
                  <p className="font-semibold text-sm text-stone-800">{l.party_name}</p>
                  <p className="text-stone-500">{l.city}</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t">
                    <span>Stage: <b className="uppercase">{l.stage}</b></span>
                    <span>Priority: <b>{l.priority || '—'}</b></span>
                    <span>Hunter: <b>{l.hunter_name || <i className="text-stone-400">None</i>}</b></span>
                  </div>
                  <div className="pt-2 border-t flex items-center gap-2">
                    <Link to={`/leads/${l.party_id}`} className="text-blue-600 hover:underline">View lead →</Link>
                    <button onClick={() => { setAssignTarget({ ...l, _type: 'lead' }); setAssignHunter(l.assigned_hunter_id || ''); }}
                      className="px-2 py-1 rounded bg-indigo-600 text-white text-[10px] font-medium hover:bg-indigo-700 transition-colors">
                      Assign Hunter
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Hunter pins */}
          {show.hunters && filtered.hunters.map(h => (
            <Marker key={`h-${h.hunter_id}`} position={[h.latitude, h.longitude]} icon={ICONS.hunter}>
              <Popup maxWidth={240}>
                <div className="font-sans text-xs space-y-1.5">
                  <p className="font-semibold text-sm text-stone-800">{h.name}</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t">
                    <span>City: <b>{h.primary_city || '—'}</b></span>
                    <span>Status: <b>{h.availability_status || '—'}</b></span>
                    <span>Leads: <b>{h.current_lead_count ?? 0}</b></span>
                  </div>
                  <Link to={`/hunters/${h.hunter_id}`} className="text-blue-600 hover:underline block pt-1">View hunter →</Link>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Heatmap layer */}
          {show.heatmap && filtered.visit_heatmap?.length > 0 && (
            <HeatLayer points={filtered.visit_heatmap} />
          )}

          {/* Route polyline */}
          {show.routes && routeLine && (
            <Polyline positions={routeLine} pathOptions={{ color: '#6366F1', weight: 3, dashArray: '8 4', opacity: 0.8 }} />
          )}
        </MapContainer>
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap gap-4 text-xs font-sans text-stone-500">
        <span><b className="text-stone-700">{filtered.territories.length}</b> territories on map</span>
        <span><b className="text-stone-700">{filtered.stores.length}</b> stores</span>
        <span><b className="text-stone-700">{filtered.leads.length}</b> leads</span>
        <span><b className="text-stone-700">{filtered.hunters.length}</b> hunters</span>
        {data?.visit_heatmap?.length > 0 && (
          <span><b className="text-stone-700">{data.visit_heatmap.length}</b> visit points (90d)</span>
        )}
      </div>

      {/* Unlocated entities panel */}
      {unlocated.length > 0 && (
        <div className="bg-white rounded-lg border border-default shadow-card">
          <div className="px-4 py-3 border-b border-default flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MousePointerClick size={14} className="text-amber-600" />
              <span className="text-sm font-sans font-semibold text-stone-700">
                {unlocated.length} entities without coordinates
              </span>
            </div>
            <span className="text-[10px] text-stone-400 font-sans">Click "Place" to set location by clicking on the map</span>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-stone-100">
            {unlocated.slice(0, 50).map((item) => (
              <div key={`${item.type}-${item.id}`}
                className="px-4 py-2 flex items-center justify-between text-xs font-sans hover:bg-surface-muted/50">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white ${
                    item.type === 'territory' ? 'bg-[#B8860B]' : item.type === 'customer' ? 'bg-[#2563EB]' : 'bg-[#059669]'
                  }`}>
                    {item.type === 'territory' ? 'T' : item.type === 'customer' ? 'S' : 'L'}
                  </span>
                  <span className="text-stone-700 truncate">{item.name}</span>
                  {item.city && <span className="text-stone-400 shrink-0">({item.city})</span>}
                </div>
                <button onClick={() => { setPlaceTarget(item); setPlacedLatLng(null); }}
                  className="shrink-0 px-2 py-1 text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100 transition-colors">
                  <Crosshair size={10} className="inline mr-1" />Place
                </button>
              </div>
            ))}
          </div>
          {unlocated.length > 50 && (
            <div className="px-4 py-2 text-xs text-stone-400 border-t border-default">
              + {unlocated.length - 50} more. Use "Auto-Locate" to geocode from city names first.
            </div>
          )}
        </div>
      )}

      {/* Quick-assign modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={() => setAssignTarget(null)} />
          <div className="relative bg-white rounded-lg shadow-elevated w-full max-w-md z-10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-default">
              <h3 className="font-serif font-semibold text-base text-stone-800">Assign Hunter</h3>
              <button onClick={() => setAssignTarget(null)} className="p-1 rounded text-stone-400 hover:text-stone-700"><X size={16} /></button>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div className="bg-surface-muted rounded p-3 text-xs font-sans space-y-1">
                <p className="font-semibold text-stone-700">{assignTarget.customer_name || assignTarget.party_name}</p>
                <p className="text-stone-500">{assignTarget.city} &middot; {assignTarget.territory_name || assignTarget.territory_id}</p>
                <p className="text-stone-400">Current: {assignTarget.hunter_name || 'Unassigned'}</p>
              </div>

              <div>
                <label className="block text-[10px] font-sans font-semibold uppercase tracking-widest text-stone-400 mb-1">Hunter</label>
                <select value={assignHunter} onChange={e => setAssignHunter(e.target.value)}
                  className="w-full border border-default rounded px-3 py-2 text-sm font-sans text-stone-700 bg-white focus:outline-none focus:border-gold">
                  <option value="">Select hunter…</option>
                  {hunterOptions.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-sans font-semibold uppercase tracking-widest text-stone-400 mb-1">Reason</label>
                <input type="text" value={assignReason} onChange={e => setAssignReason(e.target.value)}
                  placeholder="e.g. Closer to store, workload balancing…"
                  className="w-full border border-default rounded px-3 py-2 text-sm font-sans text-stone-700 bg-white focus:outline-none focus:border-gold" />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-default flex justify-end gap-2">
              <button onClick={() => setAssignTarget(null)} className="px-4 py-2 text-sm text-stone-500 hover:text-stone-700">Cancel</button>
              <button onClick={handleAssign} disabled={!assignHunter || assigning}
                className="px-4 py-2 bg-gold text-white text-sm font-medium rounded hover:brightness-110 disabled:opacity-50 transition-all">
                {assigning ? 'Assigning…' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

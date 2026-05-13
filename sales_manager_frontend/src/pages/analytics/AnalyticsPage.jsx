import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp, ShoppingCart, Users, Building2, Package, MapPin } from 'lucide-react'
import { fetchFilterRegions, fetchFilterHunters, fetchFilterTerritories } from '../../api/analytics.api'
import LeadsAnalytics from './LeadsAnalytics'
import OrdersAnalytics from './OrdersAnalytics'
import HuntersAnalytics from './HuntersAnalytics'
import CustomersAnalytics from './CustomersAnalytics'
import ProductsAnalytics from './ProductsAnalytics'
import TerritoriesAnalytics from './TerritoriesAnalytics'

const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

const APPLE_BLUE = '#ef9121'
const APPLE_BLUE_HOVER = '#db8310'
const PARCHMENT = '#f5f5f7'
const INK = '#1d1d1f'
const INK_MUTED = '#7a7a7a'
const HAIRLINE = '#e0e0e0'

const TABS = [
  { key: 'leads',       label: 'Leads',       icon: TrendingUp   },
  { key: 'orders',      label: 'Orders',       icon: ShoppingCart },
  { key: 'hunters',     label: 'Hunters',      icon: Users        },
  { key: 'customers',   label: 'Customers',    icon: Building2    },
  { key: 'products',    label: 'Products',     icon: Package      },
  { key: 'territories', label: 'Territories',  icon: MapPin       },
]

const TAB_COMPONENTS = {
  leads:       LeadsAnalytics,
  orders:      OrdersAnalytics,
  hunters:     HuntersAnalytics,
  customers:   CustomersAnalytics,
  products:    ProductsAnalytics,
  territories: TerritoriesAnalytics,
}

const PRESETS = [
  { label: '7D',  days: 7   },
  { label: '30D', days: 30  },
  { label: '90D', days: 90  },
  { label: '1Y',  days: 365 },
]

function toISO(d) { return d.toISOString().slice(0, 10) }

function defaultRange() {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 30)
  return { from: toISO(from), to: toISO(to) }
}

export default function AnalyticsPage() {
  const [activeTab,    setActiveTab]    = useState('leads')
  const [dateRange,    setDateRange]    = useState(defaultRange)
  const [activePreset, setActivePreset] = useState('30D')
  const [customMode,   setCustomMode]   = useState(false)
  const [region,       setRegion]       = useState('')
  const [hunterId,     setHunterId]     = useState('')
  const [territoryId,  setTerritoryId]  = useState('')

  useEffect(() => { document.title = 'Analytics — StackLogix' }, [])

  const { data: regions = [] } = useQuery({
    queryKey: ['filter-regions'],
    queryFn:  fetchFilterRegions,
    staleTime: 10 * 60 * 1000,
  })
  const { data: territories = [] } = useQuery({
    queryKey: ['filter-territories', region],
    queryFn:  () => fetchFilterTerritories(region ? { region } : undefined),
    staleTime: 5 * 60 * 1000,
  })
  const { data: hunters = [] } = useQuery({
    queryKey: ['filter-hunters', region, territoryId],
    queryFn:  () => fetchFilterHunters(
      (region || territoryId) ? { region: region || undefined, territory_id: territoryId || undefined } : undefined
    ),
    staleTime: 5 * 60 * 1000,
  })

  function handleRegionChange(val) {
    setRegion(val)
    setTerritoryId('')
    setHunterId('')
  }
  function handleTerritoryChange(val) {
    setTerritoryId(val)
    setHunterId('')
  }

  const filters = useMemo(() => ({
    from_date:    dateRange.from,
    to_date:      dateRange.to,
    region:       region       || undefined,
    hunter_id:    hunterId     || undefined,
    territory_id: territoryId  || undefined,
  }), [dateRange, region, hunterId, territoryId])

  function applyPreset(preset) {
    setCustomMode(false)
    setActivePreset(preset.label)
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - preset.days)
    setDateRange({ from: toISO(from), to: toISO(to) })
  }

  const TabComponent = TAB_COMPONENTS[activeTab]

  return (
    <div className="min-h-screen" style={{ background: PARCHMENT }}>
      <div className="px-8 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-[40px] font-semibold tracking-[0px] leading-[1.1] flex items-center gap-3 m-0" style={{ ...sfProDisplay, color: INK }}>
              <TrendingUp size={36} strokeWidth={1.5} style={{ color: APPLE_BLUE }} /> Analytics
            </h1>
            <p className="text-[17px] tracking-[-0.374px] mt-3 leading-[1.47]" style={{ ...sfProText, color: INK_MUTED }}>Sales performance insights across all domains</p>
          </div>

          {/* Date range controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => applyPreset(preset)}
                className="px-4 py-2 text-[14px] font-semibold rounded-full transition-all tracking-[-0.224px] active:scale-95"
                style={{
                  ...sfProText,
                  background: !customMode && activePreset === preset.label ? APPLE_BLUE : 'white',
                  color: !customMode && activePreset === preset.label ? 'white' : INK,
                  border: `1px solid ${!customMode && activePreset === preset.label ? APPLE_BLUE : HAIRLINE}`,
                }}
                onMouseEnter={(e) => {
                  if (!customMode && activePreset === preset.label) e.target.style.background = APPLE_BLUE_HOVER
                }}
                onMouseLeave={(e) => {
                  if (!customMode && activePreset === preset.label) e.target.style.background = APPLE_BLUE
                }}
              >
                {preset.label}
              </button>
            ))}
            <button
              onClick={() => setCustomMode(true)}
              className="px-4 py-2 text-[14px] font-semibold rounded-full transition-all tracking-[-0.224px] active:scale-95"
              style={{
                ...sfProText,
                background: customMode ? APPLE_BLUE : 'white',
                color: customMode ? 'white' : INK,
                border: `1px solid ${customMode ? APPLE_BLUE : HAIRLINE}`,
              }}
              onMouseEnter={(e) => {
                if (customMode) e.target.style.background = APPLE_BLUE_HOVER
              }}
              onMouseLeave={(e) => {
                if (customMode) e.target.style.background = APPLE_BLUE
              }}
            >
              Custom
            </button>
            {customMode && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => setDateRange((r) => ({ ...r, from: e.target.value }))}
                  className="text-[14px] rounded-[11px] px-3 py-2 tracking-[-0.224px]"
                  style={{ ...sfProText, border: `1px solid ${HAIRLINE}`, color: INK }}
                />
                <span className="text-[14px] tracking-[-0.224px]" style={{ color: INK_MUTED }}>to</span>
                <input
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => setDateRange((r) => ({ ...r, to: e.target.value }))}
                  className="text-[14px] rounded-[11px] px-3 py-2 tracking-[-0.224px]"
                  style={{ ...sfProText, border: `1px solid ${HAIRLINE}`, color: INK }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 mb-6 overflow-x-auto bg-white rounded-[18px] p-1.5" style={{ border: `1px solid ${HAIRLINE}` }}>
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className="px-4 py-2.5 text-[14px] transition-all flex items-center justify-center gap-2 whitespace-nowrap rounded-[11px] font-semibold tracking-[-0.224px] active:scale-95"
                style={{
                  ...sfProText,
                  background: active ? APPLE_BLUE : 'transparent',
                  color: active ? 'white' : INK_MUTED,
                }}
                onMouseEnter={(e) => {
                  if (active) e.target.style.background = APPLE_BLUE_HOVER
                }}
                onMouseLeave={(e) => {
                  if (active) e.target.style.background = APPLE_BLUE
                }}
              >
                <Icon size={16} strokeWidth={1.5} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Global filter bar — cascading Region → Territory → Hunter */}
        <div className="flex items-center gap-4 mb-6 flex-wrap bg-white rounded-[18px] px-6 py-4" style={{ border: `1px solid ${HAIRLINE}` }}>
          <div className="flex items-center gap-3">
            <label className="text-[14px] font-semibold tracking-[-0.224px]" style={{ ...sfProText, color: INK }}>Region</label>
            <select
              value={region}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="text-[14px] rounded-[11px] px-3 py-2 bg-white min-w-[160px] tracking-[-0.224px]"
              style={{ ...sfProText, border: `1px solid ${HAIRLINE}`, color: INK }}
            >
              <option value="">All Regions</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-[14px] font-semibold tracking-[-0.224px]" style={{ ...sfProText, color: INK }}>Territory</label>
            <select
              value={territoryId}
              onChange={(e) => handleTerritoryChange(e.target.value)}
              className="text-[14px] rounded-[11px] px-3 py-2 bg-white min-w-[180px] tracking-[-0.224px]"
              style={{ ...sfProText, border: `1px solid ${HAIRLINE}`, color: INK }}
            >
              <option value="">All Territories</option>
              {territories.map((t) => (
                <option key={t.territory_id} value={t.territory_id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-[14px] font-semibold tracking-[-0.224px]" style={{ ...sfProText, color: INK }}>Hunter</label>
            <select
              value={hunterId}
              onChange={(e) => setHunterId(e.target.value)}
              className="text-[14px] rounded-[11px] px-3 py-2 bg-white min-w-[180px] tracking-[-0.224px]"
              style={{ ...sfProText, border: `1px solid ${HAIRLINE}`, color: INK }}
            >
              <option value="">All Hunters</option>
              {hunters.map((h) => (
                <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
              ))}
            </select>
          </div>
          {(region || hunterId || territoryId) && (
            <button
              onClick={() => { setRegion(''); setHunterId(''); setTerritoryId('') }}
              className="text-[14px] font-semibold tracking-[-0.224px] transition-colors active:scale-95"
              style={{ color: APPLE_BLUE }}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Active tab content */}
        {TabComponent && <TabComponent filters={filters} />}
      </div>
    </div>
  )
}

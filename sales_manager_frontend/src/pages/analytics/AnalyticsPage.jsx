import { useState, useMemo, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp, ShoppingCart, Users, Building2, Package, MapPin } from 'lucide-react'
import { fetchFilterHunters, fetchFilterTerritories } from '../../api/analytics.api'
import LeadsAnalytics from './LeadsAnalytics'
import OrdersAnalytics from './OrdersAnalytics'
import HuntersAnalytics from './HuntersAnalytics'
import CustomersAnalytics from './CustomersAnalytics'
import ProductsAnalytics from './ProductsAnalytics'
import TerritoriesAnalytics from './TerritoriesAnalytics'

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
  const [hunterId,     setHunterId]     = useState('')
  const [territoryId,  setTerritoryId]  = useState('')

  useEffect(() => { document.title = 'Analytics — StackLogix' }, [])

  const { data: hunters = [] } = useQuery({
    queryKey: ['filter-hunters'],
    queryFn:  fetchFilterHunters,
    staleTime: 10 * 60 * 1000,
  })
  const { data: territories = [] } = useQuery({
    queryKey: ['filter-territories'],
    queryFn:  fetchFilterTerritories,
    staleTime: 10 * 60 * 1000,
  })

  const filters = useMemo(() => ({
    from_date:    dateRange.from,
    to_date:      dateRange.to,
    hunter_id:    hunterId    || undefined,
    territory_id: territoryId || undefined,
  }), [dateRange, hunterId, territoryId])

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
    <div className="p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-5 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <TrendingUp size={20} className="text-amber-500" /> Analytics
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Sales performance insights across all domains</p>
        </div>

        {/* Date range controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                !customMode && activePreset === preset.label
                  ? 'bg-amber-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <button
            onClick={() => setCustomMode(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              customMode ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Custom
          </button>
          {customMode && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange((r) => ({ ...r, from: e.target.value }))}
                className="text-xs border border-gray-300 rounded-lg px-2 py-1.5"
              />
              <span className="text-gray-400 text-xs">to</span>
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange((r) => ({ ...r, to: e.target.value }))}
                className="text-xs border border-gray-300 rounded-lg px-2 py-1.5"
              />
            </div>
          )}
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-0 border-b border-gray-200 mb-4 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 text-sm transition-colors -mb-px flex items-center gap-2 whitespace-nowrap ${
                active
                  ? 'border-b-2 border-amber-500 text-amber-600 font-semibold'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Global filter bar */}
      <div className="flex items-center gap-4 mb-5 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Hunter</label>
          <select
            value={hunterId}
            onChange={(e) => setHunterId(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white min-w-[150px]"
          >
            <option value="">All Hunters</option>
            {hunters.map((h) => (
              <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Territory</label>
          <select
            value={territoryId}
            onChange={(e) => setTerritoryId(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white min-w-[150px]"
          >
            <option value="">All Territories</option>
            {territories.map((t) => (
              <option key={t.territory_id} value={t.territory_id}>{t.name}</option>
            ))}
          </select>
        </div>
        {(hunterId || territoryId) && (
          <button
            onClick={() => { setHunterId(''); setTerritoryId('') }}
            className="text-xs text-amber-600 hover:text-amber-700 font-medium underline underline-offset-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Active tab content */}
      {TabComponent && <TabComponent filters={filters} />}
    </div>
  )
}

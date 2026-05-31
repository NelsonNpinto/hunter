import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, GitBranch, Users, Package, Calendar, Filter, X, Download, Loader2 } from 'lucide-react'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { fetchFilterRegions, fetchFilterHunters, fetchFilterTerritories } from '../../api/analytics.api'
import OverviewTab from './OverviewTab'
import PipelineTab from './PipelineTab'
import TeamTab from './TeamTab'
import ProductsInventoryTab from './ProductsInventoryTab'

const TABS = [
  { key: 'overview',  label: 'Overview',          icon: BarChart3 },
  { key: 'pipeline',  label: 'Sales Pipeline',    icon: GitBranch },
  { key: 'team',      label: 'Team Performance',  icon: Users     },
  { key: 'products',  label: 'Products & Inventory', icon: Package },
]

const TAB_COMPONENTS = {
  overview: OverviewTab,
  pipeline: PipelineTab,
  team:     TeamTab,
  products: ProductsInventoryTab,
}

const PRESETS = [
  { label: '7D',  days: 7   },
  { label: '30D', days: 30  },
  { label: '90D', days: 90  },
  { label: '1Y',  days: 365 },
  { label: 'All', days: 3650 },
]

function toISO(d) { return d.toISOString().slice(0, 10) }

function defaultRange() {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 30)
  return { from: toISO(from), to: toISO(to) }
}

export default function AnalyticsPage() {
  const [activeTab,    setActiveTab]    = useState('overview')
  const [dateRange,    setDateRange]    = useState(defaultRange)
  const [activePreset, setActivePreset] = useState('30D')
  const [customMode,   setCustomMode]   = useState(false)
  const [region,       setRegion]       = useState('')
  const [hunterId,     setHunterId]     = useState('')
  const [territoryId,  setTerritoryId]  = useState('')
  const [exporting,    setExporting]    = useState(false)
  const contentRef = useRef(null)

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

  function handleRegionChange(val) { setRegion(val); setTerritoryId(''); setHunterId('') }
  function handleTerritoryChange(val) { setTerritoryId(val); setHunterId('') }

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
  const hasFilters = region || hunterId || territoryId

  const exportPDF = async () => {
    if (!contentRef.current || exporting) return
    setExporting(true)
    try {
      const el = contentRef.current
      const canvas = await html2canvas(el, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#f8fafc',
        logging: false,
      })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      const pw = pdf.internal.pageSize.getWidth()
      const ph = pdf.internal.pageSize.getHeight()
      const margin = 10
      const usableW = pw - margin * 2
      const usableH = ph - margin * 2
      const imgH = (canvas.height * usableW) / canvas.width

      // Header
      pdf.setFillColor(15, 23, 42)
      pdf.rect(0, 0, pw, 12, 'F')
      pdf.setTextColor(255, 255, 255)
      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'bold')
      pdf.text('StackLogix Analytics Report', margin, 8)
      const tabLabel = TABS.find(t => t.key === activeTab)?.label || activeTab
      const filterParts = [
        `Tab: ${tabLabel}`,
        `Period: ${dateRange.from} → ${dateRange.to}`,
        region && `Region: ${region}`,
        territoryId && `Territory filtered`,
        hunterId && `Hunter filtered`,
      ].filter(Boolean)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(7)
      pdf.text(filterParts.join('  |  '), margin, 11.2)

      const contentStartY = 15
      const availH = ph - contentStartY - margin
      let remaining = imgH
      let srcY = 0

      while (remaining > 0) {
        const sliceH = Math.min(remaining, availH)
        const sliceCanvas = document.createElement('canvas')
        sliceCanvas.width = canvas.width
        sliceCanvas.height = (sliceH / usableW) * canvas.width
        const ctx = sliceCanvas.getContext('2d')
        ctx.drawImage(canvas, 0, srcY * (canvas.height / imgH), canvas.width, sliceCanvas.height, 0, 0, canvas.width, sliceCanvas.height)
        const sliceData = sliceCanvas.toDataURL('image/png')
        if (srcY > 0) pdf.addPage()
        const drawY = srcY === 0 ? contentStartY : margin
        pdf.addImage(sliceData, 'PNG', margin, drawY, usableW, sliceH)
        srcY += sliceH
        remaining -= sliceH
      }

      const ts = new Date().toISOString().slice(0, 10)
      pdf.save(`analytics-${activeTab}-${ts}.pdf`)
    } catch (e) {
      console.error('PDF export failed', e)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/80">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-5 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Analytics
            </h1>
            <p className="text-sm text-slate-500 mt-1">Business intelligence & performance metrics</p>
          </div>
          <button
            onClick={exportPDF}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
          >
            {exporting
              ? <><Loader2 size={14} className="animate-spin" /> Exporting…</>
              : <><Download size={14} /> Export PDF</>
            }
          </button>

          {/* Date presets */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <Calendar size={16} className="text-slate-400 mr-1" />
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                  !customMode && activePreset === preset.label
                    ? 'bg-amber-500 text-white shadow-sm shadow-amber-200'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              onClick={() => setCustomMode(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                customMode
                  ? 'bg-amber-500 text-white shadow-sm shadow-amber-200'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              Custom
            </button>
            {customMode && (
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="date" value={dateRange.from}
                  onChange={(e) => setDateRange((r) => ({ ...r, from: e.target.value }))}
                  className="text-xs rounded-md px-2 py-1.5 border border-slate-200 text-slate-700 focus:ring-1 focus:ring-amber-300 outline-none"
                />
                <span className="text-xs text-slate-400">–</span>
                <input
                  type="date" value={dateRange.to}
                  onChange={(e) => setDateRange((r) => ({ ...r, to: e.target.value }))}
                  className="text-xs rounded-md px-2 py-1.5 border border-slate-200 text-slate-700 focus:ring-1 focus:ring-amber-300 outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-0.5 mb-4 bg-white rounded-xl p-1 border border-slate-200/80 shadow-sm w-fit">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 text-sm transition-all flex items-center gap-2 whitespace-nowrap rounded-lg font-medium ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon size={15} strokeWidth={2} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Filter size={14} />
            <span className="text-xs font-medium uppercase tracking-wider">Filters</span>
          </div>
          <select
            value={region} onChange={(e) => handleRegionChange(e.target.value)}
            className="text-xs rounded-lg px-3 py-2 bg-white border border-slate-200 text-slate-700 min-w-[140px] focus:ring-1 focus:ring-amber-300 outline-none"
          >
            <option value="">All Regions</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            value={territoryId} onChange={(e) => handleTerritoryChange(e.target.value)}
            className="text-xs rounded-lg px-3 py-2 bg-white border border-slate-200 text-slate-700 min-w-[160px] focus:ring-1 focus:ring-amber-300 outline-none"
          >
            <option value="">All Territories</option>
            {territories.map((t) => <option key={t.territory_id} value={t.territory_id}>{t.name}</option>)}
          </select>
          <select
            value={hunterId} onChange={(e) => setHunterId(e.target.value)}
            className="text-xs rounded-lg px-3 py-2 bg-white border border-slate-200 text-slate-700 min-w-[160px] focus:ring-1 focus:ring-amber-300 outline-none"
          >
            <option value="">All Hunters</option>
            {hunters.map((h) => <option key={h.hunter_id} value={h.hunter_id}>{h.name}</option>)}
          </select>
          {hasFilters && (
            <button
              onClick={() => { setRegion(''); setHunterId(''); setTerritoryId('') }}
              className="flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700 transition-colors"
            >
              <X size={12} /> Clear
            </button>
          )}
        </div>

        {/* Active tab content */}
        <div ref={contentRef}>
          {TabComponent && <TabComponent filters={filters} />}
        </div>
      </div>
    </div>
  )
}

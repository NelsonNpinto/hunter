import client from './client'

const p = (filters) => ({ params: filters })

// ── Filters (cascading) ──────────────────────────────────────────────
export const fetchFilterRegions     = ()  => client.get('/analytics/filters/regions').then(r => r.data)
export const fetchFilterHunters     = (f) => client.get('/analytics/filters/hunters', p(f)).then(r => r.data)
export const fetchFilterTerritories = (f) => client.get('/analytics/filters/territories', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// TAB 1: OVERVIEW
// ═══════════════════════════════════════════════════════════════
export const fetchOverviewKPIs          = (f) => client.get('/analytics/overview/kpis', p(f)).then(r => r.data)
export const fetchOverviewRevenueTrend  = (f) => client.get('/analytics/overview/revenue-trend', p(f)).then(r => r.data)
export const fetchOverviewOrderPipeline = (f) => client.get('/analytics/overview/order-pipeline', p(f)).then(r => r.data)
export const fetchOverviewTopHunters    = (f) => client.get('/analytics/overview/top-hunters', p(f)).then(r => r.data)
export const fetchOverviewRevenueByTerritory = (f) => client.get('/analytics/overview/revenue-by-territory', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// TAB 2: SALES PIPELINE
// ═══════════════════════════════════════════════════════════════
export const fetchPipelineLeadSummary      = (f) => client.get('/analytics/pipeline/lead-summary', p(f)).then(r => r.data)
export const fetchPipelineLeadFunnel       = (f) => client.get('/analytics/pipeline/lead-funnel', p(f)).then(r => r.data)
export const fetchPipelineLeadTrend        = (f) => client.get('/analytics/pipeline/lead-trend', p(f)).then(r => r.data)
export const fetchPipelineLeadAging        = (f) => client.get('/analytics/pipeline/lead-aging', p(f)).then(r => r.data)
export const fetchPipelineLeadSources      = (f) => client.get('/analytics/pipeline/lead-sources', p(f)).then(r => r.data)
export const fetchPipelineOrderSummary     = (f) => client.get('/analytics/pipeline/order-summary', p(f)).then(r => r.data)
export const fetchPipelineApprovalMetrics  = (f) => client.get('/analytics/pipeline/approval-metrics', p(f)).then(r => r.data)
export const fetchPipelineDiscountExceptions = (f) => client.get('/analytics/pipeline/discount-exceptions', p(f)).then(r => r.data)
export const fetchPipelineLostReasons        = (f) => client.get('/analytics/pipeline/lost-reasons', p(f)).then(r => r.data)
export const fetchPipelineRuleEffectiveness  = (f) => client.get('/analytics/pipeline/discount-rule-effectiveness', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// TAB 3: TEAM PERFORMANCE
// ═══════════════════════════════════════════════════════════════
export const fetchTeamKPIs              = (f) => client.get('/analytics/team/kpis', p(f)).then(r => r.data)
export const fetchTeamHunterRankings    = (f) => client.get('/analytics/team/hunter-rankings', p(f)).then(r => r.data)
export const fetchTeamWorkload          = (f) => client.get('/analytics/team/workload', p(f)).then(r => r.data)
export const fetchTeamActivityTrend     = (f) => client.get('/analytics/team/activity-trend', p(f)).then(r => r.data)
export const fetchTeamTerritoryPerf     = (f) => client.get('/analytics/team/territory-performance', p(f)).then(r => r.data)
export const fetchTeamConversionByHunter = (f) => client.get('/analytics/team/conversion-by-hunter', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// TAB 4: PRODUCTS & INVENTORY
// ═══════════════════════════════════════════════════════════════
export const fetchProductsKPIs           = (f) => client.get('/analytics/products/kpis', p(f)).then(r => r.data)
export const fetchProductsTopSelling     = (f) => client.get('/analytics/products/top-selling', p(f)).then(r => r.data)
export const fetchProductsByCategory     = (f) => client.get('/analytics/products/by-category', p(f)).then(r => r.data)
export const fetchProductsCostComposition = (f) => client.get('/analytics/products/cost-composition', p(f)).then(r => r.data)
export const fetchProductsKaratMix       = (f) => client.get('/analytics/products/karat-mix', p(f)).then(r => r.data)
export const fetchProductsInventoryStatus = (f) => client.get('/analytics/products/inventory-status', p(f)).then(r => r.data)
export const fetchProductsSlowMoving     = (f) => client.get('/analytics/products/slow-moving', p(f)).then(r => r.data)

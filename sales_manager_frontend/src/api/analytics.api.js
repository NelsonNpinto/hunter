import client from './client'

const p = (filters) => ({ params: filters })

// ── Filters (cascading) ──────────────────────────────────────────────
export const fetchFilterRegions     = ()  => client.get('/analytics/filters/regions').then(r => r.data)
export const fetchFilterHunters     = (f) => client.get('/analytics/filters/hunters', p(f)).then(r => r.data)
export const fetchFilterTerritories = (f) => client.get('/analytics/filters/territories', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB: LEADS
// ═══════════════════════════════════════════════════════════════
export const fetchLeadsSummary       = (f) => client.get('/analytics/leads/summary',         p(f)).then(r => r.data)
export const fetchLeadsFunnel        = (f) => client.get('/analytics/leads/funnel',          p(f)).then(r => r.data)
export const fetchLeadsAging         = (f) => client.get('/analytics/leads/aging',           p(f)).then(r => r.data)
export const fetchLeadsBySource      = (f) => client.get('/analytics/leads/by-source',       p(f)).then(r => r.data)
export const fetchLeadsTrend         = (f) => client.get('/analytics/leads/trend',           p(f)).then(r => r.data)
export const fetchLeadsStalled       = (f) => client.get('/analytics/leads/stalled',         p(f)).then(r => r.data)
export const fetchLeadsByHunter      = (f) => client.get('/analytics/leads/by-hunter',       p(f)).then(r => r.data)
export const fetchLeadsInterestCats  = (f) => client.get('/analytics/leads/interest-categories', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB: ORDERS
// ═══════════════════════════════════════════════════════════════
export const fetchOrdersSummary        = (f) => client.get('/analytics/orders/summary',           p(f)).then(r => r.data)
export const fetchOrdersTrend          = (f) => client.get('/analytics/orders/trend',             p(f)).then(r => r.data)
export const fetchOrdersByStatus       = (f) => client.get('/analytics/orders/by-status',         p(f)).then(r => r.data)
export const fetchOrdersComposition    = (f) => client.get('/analytics/orders/composition',       p(f)).then(r => r.data)
export const fetchOrdersDiscountLeakage = (f) => client.get('/analytics/orders/discount-leakage', p(f)).then(r => r.data)
export const fetchOrdersTopCustomers   = (f) => client.get('/analytics/orders/top-customers',     p(f)).then(r => r.data)
export const fetchOrdersApprovalTime   = (f) => client.get('/analytics/orders/approval-time',     p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB: HUNTERS
// ═══════════════════════════════════════════════════════════════
export const fetchHuntersSummary       = (f) => client.get('/analytics/hunters/summary',         p(f)).then(r => r.data)
export const fetchHuntersRanking       = (f) => client.get('/analytics/hunters/ranking',         p(f)).then(r => r.data)
export const fetchHuntersWorkload      = (f) => client.get('/analytics/hunters/workload',        p(f)).then(r => r.data)
export const fetchHuntersActivityTrend = (f) => client.get('/analytics/hunters/activity-trend',  p(f)).then(r => r.data)
export const fetchHuntersVisitOutcomes = (f) => client.get('/analytics/hunters/visit-outcomes',  p(f)).then(r => r.data)
export const fetchHunterProfile        = (id) => client.get(`/analytics/hunters/profile/${id}`).then(r => r.data)
export const fetchHuntersAvailability  = (f) => client.get('/analytics/hunters/availability', p(f)).then(r => r.data)
export const fetchHuntersConvByTerr    = (f) => client.get('/analytics/hunters/conversion-by-territory', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB: CUSTOMERS
// ═══════════════════════════════════════════════════════════════
export const fetchCustomersSummary     = (f) => client.get('/analytics/customers/summary',       p(f)).then(r => r.data)
export const fetchCustomersByType      = (f) => client.get('/analytics/customers/by-type',       p(f)).then(r => r.data)
export const fetchCustomersAcquisition = (f) => client.get('/analytics/customers/acquisition',   p(f)).then(r => r.data)
export const fetchCustomersTop10       = (f) => client.get('/analytics/customers/top10',          p(f)).then(r => r.data)
export const fetchCustomersByPriceTier = (f) => client.get('/analytics/customers/by-price-tier', p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB: PRODUCTS
// ═══════════════════════════════════════════════════════════════
export const fetchProductsSummary      = (f) => client.get('/analytics/products/summary',          p(f)).then(r => r.data)
export const fetchProductsTop15        = (f) => client.get('/analytics/products/top15',            p(f)).then(r => r.data)
export const fetchProductsByCategory   = (f) => client.get('/analytics/products/by-category',     p(f)).then(r => r.data)
export const fetchProductsSlowMoving   = (f) => client.get('/analytics/products/slow-moving',     p(f)).then(r => r.data)
export const fetchProductsCostComposition = (f) => client.get('/analytics/products/cost-composition', p(f)).then(r => r.data)
export const fetchProductsKaratTrend   = (f) => client.get('/analytics/products/karat-trend',     p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB: TERRITORIES
// ═══════════════════════════════════════════════════════════════
export const fetchTerritoriesSummary      = (f) => client.get('/analytics/territories/summary',       p(f)).then(r => r.data)
export const fetchTerritoriesRevenue      = (f) => client.get('/analytics/territories/revenue',       p(f)).then(r => r.data)
export const fetchTerritoriesVisitHeatmap = (f) => client.get('/analytics/territories/visit-heatmap', p(f)).then(r => r.data)
export const fetchTerritoriesWorkload     = (f) => client.get('/analytics/territories/workload',      p(f)).then(r => r.data)
export const fetchTerritoriesTrend        = (f) => client.get('/analytics/territories/trend',         p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// LEGACY: BUSINESS OVERVIEW TAB
// ═══════════════════════════════════════════════════════════════
export const fetchBusinessKPIs       = (f) => client.get('/analytics/business/kpis',             p(f)).then(r => r.data)
export const fetchRevenueTrend       = (f) => client.get('/analytics/business/revenue-trend',    p(f)).then(r => r.data)
export const fetchOrderPipeline      = (f) => client.get('/analytics/business/order-pipeline',   p(f)).then(r => r.data)
export const fetchTopPerformers      = (f) => client.get('/analytics/business/top-performers',   p(f)).then(r => r.data)
export const fetchApprovalBottlenecks = (f) => client.get('/analytics/business/approval-bottlenecks', p(f)).then(r => r.data)
export const fetchRevenueByTerritory = (f) => client.get('/analytics/business/revenue-by-territory',  p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// LEGACY: FINANCIAL PERFORMANCE TAB
// ═══════════════════════════════════════════════════════════════
export const fetchMarginAnalysis     = (f) => client.get('/analytics/financial/margin-analysis',   p(f)).then(r => r.data)
export const fetchDiscountImpact     = (f) => client.get('/analytics/financial/discount-impact',   p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// LEGACY: SALES TEAM PERFORMANCE TAB
// ═══════════════════════════════════════════════════════════════
export const fetchSalesTeamKPIs      = (f) => client.get('/analytics/sales-team/kpis',              p(f)).then(r => r.data)
export const fetchHunterRankings     = (f) => client.get('/analytics/sales-team/hunter-rankings',   p(f)).then(r => r.data)
export const fetchHunterWorkload     = (f) => client.get('/analytics/sales-team/hunter-workload',   p(f)).then(r => r.data)
export const fetchActivityMetrics    = (f) => client.get('/analytics/sales-team/activity-metrics',  p(f)).then(r => r.data)
export const fetchConversionFunnel   = (f) => client.get('/analytics/sales-team/conversion-funnel', p(f)).then(r => r.data)
export const fetchTerritoryCoverage  = (f) => client.get('/analytics/sales-team/territory-coverage', p(f)).then(r => r.data)
export const fetchLeadVelocity       = (f) => client.get('/analytics/sales-team/lead-velocity',     p(f)).then(r => r.data)

// ═══════════════════════════════════════════════════════════════
// LEGACY: INVENTORY & OPERATIONS TAB
// ═══════════════════════════════════════════════════════════════
export const fetchInventoryKPIs         = (f) => client.get('/analytics/inventory/kpis',                  p(f)).then(r => r.data)
export const fetchStockAvailability     = (f) => client.get('/analytics/inventory/stock-availability',    p(f)).then(r => r.data)
export const fetchInventoryTurnover     = (f) => client.get('/analytics/inventory/turnover',              p(f)).then(r => r.data)
export const fetchSlowMovingStock       = (f) => client.get('/analytics/inventory/slow-moving',           p(f)).then(r => r.data)
export const fetchManufacturingLeadTime = (f) => client.get('/analytics/inventory/manufacturing-lead-time', p(f)).then(r => r.data)
export const fetchVendorPerformance     = (f) => client.get('/analytics/inventory/vendor-performance',    p(f)).then(r => r.data)
export const fetchProductMix            = (f) => client.get('/analytics/inventory/product-mix',           p(f)).then(r => r.data)

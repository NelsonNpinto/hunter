import { useQuery } from '@tanstack/react-query'
import * as api from '../api/analytics.api'

const STALE_TIME = 5 * 60 * 1000

export function useFilterOptions() {
  const hunters = useQuery({ queryKey: ['filter-hunters'], queryFn: api.fetchFilterHunters, staleTime: 10 * 60 * 1000 })
  const territories = useQuery({ queryKey: ['filter-territories'], queryFn: api.fetchFilterTerritories, staleTime: 10 * 60 * 1000 })
  return { hunters, territories }
}

export function useBusinessOverview(filters) {
  const kpis = useQuery({ queryKey: ['business-kpis', filters], queryFn: () => api.fetchBusinessKPIs(filters), staleTime: STALE_TIME })
  const revenueTrend = useQuery({ queryKey: ['revenue-trend', filters], queryFn: () => api.fetchRevenueTrend(filters), staleTime: STALE_TIME })
  const orderPipeline = useQuery({ queryKey: ['order-pipeline', filters], queryFn: () => api.fetchOrderPipeline(filters), staleTime: STALE_TIME })
  const topPerformers = useQuery({ queryKey: ['top-performers', filters], queryFn: () => api.fetchTopPerformers(filters), staleTime: STALE_TIME })
  const approvalBottlenecks = useQuery({ queryKey: ['approval-bottlenecks', filters], queryFn: () => api.fetchApprovalBottlenecks(filters), staleTime: STALE_TIME })
  const revenueByTerritory = useQuery({ queryKey: ['revenue-by-territory', filters], queryFn: () => api.fetchRevenueByTerritory(filters), staleTime: STALE_TIME })
  return { kpis, revenueTrend, orderPipeline, topPerformers, approvalBottlenecks, revenueByTerritory }
}

export function useFinancialPerformance(filters) {
  const kpis = useQuery({ queryKey: ['financial-kpis', filters], queryFn: () => api.fetchFinancialKPIs(filters), staleTime: STALE_TIME })
  const creditRiskHeatmap = useQuery({ queryKey: ['credit-risk-heatmap', filters], queryFn: () => api.fetchCreditRiskHeatmap(filters), staleTime: STALE_TIME })
  const receivablesAging = useQuery({ queryKey: ['receivables-aging', filters], queryFn: () => api.fetchReceivablesAging(filters), staleTime: STALE_TIME })
  const marginAnalysis = useQuery({ queryKey: ['margin-analysis', filters], queryFn: () => api.fetchMarginAnalysis(filters), staleTime: STALE_TIME })
  const discountImpact = useQuery({ queryKey: ['discount-impact', filters], queryFn: () => api.fetchDiscountImpact(filters), staleTime: STALE_TIME })
  const paymentCollection = useQuery({ queryKey: ['payment-collection', filters], queryFn: () => api.fetchPaymentCollection(filters), staleTime: STALE_TIME })
  const topDebtors = useQuery({ queryKey: ['top-debtors', filters], queryFn: () => api.fetchTopDebtors(filters), staleTime: STALE_TIME })
  return { kpis, creditRiskHeatmap, receivablesAging, marginAnalysis, discountImpact, paymentCollection, topDebtors }
}

export function useSalesTeamPerformance(filters) {
  const kpis = useQuery({ queryKey: ['sales-team-kpis', filters], queryFn: () => api.fetchSalesTeamKPIs(filters), staleTime: STALE_TIME })
  const hunterRankings = useQuery({ queryKey: ['hunter-rankings', filters], queryFn: () => api.fetchHunterRankings(filters), staleTime: STALE_TIME })
  const hunterWorkload = useQuery({ queryKey: ['hunter-workload', filters], queryFn: () => api.fetchHunterWorkload(filters), staleTime: STALE_TIME })
  const activityMetrics = useQuery({ queryKey: ['activity-metrics', filters], queryFn: () => api.fetchActivityMetrics(filters), staleTime: STALE_TIME })
  const conversionFunnel = useQuery({ queryKey: ['conversion-funnel', filters], queryFn: () => api.fetchConversionFunnel(filters), staleTime: STALE_TIME })
  const territoryCoverage = useQuery({ queryKey: ['territory-coverage', filters], queryFn: () => api.fetchTerritoryCoverage(filters), staleTime: STALE_TIME })
  const leadVelocity = useQuery({ queryKey: ['lead-velocity', filters], queryFn: () => api.fetchLeadVelocity(filters), staleTime: STALE_TIME })
  return { kpis, hunterRankings, hunterWorkload, activityMetrics, conversionFunnel, territoryCoverage, leadVelocity }
}

export function useInventoryOperations(filters) {
  const kpis = useQuery({ queryKey: ['inventory-kpis', filters], queryFn: () => api.fetchInventoryKPIs(filters), staleTime: STALE_TIME })
  const stockAvailability = useQuery({ queryKey: ['stock-availability', filters], queryFn: () => api.fetchStockAvailability(filters), staleTime: STALE_TIME })
  const inventoryTurnover = useQuery({ queryKey: ['inventory-turnover', filters], queryFn: () => api.fetchInventoryTurnover(filters), staleTime: STALE_TIME })
  const slowMovingStock = useQuery({ queryKey: ['slow-moving-stock', filters], queryFn: () => api.fetchSlowMovingStock(filters), staleTime: STALE_TIME })
  const manufacturingLeadTime = useQuery({ queryKey: ['manufacturing-lead-time', filters], queryFn: () => api.fetchManufacturingLeadTime(filters), staleTime: STALE_TIME })
  const vendorPerformance = useQuery({ queryKey: ['vendor-performance', filters], queryFn: () => api.fetchVendorPerformance(filters), staleTime: STALE_TIME })
  const productMix = useQuery({ queryKey: ['product-mix', filters], queryFn: () => api.fetchProductMix(filters), staleTime: STALE_TIME })
  return { kpis, stockAvailability, inventoryTurnover, slowMovingStock, manufacturingLeadTime, vendorPerformance, productMix }
}

// ═══════════════════════════════════════════════════════════════
// DOMAIN TAB HOOKS — wired to real V2 backend endpoints
// ═══════════════════════════════════════════════════════════════

export function useLeadsAnalytics(filters) {
  const summary    = useQuery({ queryKey: ['leads-summary',    filters], queryFn: () => api.fetchLeadsSummary(filters),   staleTime: STALE_TIME })
  const funnel     = useQuery({ queryKey: ['leads-funnel',     filters], queryFn: () => api.fetchLeadsFunnel(filters),    staleTime: STALE_TIME })
  const aging      = useQuery({ queryKey: ['leads-aging',      filters], queryFn: () => api.fetchLeadsAging(filters),     staleTime: STALE_TIME })
  const bySource   = useQuery({ queryKey: ['leads-by-source',  filters], queryFn: () => api.fetchLeadsBySource(filters),  staleTime: STALE_TIME })
  const trend      = useQuery({ queryKey: ['leads-trend',      filters], queryFn: () => api.fetchLeadsTrend(filters),     staleTime: STALE_TIME })
  const stalled    = useQuery({ queryKey: ['leads-stalled',    filters], queryFn: () => api.fetchLeadsStalled(filters),   staleTime: STALE_TIME })
  return { summary, funnel, aging, bySource, trend, stalled }
}

export function useOrdersAnalytics(filters) {
  const summary         = useQuery({ queryKey: ['orders-summary',          filters], queryFn: () => api.fetchOrdersSummary(filters),         staleTime: STALE_TIME })
  const trend           = useQuery({ queryKey: ['orders-trend',            filters], queryFn: () => api.fetchOrdersTrend(filters),           staleTime: STALE_TIME })
  const byStatus        = useQuery({ queryKey: ['orders-by-status',        filters], queryFn: () => api.fetchOrdersByStatus(filters),        staleTime: STALE_TIME })
  const composition     = useQuery({ queryKey: ['orders-composition',      filters], queryFn: () => api.fetchOrdersComposition(filters),     staleTime: STALE_TIME })
  const discountLeakage = useQuery({ queryKey: ['orders-discount-leakage', filters], queryFn: () => api.fetchOrdersDiscountLeakage(filters), staleTime: STALE_TIME })
  const paymentRisk     = useQuery({ queryKey: ['orders-payment-risk',     filters], queryFn: () => api.fetchOrdersPaymentRisk(filters),     staleTime: STALE_TIME })
  return { summary, trend, byStatus, composition, discountLeakage, paymentRisk }
}

export function useHuntersAnalytics(filters) {
  const summary       = useQuery({ queryKey: ['hunters-summary',        filters], queryFn: () => api.fetchHuntersSummary(filters),       staleTime: STALE_TIME })
  const ranking       = useQuery({ queryKey: ['hunters-ranking',        filters], queryFn: () => api.fetchHuntersRanking(filters),       staleTime: STALE_TIME })
  const workload      = useQuery({ queryKey: ['hunters-workload',       filters], queryFn: () => api.fetchHuntersWorkload(filters),      staleTime: STALE_TIME })
  const activityTrend = useQuery({ queryKey: ['hunters-activity-trend', filters], queryFn: () => api.fetchHuntersActivityTrend(filters), staleTime: STALE_TIME })
  const visitOutcomes = useQuery({ queryKey: ['hunters-visit-outcomes', filters], queryFn: () => api.fetchHuntersVisitOutcomes(filters), staleTime: STALE_TIME })
  return { summary, ranking, workload, activityTrend, visitOutcomes }
}

export function useHunterProfile(hunterId) {
  return useQuery({
    queryKey: ['hunter-profile', hunterId],
    queryFn:  () => api.fetchHunterProfile(hunterId),
    staleTime: STALE_TIME,
    enabled: Boolean(hunterId),
  })
}

export function useCustomersAnalytics(filters) {
  const summary      = useQuery({ queryKey: ['customers-summary',       filters], queryFn: () => api.fetchCustomersSummary(filters),      staleTime: STALE_TIME })
  const byType       = useQuery({ queryKey: ['customers-by-type',       filters], queryFn: () => api.fetchCustomersByType(filters),       staleTime: STALE_TIME })
  const creditHealth = useQuery({ queryKey: ['customers-credit-health', filters], queryFn: () => api.fetchCustomersCreditHealth(filters), staleTime: STALE_TIME })
  const acquisition  = useQuery({ queryKey: ['customers-acquisition',   filters], queryFn: () => api.fetchCustomersAcquisition(filters),  staleTime: STALE_TIME })
  const top10        = useQuery({ queryKey: ['customers-top10',         filters], queryFn: () => api.fetchCustomersTop10(filters),        staleTime: STALE_TIME })
  const byPriceTier  = useQuery({ queryKey: ['customers-by-price-tier', filters], queryFn: () => api.fetchCustomersByPriceTier(filters),  staleTime: STALE_TIME })
  return { summary, byType, creditHealth, acquisition, top10, byPriceTier }
}

export function useProductsAnalytics(filters) {
  const summary         = useQuery({ queryKey: ['products-summary',          filters], queryFn: () => api.fetchProductsSummary(filters),         staleTime: STALE_TIME })
  const top15           = useQuery({ queryKey: ['products-top15',            filters], queryFn: () => api.fetchProductsTop15(filters),           staleTime: STALE_TIME })
  const byCategory      = useQuery({ queryKey: ['products-by-category',     filters], queryFn: () => api.fetchProductsByCategory(filters),      staleTime: STALE_TIME })
  const slowMoving      = useQuery({ queryKey: ['products-slow-moving',     filters], queryFn: () => api.fetchProductsSlowMoving(filters),      staleTime: STALE_TIME })
  const costComposition = useQuery({ queryKey: ['products-cost-composition', filters], queryFn: () => api.fetchProductsCostComposition(filters), staleTime: STALE_TIME })
  const karatTrend      = useQuery({ queryKey: ['products-karat-trend',     filters], queryFn: () => api.fetchProductsKaratTrend(filters),      staleTime: STALE_TIME })
  return { summary, top15, byCategory, slowMoving, costComposition, karatTrend }
}

export function useTerritoriesAnalytics(filters) {
  const summary      = useQuery({ queryKey: ['territories-summary',       filters], queryFn: () => api.fetchTerritoriesSummary(filters),      staleTime: STALE_TIME })
  const revenue      = useQuery({ queryKey: ['territories-revenue',       filters], queryFn: () => api.fetchTerritoriesRevenue(filters),      staleTime: STALE_TIME })
  const visitHeatmap = useQuery({ queryKey: ['territories-visit-heatmap', filters], queryFn: () => api.fetchTerritoriesVisitHeatmap(filters), staleTime: STALE_TIME })
  const workload     = useQuery({ queryKey: ['territories-workload',      filters], queryFn: () => api.fetchTerritoriesWorkload(filters),     staleTime: STALE_TIME })
  const trend        = useQuery({ queryKey: ['territories-trend',         filters], queryFn: () => api.fetchTerritoriesTrend(filters),        staleTime: STALE_TIME })
  return { summary, revenue, visitHeatmap, workload, trend }
}

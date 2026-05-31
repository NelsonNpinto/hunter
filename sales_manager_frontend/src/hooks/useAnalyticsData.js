import { useQuery } from '@tanstack/react-query'
import * as api from '../api/analytics.api'

const STALE_TIME = 5 * 60 * 1000

// ═══════════════════════════════════════════════════════════════
// TAB 1: OVERVIEW
// ═══════════════════════════════════════════════════════════════
export function useOverview(filters) {
  const kpis = useQuery({ queryKey: ['overview-kpis', filters], queryFn: () => api.fetchOverviewKPIs(filters), staleTime: STALE_TIME })
  const revenueTrend = useQuery({ queryKey: ['overview-revenue-trend', filters], queryFn: () => api.fetchOverviewRevenueTrend(filters), staleTime: STALE_TIME })
  const orderPipeline = useQuery({ queryKey: ['overview-order-pipeline', filters], queryFn: () => api.fetchOverviewOrderPipeline(filters), staleTime: STALE_TIME })
  const topHunters = useQuery({ queryKey: ['overview-top-hunters', filters], queryFn: () => api.fetchOverviewTopHunters(filters), staleTime: STALE_TIME })
  const revenueByTerritory = useQuery({ queryKey: ['overview-revenue-territory', filters], queryFn: () => api.fetchOverviewRevenueByTerritory(filters), staleTime: STALE_TIME })
  return { kpis, revenueTrend, orderPipeline, topHunters, revenueByTerritory }
}

// ═══════════════════════════════════════════════════════════════
// TAB 2: SALES PIPELINE
// ═══════════════════════════════════════════════════════════════
export function usePipeline(filters) {
  const leadSummary = useQuery({ queryKey: ['pipeline-lead-summary', filters], queryFn: () => api.fetchPipelineLeadSummary(filters), staleTime: STALE_TIME })
  const leadFunnel = useQuery({ queryKey: ['pipeline-lead-funnel', filters], queryFn: () => api.fetchPipelineLeadFunnel(filters), staleTime: STALE_TIME })
  const leadTrend = useQuery({ queryKey: ['pipeline-lead-trend', filters], queryFn: () => api.fetchPipelineLeadTrend(filters), staleTime: STALE_TIME })
  const leadAging = useQuery({ queryKey: ['pipeline-lead-aging', filters], queryFn: () => api.fetchPipelineLeadAging(filters), staleTime: STALE_TIME })
  const leadSources = useQuery({ queryKey: ['pipeline-lead-sources', filters], queryFn: () => api.fetchPipelineLeadSources(filters), staleTime: STALE_TIME })
  const orderSummary = useQuery({ queryKey: ['pipeline-order-summary', filters], queryFn: () => api.fetchPipelineOrderSummary(filters), staleTime: STALE_TIME })
  const approvalMetrics = useQuery({ queryKey: ['pipeline-approval-metrics', filters], queryFn: () => api.fetchPipelineApprovalMetrics(filters), staleTime: STALE_TIME })
  const discountExceptions = useQuery({ queryKey: ['pipeline-discount-exceptions', filters], queryFn: () => api.fetchPipelineDiscountExceptions(filters), staleTime: STALE_TIME })
  const lostReasons = useQuery({ queryKey: ['pipeline-lost-reasons', filters], queryFn: () => api.fetchPipelineLostReasons(filters), staleTime: STALE_TIME })
  const ruleEffectiveness = useQuery({ queryKey: ['pipeline-rule-effectiveness', filters], queryFn: () => api.fetchPipelineRuleEffectiveness(filters), staleTime: STALE_TIME })
  return { leadSummary, leadFunnel, leadTrend, leadAging, leadSources, orderSummary, approvalMetrics, discountExceptions, lostReasons, ruleEffectiveness }
}

// ═══════════════════════════════════════════════════════════════
// TAB 3: TEAM PERFORMANCE
// ═══════════════════════════════════════════════════════════════
export function useTeamPerformance(filters) {
  const kpis = useQuery({ queryKey: ['team-kpis', filters], queryFn: () => api.fetchTeamKPIs(filters), staleTime: STALE_TIME })
  const hunterRankings = useQuery({ queryKey: ['team-hunter-rankings', filters], queryFn: () => api.fetchTeamHunterRankings(filters), staleTime: STALE_TIME })
  const workload = useQuery({ queryKey: ['team-workload', filters], queryFn: () => api.fetchTeamWorkload(filters), staleTime: STALE_TIME })
  const activityTrend = useQuery({ queryKey: ['team-activity-trend', filters], queryFn: () => api.fetchTeamActivityTrend(filters), staleTime: STALE_TIME })
  const territoryPerf = useQuery({ queryKey: ['team-territory-perf', filters], queryFn: () => api.fetchTeamTerritoryPerf(filters), staleTime: STALE_TIME })
  const conversionByHunter = useQuery({ queryKey: ['team-conv-by-hunter', filters], queryFn: () => api.fetchTeamConversionByHunter(filters), staleTime: STALE_TIME })
  return { kpis, hunterRankings, workload, activityTrend, territoryPerf, conversionByHunter }
}

// ═══════════════════════════════════════════════════════════════
// TAB 4: PRODUCTS & INVENTORY
// ═══════════════════════════════════════════════════════════════
export function useProductsInventory(filters) {
  const kpis = useQuery({ queryKey: ['products-kpis', filters], queryFn: () => api.fetchProductsKPIs(filters), staleTime: STALE_TIME })
  const topSelling = useQuery({ queryKey: ['products-top-selling', filters], queryFn: () => api.fetchProductsTopSelling(filters), staleTime: STALE_TIME })
  const byCategory = useQuery({ queryKey: ['products-by-category', filters], queryFn: () => api.fetchProductsByCategory(filters), staleTime: STALE_TIME })
  const costComposition = useQuery({ queryKey: ['products-cost-composition', filters], queryFn: () => api.fetchProductsCostComposition(filters), staleTime: STALE_TIME })
  const karatMix = useQuery({ queryKey: ['products-karat-mix', filters], queryFn: () => api.fetchProductsKaratMix(filters), staleTime: STALE_TIME })
  const inventoryStatus = useQuery({ queryKey: ['products-inventory-status', filters], queryFn: () => api.fetchProductsInventoryStatus(filters), staleTime: STALE_TIME })
  const slowMoving = useQuery({ queryKey: ['products-slow-moving', filters], queryFn: () => api.fetchProductsSlowMoving(filters), staleTime: STALE_TIME })
  return { kpis, topSelling, byCategory, costComposition, karatMix, inventoryStatus, slowMoving }
}

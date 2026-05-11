import { useQuery } from '@tanstack/react-query'
import { fetchOrderReviewFlags } from '../../../api/orderFlags.api'

export function useOrderReviewFlags(soId) {
  return useQuery({
    queryKey: ['order-review-flags', soId],
    queryFn: () => fetchOrderReviewFlags(soId),
    enabled: !!soId,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  })
}

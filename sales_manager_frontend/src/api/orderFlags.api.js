import client from './client'

export async function fetchOrderReviewFlags(soId) {
  const { data } = await client.get(`/v1/orders/${soId}/review-flags`)
  return data
}

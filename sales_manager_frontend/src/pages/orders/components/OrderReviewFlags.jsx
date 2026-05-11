import CreditPanel from './CreditPanel'
import PaymentHistoryPanel from './PaymentHistoryPanel'
import StockPanel from './StockPanel'
import DiscountPanel from './DiscountPanel'
import OrderContextPanel from './OrderContextPanel'
import FlagBar from './FlagBar'
import { useOrderReviewFlags } from '../hooks/useOrderReviewFlags'

export default function OrderReviewFlags({ soId, orderTotal, customerId }) {
  const { data, isLoading, isError, refetch } = useOrderReviewFlags(soId)

  if (isLoading) return <OrderFlagsLoading />
  if (isError) return <OrderFlagsError onRetry={refetch} />
  if (!data) return null

  const hasBlockers = data.flags_summary.some(f =>
    ['CREDIT_EXCEEDED', 'DISCOUNT_CAP_BREACH'].includes(f)
  )

  return (
    <div className="mt-6 mb-4 space-y-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
        Review flags
      </p>

      <FlagBar flags={data.flags_summary} details={data} />

      <div className="grid grid-cols-2 gap-3">
        <CreditPanel credit={data.credit} />
        <PaymentHistoryPanel history={data.payment_history} />
      </div>

      <StockPanel lines={data.stock} />

      <div className="grid grid-cols-2 gap-3">
        <DiscountPanel discount={data.discount} />
        <OrderContextPanel context={data.order_context} orderTotal={orderTotal} />
      </div>

      {hasBlockers && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          <span className="mt-0.5 text-base">⚠</span>
          <span>
            This order has blocking flags. Use <strong>Approve with override</strong> to
            document a reason, or <strong>Reject</strong> and request the hunter to revise.
          </span>
        </div>
      )}
    </div>
  )
}

function OrderFlagsLoading() {
  return (
    <div className="mt-6 space-y-3 animate-pulse">
      <div className="h-4 w-32 bg-gray-200 rounded" />
      <div className="h-10 w-full bg-gray-100 rounded-lg" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-40 bg-gray-100 rounded-xl" />
        <div className="h-40 bg-gray-100 rounded-xl" />
      </div>
      <div className="h-52 bg-gray-100 rounded-xl" />
    </div>
  )
}

function OrderFlagsError({ onRetry }) {
  return (
    <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500 flex items-center justify-between">
      <span>Could not load review flags.</span>
      <button
        onClick={onRetry}
        className="text-amber-600 font-medium hover:underline"
      >
        Retry
      </button>
    </div>
  )
}

const STATUS_STYLE = {
  PAID:    'bg-green-50 text-green-700',
  OVERDUE: 'bg-red-50 text-red-700',
  PARTIAL: 'bg-amber-50 text-amber-700',
  PENDING: 'bg-gray-100 text-gray-600',
}

const STATUS_LABEL = {
  PAID: 'Paid', OVERDUE: 'Overdue', PARTIAL: 'Partial', PENDING: 'Pending'
}

export default function PaymentHistoryPanel({ history }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-800">Payment history (last 6)</h3>
      </div>
      <div className="divide-y divide-gray-50">
        {history.length === 0 && (
          <p className="px-4 py-6 text-sm text-gray-400 text-center">No invoice history</p>
        )}
        {history.map(inv => (
          <div key={inv.sinv_id} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <div>
              <span className="text-gray-500 font-mono text-xs">{inv.sinv_id}</span>
              <span className="ml-2 text-gray-800 font-medium">
                {Number(inv.amount).toLocaleString('en-IN', {
                  style: 'currency', currency: 'INR', maximumFractionDigits: 0
                })}
              </span>
              {inv.days_overdue > 0 && (
                <span className="ml-1.5 text-xs text-red-600">· {inv.days_overdue}d late</span>
              )}
            </div>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[inv.payment_status] || STATUS_STYLE.PENDING}`}>
              {STATUS_LABEL[inv.payment_status] || inv.payment_status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

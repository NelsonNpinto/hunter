export default function OrderContextPanel({ context, orderTotal }) {
  const { customer_avg_order, customer_max_order, deviation_multiplier, orders_last_90d, is_anomalous } = context

  const fmt = val => Number(val).toLocaleString('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0
  })

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-800">Order value context</h3>
        {is_anomalous && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            Unusual size
          </span>
        )}
      </div>
      <div className="p-4 space-y-2 text-sm">
        <Row label="This order" value={fmt(orderTotal)} />
        <Row label="Customer avg order" value={fmt(customer_avg_order)} />
        <Row label="Customer's largest ever" value={fmt(customer_max_order)} />
        <Row
          label="Deviation from avg"
          value={deviation_multiplier != null ? `${deviation_multiplier}×` : 'No history'}
          valueClass={is_anomalous ? 'text-blue-600' : 'text-gray-900'}
        />
        <Row label="Orders in last 90 days" value={orders_last_90d} />
        {is_anomalous && (
          <p className="text-xs text-gray-400 pt-1">
            Informational only — no automatic block. Verify with the hunter if unexpected.
          </p>
        )}
      </div>
    </div>
  )
}

function Row({ label, value, valueClass = 'text-gray-900' }) {
  return (
    <div className="flex justify-between items-center border-b border-gray-50 pb-1.5 last:border-0 last:pb-0">
      <span className="text-gray-500">{label}</span>
      <span className={`font-medium ${valueClass}`}>{value}</span>
    </div>
  )
}

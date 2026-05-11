export default function CreditPanel({ credit }) {
  const pct = Math.min(Math.round(credit.utilisation_after_pct), 200)
  const isOver = credit.utilisation_after_pct > 100
  const isHigh = credit.utilisation_after_pct > 80 && !isOver

  const barColor = isOver ? 'bg-red-500' : isHigh ? 'bg-amber-400' : 'bg-green-500'
  const valueColor = isOver ? 'text-red-600' : isHigh ? 'text-amber-600' : 'text-gray-900'

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-800">Credit health</h3>
        {isOver && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
            Over limit
          </span>
        )}
      </div>
      <div className="p-4 space-y-2 text-sm">
        <Row label="Credit limit" value={inr(credit.credit_limit)} />
        <Row label="Current outstanding" value={inr(credit.outstanding_balance)} valueClass="text-gray-900" />
        <Row label="This order" value={inr(credit.order_total)} />
        <Row label="Total if approved" value={inr(credit.projected_total)} valueClass={valueColor} />
        <Row label="Credit days" value={`${credit.credit_days} days`} />
        <div className="pt-1">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Utilisation after approval</span>
            <span className={`font-medium ${valueColor}`}>
              {Math.round(credit.utilisation_after_pct)}%
            </span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
            <div
              className={`h-full rounded-full ${barColor} transition-all`}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
        </div>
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

function inr(val) {
  return Number(val).toLocaleString('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0
  })
}

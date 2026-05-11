export default function DiscountPanel({ discount }) {
  const { applied_discount_pct, manager_cap_pct, exceeds_cap, discount_amount, subtotal_before_discount } = discount
  const overshoot = exceeds_cap ? (applied_discount_pct - manager_cap_pct).toFixed(1) : 0
  const barPct = Math.min((applied_discount_pct / manager_cap_pct) * 100, 150)

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-800">Discount check</h3>
        {exceeds_cap && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
            Exceeds cap by {overshoot}%
          </span>
        )}
      </div>
      <div className="p-4 space-y-2 text-sm">
        <Row label="Applied discount" value={`${Number(applied_discount_pct).toFixed(1)}%`}
          valueClass={exceeds_cap ? 'text-red-600' : 'text-gray-900'} />
        <Row label="Your discount cap" value={`${manager_cap_pct}%`} />
        <Row label="Discount amount"
          value={Number(discount_amount).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}
          valueClass={exceeds_cap ? 'text-red-600' : 'text-gray-900'} />
        <Row label="Subtotal before disc."
          value={Number(subtotal_before_discount).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })} />
        <div className="pt-1">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Discount vs cap</span>
            <span className={`font-medium ${exceeds_cap ? 'text-red-600' : 'text-green-600'}`}>
              {exceeds_cap ? `+${overshoot}% over` : 'Within limit'}
            </span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
            <div
              className={`h-full rounded-full transition-all ${exceeds_cap ? 'bg-red-500' : 'bg-amber-400'}`}
              style={{ width: `${Math.min(barPct, 100)}%` }}
            />
          </div>
        </div>
        {exceeds_cap && (
          <p className="text-xs text-gray-400 pt-1">
            Use "Approve with override" and add a documented reason.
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

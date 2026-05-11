const FLAG_CONFIG = {
  CREDIT_EXCEEDED:    { label: 'Credit limit exceeded', color: 'red',   icon: '⚠' },
  CREDIT_HIGH:        { label: 'Credit utilisation high', color: 'amber', icon: '⚠' },
  PAYMENT_OVERDUE:    { label: 'Payment overdue', color: 'amber', icon: '!' },
  STOCK_OUT:          { label: 'SKUs out of stock', color: 'red',   icon: '✗' },
  STOCK_LOW:          { label: 'Low stock warning', color: 'amber', icon: '!' },
  DISCOUNT_CAP_BREACH:{ label: 'Discount exceeds cap', color: 'red',   icon: '⚠' },
  LARGE_ORDER:        { label: 'Unusually large order', color: 'blue',  icon: 'i' },
}

const COLOR_CLASSES = {
  red:   'bg-red-50 text-red-800 border border-red-200',
  amber: 'bg-amber-50 text-amber-800 border border-amber-200',
  blue:  'bg-blue-50 text-blue-800 border border-blue-200',
  green: 'bg-green-50 text-green-800 border border-green-200',
}

export default function FlagBar({ flags }) {
  if (!flags || flags.length === 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
        <span>✓</span>
        <span>No flags — order looks clean</span>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-2 p-3 bg-gray-50 border border-gray-200 rounded-lg">
      <span className="w-full text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
        Active flags
      </span>
      {flags.map(flagCode => {
        const cfg = FLAG_CONFIG[flagCode]
        if (!cfg) return null
        return (
          <span
            key={flagCode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${COLOR_CLASSES[cfg.color]}`}
          >
            <span aria-hidden="true">{cfg.icon}</span>
            {cfg.label}
          </span>
        )
      })}
    </div>
  )
}

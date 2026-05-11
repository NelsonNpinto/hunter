const STOCK_STYLE = {
  IN_STOCK:    { label: 'In stock',     classes: 'bg-green-50 text-green-700' },
  LOW_STOCK:   { label: 'Low stock',    classes: 'bg-amber-50 text-amber-700' },
  OUT_OF_STOCK:{ label: 'Out of stock', classes: 'bg-red-50 text-red-700' },
  MTO:         { label: 'Make-to-order',classes: 'bg-blue-50 text-blue-700' },
}

export default function StockPanel({ lines }) {
  const issues = lines.filter(l => l.status !== 'IN_STOCK').length

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-800">Line-item stock check</h3>
        <span className="text-xs text-gray-400">
          {lines.length} items · {issues > 0 ? `${issues} issue${issues > 1 ? 's' : ''}` : 'all clear'}
        </span>
      </div>
      <div className="divide-y divide-gray-50">
        {lines.map(line => {
          const cfg = STOCK_STYLE[line.status] || STOCK_STYLE.IN_STOCK
          const qtyColor =
            line.status === 'OUT_OF_STOCK' ? 'text-red-600' :
            line.status === 'LOW_STOCK' ? 'text-amber-600' : 'text-gray-700'
          return (
            <div key={line.sol_id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <span className="font-mono text-xs text-gray-400 w-36 truncate flex-shrink-0">
                {line.variant_sku}
              </span>
              <span className="text-gray-700 flex-1 truncate">{line.product_name}</span>
              <span className="text-xs text-gray-500 flex-shrink-0">qty {line.qty_ordered}</span>
              <span className={`text-xs font-medium flex-shrink-0 ${qtyColor}`}>
                {line.status === 'MTO' ? '—' : `avail: ${line.qty_available}`}
              </span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${cfg.classes}`}>
                {cfg.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

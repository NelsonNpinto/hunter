/**
 * Gold-shimmer skeleton blocks for loading states.
 */
export function SkeletonBlock({ className = '' }) {
  return (
    <div className={`rounded-lg bg-shimmer animate-shimmer ${className}`} />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-card border border-stone-100 p-5 space-y-3">
      <SkeletonBlock className="h-10 w-10 rounded-full" />
      <SkeletonBlock className="h-3 w-20" />
      <SkeletonBlock className="h-7 w-24" />
    </div>
  );
}

export function SkeletonRow({ cols = 5 }) {
  return (
    <tr className="border-b border-stone-50">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <SkeletonBlock className="h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <tbody>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} cols={cols} />
      ))}
    </tbody>
  );
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6">
      {/* KPI cards row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
      {/* Charts row */}
      <div className="grid grid-cols-5 gap-6">
        <div className="col-span-3 bg-white rounded-xl shadow-card border border-stone-100 p-6">
          <SkeletonBlock className="h-6 w-40 mb-6" />
          <SkeletonBlock className="h-56 w-full rounded-lg" />
        </div>
        <div className="col-span-2 bg-white rounded-xl shadow-card border border-stone-100 p-6">
          <SkeletonBlock className="h-6 w-32 mb-6" />
          <SkeletonBlock className="h-48 w-48 rounded-full mx-auto" />
        </div>
      </div>
    </div>
  );
}

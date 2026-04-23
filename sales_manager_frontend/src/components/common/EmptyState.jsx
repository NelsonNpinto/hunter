/**
 * Warm, contextual empty state component.
 */
export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center py-16 text-stone-400">
      {Icon && (
        <div className="w-16 h-16 rounded-full bg-gold-subtle/50 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-gold" strokeWidth={1.5} />
        </div>
      )}
      <h3 className="font-sans text-lg font-medium text-stone-500 mb-1">{title}</h3>
      {message && <p className="font-sans text-sm text-stone-400 text-center max-w-xs">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

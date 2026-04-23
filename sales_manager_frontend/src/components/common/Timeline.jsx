import { timeAgo, formatDateTime } from '../../utils/formatDate';

const DOT_COLORS = {
  ASSIGNED:         'bg-info',
  REASSIGNED:       'bg-diamond',
  STAGE_CHANGED:    'bg-gold',
  NOTE_ADDED:       'bg-success',
  VISIT_LOGGED:     'bg-warning',
  ORDER_SUBMITTED:  'bg-rework',
  APPROVED:         'bg-success',
  REJECTED:         'bg-danger',
  REWORK_REQUESTED: 'bg-warning',
  CREATED:          'bg-stone-400',
  UPDATED:          'bg-stone-400',
};

/**
 * Vertical timeline for activity feeds.
 */
export default function Timeline({ items = [], emptyMessage = 'No activity recorded yet' }) {
  if (!items.length) {
    return (
      <p className="text-stone-400 text-sm font-sans py-8 text-center">{emptyMessage}</p>
    );
  }

  return (
    <div className="relative pl-6">
      {/* Vertical line */}
      <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-gradient-to-b from-gold/30 via-stone-200 to-stone-100 rounded-full" />

      <ul className="space-y-5">
        {items.map((item, i) => {
          const dotColor = DOT_COLORS[item.action] || 'bg-stone-300';
          return (
            <li key={item.activity_id || i} className="relative flex gap-4">
              {/* Dot */}
              <div className={`absolute -left-4 mt-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${dotColor}`} />

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-sans text-stone-700">
                      <span className="font-medium">{item.actor_name}</span>
                      {item.actor_role && (
                        <span className="ml-1.5 text-[10px] font-medium bg-stone-100 text-stone-500 px-1.5 py-0.5 rounded uppercase tracking-wide">
                          {item.actor_role}
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-stone-600 mt-0.5">
                      {item.note || formatAction(item)}
                    </p>
                    {(item.old_value || item.new_value) && (
                      <p className="text-xs text-stone-400 mt-0.5 font-mono">
                        {item.old_value && <span className="line-through mr-1">{item.old_value}</span>}
                        {item.new_value && <span className="text-gold-text">{item.new_value}</span>}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-stone-400 whitespace-nowrap shrink-0" title={formatDateTime(item.timestamp)}>
                    {timeAgo(item.timestamp)}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function formatAction(item) {
  const action = item.action?.replace(/_/g, ' ').toLowerCase();
  return `${item.entity_type?.toLowerCase() || 'entity'} ${action}`;
}

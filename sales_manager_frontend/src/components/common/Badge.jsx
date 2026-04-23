import { STAGE_COLORS, PRIORITY_COLORS, STATUS_COLORS, AVAILABILITY_COLORS } from '../../utils/constants';

/**
 * Reusable Badge component.
 * type: 'stage' | 'status' | 'priority' | 'availability' | 'custom'
 */
export default function Badge({ label, type = 'custom', colorBg, colorText, className = '' }) {
  let bg = colorBg;
  let text = colorText;

  if (type === 'stage') {
    const c = STAGE_COLORS[label] || { bg: 'bg-stone-100', text: 'text-stone-600' };
    bg = c.bg; text = c.text;
  } else if (type === 'status') {
    const c = STATUS_COLORS[label] || { bg: 'bg-stone-100', text: 'text-stone-600' };
    bg = c.bg; text = c.text;
  } else if (type === 'priority') {
    const c = PRIORITY_COLORS[label] || { bg: 'bg-stone-100', text: 'text-stone-600' };
    bg = c.bg; text = c.text;
  } else if (type === 'availability') {
    const c = AVAILABILITY_COLORS[label] || { bg: 'bg-stone-100', text: 'text-stone-500' };
    bg = c.bg; text = c.text;
  }

  const displayLabel = label?.replace(/_/g, ' ') ?? '';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-sans font-semibold tracking-wide whitespace-nowrap ${bg} ${text} ${className}`}
    >
      {displayLabel}
    </span>
  );
}

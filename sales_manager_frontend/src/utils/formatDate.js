import { formatDistanceToNow, format, parseISO, differenceInDays } from 'date-fns';

/**
 * Returns relative time string: "2 hours ago", "3 days ago"
 */
export const timeAgo = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return dateStr;
  }
};

/**
 * Formats as "16 Apr 2026"
 */
export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    return format(date, 'd MMM yyyy');
  } catch {
    return dateStr;
  }
};

/**
 * Formats as "16 Apr 2026, 3:45 PM"
 */
export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    return format(date, 'd MMM yyyy, h:mm a');
  } catch {
    return dateStr;
  }
};

/**
 * Returns number of calendar days since a date
 */
export const daysSince = (dateStr) => {
  if (!dateStr) return null;
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
    return differenceInDays(new Date(), date);
  } catch {
    return null;
  }
};

/**
 * Color-coded staleness: green < 7d, amber 7-14d, red > 14d
 */
export const stalenessColor = (dateStr) => {
  const days = daysSince(dateStr);
  if (days === null) return 'text-stone-400';
  if (days < 7) return 'text-success';
  if (days <= 14) return 'text-warning';
  return 'text-danger';
};

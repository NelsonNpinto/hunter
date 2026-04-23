/**
 * Formats a number as Indian Rupee string.
 * e.g. 1250000 → ₹12,50,000
 */
export const formatINR = (amount, opts = {}) => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) return '—';
  const num = Number(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: opts.decimals ?? 0,
    maximumFractionDigits: opts.decimals ?? 0,
    ...opts,
  }).format(num);
  return formatted;
};

/**
 * Short format for large numbers: ₹12.5L, ₹2.3Cr
 */
export const formatINRShort = (amount) => {
  if (amount === null || amount === undefined) return '—';
  const num = Number(amount);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${num}`;
};

export default formatINR;

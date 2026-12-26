export const DEFAULT_CURRENCY = 'LKR';

export function formatCurrency(amount, currency = DEFAULT_CURRENCY, options = {}) {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return `${currency} 0`;

  const { minimumFractionDigits = 0, maximumFractionDigits = 0 } = options;

  return `${currency} ${new Intl.NumberFormat('en-US', {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num)}`;
}

export function formatCompactCurrency(amount, currency = DEFAULT_CURRENCY) {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return `${currency} 0`;

  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    return `${sign}${currency} ${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${currency} ${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${currency} ${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${currency} ${abs.toFixed(0)}`;
}

export function formatNumber(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0';
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatPercent(value, decimals = 1) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0%';
  return `${num.toFixed(decimals)}%`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'short' });
const weekdayTimeFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});

export function formatEventDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return dateFormatter.format(date);
}

export function getEventDateParts(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { month: '--', day: '--', weekdayTime: 'Date unavailable' };
  }
  return {
    month: monthFormatter.format(date),
    day: String(date.getDate()).padStart(2, '0'),
    weekdayTime: weekdayTimeFormatter.format(date),
  };
}

export function formatPrice(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0.00';
  return priceFormatter.format(num);
}

export function formatCategory(category) {
  if (!category) return 'Event';
  const clean = String(category).trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

export function toDateTimeLocalValue(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const CATEGORY_STYLES = {
  concert: {
    bar: 'bg-[var(--cat-concert-bar)]',
    pill: 'bg-[var(--cat-concert-bg)] text-[var(--cat-concert-fg)] border border-current/20',
  },
  conference: {
    bar: 'bg-[var(--cat-conference-bar)]',
    pill: 'bg-[var(--cat-conference-bg)] text-[var(--cat-conference-fg)] border border-current/20',
  },
  sports: {
    bar: 'bg-[var(--cat-sports-bar)]',
    pill: 'bg-[var(--cat-sports-bg)] text-[var(--cat-sports-fg)] border border-current/20',
  },
  theatre: {
    bar: 'bg-[var(--cat-theatre-bar)]',
    pill: 'bg-[var(--cat-theatre-bg)] text-[var(--cat-theatre-fg)] border border-current/20',
  },
};

const DEFAULT_CATEGORY_STYLE = {
  bar: 'bg-accent',
  pill: 'bg-[var(--theme-badge-bg)] text-accent border border-line',
};

export function getCategoryStyle(category) {
  const key = String(category || '').trim().toLowerCase();
  return CATEGORY_STYLES[key] || DEFAULT_CATEGORY_STYLE;
}

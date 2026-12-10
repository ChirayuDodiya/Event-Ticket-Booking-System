const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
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

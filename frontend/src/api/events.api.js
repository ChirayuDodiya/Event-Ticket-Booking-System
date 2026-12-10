import { apiRequest } from './client';

export const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

export function fetchUpcomingEvents() {
  return apiRequest('/api/events');
}

export function searchEvents(filters = {}) {
  const params = new URLSearchParams();

  for (const key of [
    'name',
    'venue',
    'category',
    'start_date',
    'end_date',
    'min_price',
    'max_price',
  ]) {
    const raw = filters[key];
    const trimmed = raw !== undefined && raw !== null ? String(raw).trim() : '';
    if (trimmed) {
      params.set(key, trimmed);
    }
  }

  const query = params.toString();
  if (!query) {
    return fetchUpcomingEvents();
  }
  return apiRequest(`/api/events/search?${query}`);
}

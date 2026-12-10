import { apiRequest } from './client';

export function fetchUpcomingEvents() {
  return apiRequest('/api/events');
}

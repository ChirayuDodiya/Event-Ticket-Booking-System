import { apiRequest } from './client';

export function bookEventTickets(eventId, tickets) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });
}

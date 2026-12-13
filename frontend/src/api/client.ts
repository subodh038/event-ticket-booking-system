import { BookingItem, EventItem, EventSearchParams, User } from '../types';

const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
const normalizedBase = rawApiUrl ? rawApiUrl.replace(/\/+$/, '') : '';
const API_BASE = normalizedBase
  ? normalizedBase.endsWith('/api')
    ? normalizedBase
    : `${normalizedBase}/api`
  : '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listEvents() {
    return request<{ events: EventItem[] }>('/events');
  },

  searchEvents(params: EventSearchParams) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request<{ events: EventItem[] }>(
      qs ? `/events/search?${qs}` : '/events/search'
    );
  },

  createEvent(
    payload: Omit<EventItem, 'id'>,
    token: string
  ) {
    return request<{ event: EventItem }>(
      '/events',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateEvent(
    id: number,
    payload: Partial<Omit<EventItem, 'id'>>,
    token: string
  ) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  deleteEvent(id: number, token: string) {
    return request<{ message: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  addSeats(id: number, seats: number, token: string) {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      {
        method: 'POST',
        body: JSON.stringify({ seats }),
      },
      token
    );
  },

  bookTickets(eventId: number, tickets: number, token: string) {
    return request<{ booking: BookingItem }>(
      `/events/${eventId}/book`,
      {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      },
      token
    );
  },

  getMyBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },

  cancelBooking(bookingId: number, token: string) {
    return request<{ booking: BookingItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },
};

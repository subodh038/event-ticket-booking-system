export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: number;
  available_seats: number;
}

export interface BookingItem {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booking_date: string;
  status: 'confirmed' | 'cancelled';
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date: string;
  ticket_price: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

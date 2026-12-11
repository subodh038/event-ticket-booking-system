export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
}

export interface EventRecord {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: Date;
  ticket_price: number;
  available_seats: number;
  created_at: Date;
  updated_at: Date;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booking_date: Date;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date: Date;
  ticket_price: number;
}

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}

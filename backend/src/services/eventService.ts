import { query } from '../config/database';
import { EventRecord } from '../models/types';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../utils/errors';

interface CreateEventInput {
  event_code?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  event_date?: unknown;
  ticket_price?: unknown;
  available_seats?: unknown;
}

interface UpdateEventInput {
  event_code?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  event_date?: unknown;
  ticket_price?: unknown;
  available_seats?: unknown;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

function mapEventRow(row: EventRecord): EventRecord {
  return {
    ...row,
    ticket_price: Number(row.ticket_price),
    available_seats: Number(row.available_seats),
  };
}

function parsePositiveWholeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new BadRequestError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

function parseNonNegativeInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative whole number`);
  }
  return value;
}

function parseNonNegativeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative number`);
  }
  return value;
}

function parseValidDate(value: unknown, fieldName: string): Date {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${fieldName} is required`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid date`);
  }
  return date;
}

/**
 * Creates a new event after validating fields and enforcing unique event_code.
 */
export async function createEvent(input: CreateEventInput): Promise<EventRecord> {
  const eventCode =
    typeof input.event_code === 'string' ? input.event_code.trim() : '';
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
  const category =
    typeof input.category === 'string' ? input.category.trim().toLowerCase() : '';

  if (!eventCode || !name || !venue || !category) {
    throw new BadRequestError(
      'event_code, name, venue, and category are required'
    );
  }

  const eventDate = parseValidDate(input.event_date, 'event_date');
  const ticketPrice = parseNonNegativeNumber(input.ticket_price, 'ticket_price');
  const availableSeats = parseNonNegativeInteger(
    input.available_seats,
    'available_seats'
  );

  const duplicate = await query<{ id: number }>(
    'SELECT id FROM events WHERE LOWER(event_code) = LOWER($1)',
    [eventCode]
  );
  if (duplicate.rows.length > 0) {
    throw new ConflictError(`Event code "${eventCode}" already exists`);
  }

  const inserted = await query<EventRecord>(
    `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, available_seats)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      eventCode,
      name,
      venue,
      category,
      eventDate.toISOString(),
      ticketPrice,
      availableSeats,
    ]
  );

  return mapEventRow(inserted.rows[0]);
}

/**
 * Returns all upcoming events ordered by event_date ascending.
 */
export async function listUpcomingEvents(): Promise<EventRecord[]> {
  const result = await query<EventRecord>(
    `SELECT * FROM events
     WHERE event_date > NOW()
     ORDER BY event_date ASC`
  );
  return result.rows.map(mapEventRow);
}

/**
 * Searches events by optional name, venue, category, date range, and price range.
 */
export async function searchEvents(
  filters: EventSearchFilters
): Promise<EventRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.name && filters.name.trim()) {
    params.push(`%${filters.name.trim()}%`);
    conditions.push(`name ILIKE $${params.length}`);
  }

  if (filters.venue && filters.venue.trim()) {
    params.push(`%${filters.venue.trim()}%`);
    conditions.push(`venue ILIKE $${params.length}`);
  }

  if (filters.category && filters.category.trim()) {
    params.push(`%${filters.category.trim()}%`);
    conditions.push(`category ILIKE $${params.length}`);
  }

  if (filters.startDate && filters.startDate.trim()) {
    const start = parseValidDate(filters.startDate, 'startDate');
    params.push(start.toISOString());
    conditions.push(`event_date >= $${params.length}`);
  }

  if (filters.endDate && filters.endDate.trim()) {
    const end = parseValidDate(filters.endDate, 'endDate');
    params.push(end.toISOString());
    conditions.push(`event_date <= $${params.length}`);
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    const min = Number(filters.minPrice);
    if (Number.isNaN(min) || min < 0) {
      throw new BadRequestError('minPrice must be a non-negative number');
    }
    params.push(min);
    conditions.push(`ticket_price >= $${params.length}`);
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    const max = Number(filters.maxPrice);
    if (Number.isNaN(max) || max < 0) {
      throw new BadRequestError('maxPrice must be a non-negative number');
    }
    params.push(max);
    conditions.push(`ticket_price <= $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query<EventRecord>(
    `SELECT * FROM events ${whereClause} ORDER BY event_date ASC`,
    params
  );

  return result.rows.map(mapEventRow);
}

/**
 * Updates an existing event while enforcing unique event_code.
 */
export async function updateEvent(
  eventId: number,
  input: UpdateEventInput
): Promise<EventRecord> {
  const existingResult = await query<EventRecord>(
    'SELECT * FROM events WHERE id = $1',
    [eventId]
  );
  if (existingResult.rows.length === 0) {
    throw new NotFoundError('Event not found');
  }

  const current = existingResult.rows[0];
  const eventCode =
    input.event_code !== undefined
      ? typeof input.event_code === 'string'
        ? input.event_code.trim()
        : ''
      : current.event_code;
  const name =
    input.name !== undefined
      ? typeof input.name === 'string'
        ? input.name.trim()
        : ''
      : current.name;
  const venue =
    input.venue !== undefined
      ? typeof input.venue === 'string'
        ? input.venue.trim()
        : ''
      : current.venue;
  const category =
    input.category !== undefined
      ? typeof input.category === 'string'
        ? input.category.trim().toLowerCase()
        : ''
      : current.category;

  if (!eventCode || !name || !venue || !category) {
    throw new BadRequestError(
      'event_code, name, venue, and category cannot be empty'
    );
  }

  const eventDate =
    input.event_date !== undefined
      ? parseValidDate(input.event_date, 'event_date')
      : new Date(current.event_date);
  const ticketPrice =
    input.ticket_price !== undefined
      ? parseNonNegativeNumber(input.ticket_price, 'ticket_price')
      : Number(current.ticket_price);
  const availableSeats =
    input.available_seats !== undefined
      ? parseNonNegativeInteger(input.available_seats, 'available_seats')
      : Number(current.available_seats);

  const duplicate = await query<{ id: number }>(
    'SELECT id FROM events WHERE LOWER(event_code) = LOWER($1) AND id <> $2',
    [eventCode, eventId]
  );
  if (duplicate.rows.length > 0) {
    throw new ConflictError(`Event code "${eventCode}" already exists`);
  }

  const updated = await query<EventRecord>(
    `UPDATE events
     SET event_code = $1,
         name = $2,
         venue = $3,
         category = $4,
         event_date = $5,
         ticket_price = $6,
         available_seats = $7,
         updated_at = NOW()
     WHERE id = $8
     RETURNING *`,
    [
      eventCode,
      name,
      venue,
      category,
      eventDate.toISOString(),
      ticketPrice,
      availableSeats,
      eventId,
    ]
  );

  return mapEventRow(updated.rows[0]);
}

/**
 * Deletes an event by ID.
 */
export async function deleteEvent(eventId: number): Promise<void> {
  const deleted = await query<{ id: number }>(
    'DELETE FROM events WHERE id = $1 RETURNING id',
    [eventId]
  );
  if (deleted.rows.length === 0) {
    throw new NotFoundError('Event not found');
  }
}

/**
 * Adds seats to an existing event.
 */
export async function addSeatsToEvent(
  eventId: number,
  seatsInput: unknown
): Promise<EventRecord> {
  const seats = parsePositiveWholeNumber(seatsInput, 'seats');

  const updated = await query<EventRecord>(
    `UPDATE events
     SET available_seats = available_seats + $1,
         updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [seats, eventId]
  );

  if (updated.rows.length === 0) {
    throw new NotFoundError('Event not found');
  }

  return mapEventRow(updated.rows[0]);
}

import { query, withTransaction } from '../config/database';
import {
  BookingRecord,
  BookingWithEvent,
  EventRecord,
} from '../models/types';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors';

function mapBookingRow(row: BookingRecord): BookingRecord {
  return {
    ...row,
    tickets: Number(row.tickets),
    total_price: Number(row.total_price),
  };
}

function mapBookingWithEventRow(row: BookingWithEvent): BookingWithEvent {
  return {
    ...row,
    tickets: Number(row.tickets),
    total_price: Number(row.total_price),
    ticket_price: Number(row.ticket_price),
  };
}

/**
 * Books tickets for an upcoming event inside a database transaction.
 */
export async function bookTickets(
  userId: number,
  eventId: number,
  ticketsInput: unknown
): Promise<BookingRecord> {
  if (
    typeof ticketsInput !== 'number' ||
    !Number.isInteger(ticketsInput) ||
    ticketsInput < 1
  ) {
    throw new BadRequestError('tickets must be a whole number of at least 1');
  }

  return withTransaction(async (client) => {
    const eventResult = await client.query<EventRecord>(
      'SELECT * FROM events WHERE id = $1 FOR UPDATE',
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new NotFoundError('Event not found');
    }

    const event = eventResult.rows[0];
    if (new Date(event.event_date).getTime() <= Date.now()) {
      throw new BadRequestError('Past events cannot be booked');
    }

    if (Number(event.available_seats) < ticketsInput) {
      throw new BadRequestError('Not enough available seats');
    }

    const totalPrice = Number(
      (Number(event.ticket_price) * ticketsInput).toFixed(2)
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [ticketsInput, eventId]
    );

    const bookingResult = await client.query<BookingRecord>(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [userId, eventId, ticketsInput, totalPrice]
    );

    return mapBookingRow(bookingResult.rows[0]);
  });
}

/**
 * Returns all bookings belonging to the given user, newest first.
 */
export async function getUserBookings(
  userId: number
): Promise<BookingWithEvent[]> {
  const result = await query<BookingWithEvent>(
    `SELECT
       b.id,
       b.user_id,
       b.event_id,
       b.tickets,
       b.total_price,
       b.booking_date,
       b.status,
       e.event_code,
       e.name AS event_name,
       e.venue,
       e.category,
       e.event_date,
       e.ticket_price
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booking_date DESC, b.id DESC`,
    [userId]
  );

  return result.rows.map(mapBookingWithEventRow);
}

/**
 * Cancels a confirmed booking owned by the user before the event starts.
 */
export async function cancelBooking(
  userId: number,
  bookingId: number
): Promise<BookingRecord> {
  return withTransaction(async (client) => {
    const found = await client.query<BookingRecord & { event_date: Date }>(
      `SELECT b.*, e.event_date
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId]
    );

    if (found.rows.length === 0) {
      throw new NotFoundError('Booking not found');
    }

    const booking = found.rows[0];
    if (booking.user_id !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestError('Booking is already cancelled');
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new BadRequestError(
        'Cannot cancel a booking after the event has started'
      );
    }

    const updatedBooking = await client.query<BookingRecord>(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets, booking.event_id]
    );

    return mapBookingRow(updatedBooking.rows[0]);
  });
}

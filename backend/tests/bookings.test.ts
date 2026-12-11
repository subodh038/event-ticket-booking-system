import request from 'supertest';
import app from '../src/app';
import { query } from '../src/config/database';
import { createTestUser, futureIsoDate, pastIsoDate } from './helpers';

describe('Bookings API', () => {
  async function seedEvent(
    adminToken: string,
    overrides: Partial<{
      event_code: string;
      name: string;
      event_date: string;
      ticket_price: number;
      available_seats: number;
    }> = {}
  ) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: overrides.event_code ?? `EVT-${Math.random().toString(36).slice(2, 7)}`,
        name: overrides.name ?? 'Sample Concert',
        venue: 'Grand Arena',
        category: 'concert',
        event_date: overrides.event_date ?? futureIsoDate(10),
        ticket_price: overrides.ticket_price ?? 50,
        available_seats: overrides.available_seats ?? 10,
      });
    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores total_price at booking time, and decrements available_seats', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const event = await seedEvent(admin.token, {
        ticket_price: 75.5,
        available_seats: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        user_id: user.id,
        event_id: event.id,
        tickets: 2,
        status: 'confirmed',
      });
      expect(Number(res.body.booking.total_price)).toBe(151);
      expect(res.body.booking.booking_date).toBeTruthy();

      const updatedEvent = await query<{ available_seats: number }>(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(updatedEvent.rows[0].available_seats).toBe(8);

      // Updating event price later must not alter historical booking total_price
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ticket_price: 120 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user.token}`);
      expect(Number(myBookings.body.bookings[0].total_price)).toBe(151);
    });

    it('validates ticket quantity as a whole number >= 1 without changing seats', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const event = await seedEvent(admin.token, { available_seats: 10 });

      for (const badQty of [0, -2, 1.5, 'two', null]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user.token}`)
          .send({ tickets: badQty });
        expect(res.status).toBe(400);
      }

      const seatsCheck = await query<{ available_seats: number }>(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(seatsCheck.rows[0].available_seats).toBe(10);
    });

    it('rejects booking when requested tickets exceed available seats without changing seats', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const event = await seedEvent(admin.token, { available_seats: 3 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 4 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seat/i);

      const seatsCheck = await query<{ available_seats: number }>(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(seatsCheck.rows[0].available_seats).toBe(3);
    });

    it('rejects booking past events without changing seats', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const pastEvent = await seedEvent(admin.token, {
        event_date: pastIsoDate(1),
        available_seats: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);

      const seatsCheck = await query<{ available_seats: number }>(
        'SELECT available_seats FROM events WHERE id = $1',
        [pastEvent.id]
      );
      expect(seatsCheck.rows[0].available_seats).toBe(20);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only bookings belonging to the authenticated user', async () => {
      const admin = await createTestUser('admin');
      const user1 = await createTestUser('user', 'user1@example.com');
      const user2 = await createTestUser('user', 'user2@example.com');
      const event = await seedEvent(admin.token, { available_seats: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2.token}`)
        .send({ tickets: 3 });

      const res1 = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1.token}`);

      expect(res1.status).toBe(200);
      expect(res1.body.bookings).toHaveLength(1);
      expect(res1.body.bookings[0].tickets).toBe(2);
      expect(res1.body.bookings[0].event_name).toBe('Sample Concert');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking owned by the user and returns tickets to available_seats', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const event = await seedEvent(admin.token, { available_seats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const seatsCheck = await query<{ available_seats: number }>(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(seatsCheck.rows[0].available_seats).toBe(10);
    });

    it('rejects cancellation by another user with 403', async () => {
      const admin = await createTestUser('admin');
      const owner = await createTestUser('user', 'owner@example.com');
      const other = await createTestUser('user', 'other@example.com');
      const event = await seedEvent(admin.token, { available_seats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${other.token}`);

      expect(cancelRes.status).toBe(403);
    });

    it('rejects duplicate cancellation and does not add seats twice', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const event = await seedEvent(admin.token, { available_seats: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 3 });

      const bookingId = bookRes.body.booking.id;

      await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      const seatsCheck = await query<{ available_seats: number }>(
        'SELECT available_seats FROM events WHERE id = $1',
        [event.id]
      );
      expect(seatsCheck.rows[0].available_seats).toBe(10);
    });

    it('rejects cancellation after the event has started', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const event = await seedEvent(admin.token, {
        event_date: futureIsoDate(2),
        available_seats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 2 });

      // Simulate event having already started
      await query('UPDATE events SET event_date = $1 WHERE id = $2', [
        pastIsoDate(1),
        event.id,
      ]);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});

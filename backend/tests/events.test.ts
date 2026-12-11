import request from 'supertest';
import app from '../src/app';
import { createTestUser, futureIsoDate, pastIsoDate } from './helpers';

describe('Events API', () => {
  describe('POST /api/events', () => {
    it('allows admin to create an event', async () => {
      const admin = await createTestUser('admin');
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-101',
          name: 'Rock Concert',
          venue: 'Madison Square Garden',
          category: 'concert',
          event_date: futureIsoDate(10),
          ticket_price: 99.5,
          available_seats: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: 'EVT-101',
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'concert',
        available_seats: 200,
      });
      expect(Number(res.body.event.ticket_price)).toBe(99.5);
    });

    it('rejects non-admin users with 403', async () => {
      const user = await createTestUser('user');
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${user.token}`)
        .send({
          event_code: 'EVT-102',
          name: 'Tech Conf',
          venue: 'Convention Center',
          category: 'conference',
          event_date: futureIsoDate(10),
          ticket_price: 150,
          available_seats: 100,
        });

      expect(res.status).toBe(403);
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send({
        event_code: 'EVT-103',
        name: 'Tech Conf',
        venue: 'Convention Center',
        category: 'conference',
        event_date: futureIsoDate(10),
        ticket_price: 150,
        available_seats: 100,
      });

      expect(res.status).toBe(401);
    });

    it('rejects duplicate event codes with 409', async () => {
      const admin = await createTestUser('admin');
      const payload = {
        event_code: 'EVT-DUP',
        name: 'Event One',
        venue: 'Arena A',
        category: 'concert',
        event_date: futureIsoDate(5),
        ticket_price: 50,
        available_seats: 100,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ...payload, name: 'Event Two' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/code/i);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events ordered by event_date ascending', async () => {
      const admin = await createTestUser('admin');

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-PAST',
          name: 'Past Show',
          venue: 'Old Hall',
          category: 'theatre',
          event_date: pastIsoDate(2),
          ticket_price: 40,
          available_seats: 50,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-LATER',
          name: 'Later Show',
          venue: 'Main Stadium',
          category: 'sports',
          event_date: futureIsoDate(20),
          ticket_price: 75,
          available_seats: 300,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-SOON',
          name: 'Sooner Show',
          venue: 'City Theatre',
          category: 'theatre',
          event_date: futureIsoDate(3),
          ticket_price: 60,
          available_seats: 80,
        });

      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].event_code).toBe('EVT-SOON');
      expect(res.body.events[1].event_code).toBe('EVT-LATER');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const admin = await createTestUser('admin');
      const events = [
        {
          event_code: 'EVT-S1',
          name: 'Jazz Night Live',
          venue: 'Blue Note Club',
          category: 'concert',
          event_date: futureIsoDate(5),
          ticket_price: 45,
          available_seats: 100,
        },
        {
          event_code: 'EVT-S2',
          name: 'TypeScript Summit',
          venue: 'Tech Hub',
          category: 'conference',
          event_date: futureIsoDate(15),
          ticket_price: 250,
          available_seats: 500,
        },
        {
          event_code: 'EVT-S3',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          event_date: futureIsoDate(30),
          ticket_price: 120,
          available_seats: 1000,
        },
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${admin.token}`)
          .send(evt);
      }
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byName = await request(app).get('/api/events/search?name=jazz');
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].event_code).toBe('EVT-S1');

      const byVenue = await request(app).get('/api/events/search?venue=tech');
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].event_code).toBe('EVT-S2');

      const byCategory = await request(app).get('/api/events/search?category=sports');
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].event_code).toBe('EVT-S3');

      const byPrice = await request(app).get(
        '/api/events/search?minPrice=100&maxPrice=200'
      );
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].event_code).toBe('EVT-S3');

      const byDate = await request(app).get(
        `/api/events/search?startDate=${encodeURIComponent(futureIsoDate(10))}&endDate=${encodeURIComponent(futureIsoDate(20))}`
      );
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].event_code).toBe('EVT-S2');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details and rejects duplicate event_code', async () => {
      const admin = await createTestUser('admin');
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-U1',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'concert',
          event_date: futureIsoDate(7),
          ticket_price: 50,
          available_seats: 100,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-U2',
          name: 'Second Event',
          venue: 'Venue 2',
          category: 'sports',
          event_date: futureIsoDate(8),
          ticket_price: 80,
          available_seats: 100,
        });

      const dupRes = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ event_code: 'EVT-U2' });
      expect(dupRes.status).toBe(409);

      const okRes = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-U1',
          name: 'Updated Name',
          ticket_price: 65,
        });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.name).toBe('Updated Name');
      expect(Number(okRes.body.event.ticket_price)).toBe(65);
      expect(second.body.event.id).toBeDefined();
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows admin to delete an event and returns 404 when missing', async () => {
      const admin = await createTestUser('admin');
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-DEL',
          name: 'Delete Me',
          venue: 'Hall Z',
          category: 'theatre',
          event_date: futureIsoDate(4),
          ticket_price: 30,
          available_seats: 20,
        });

      const delRes = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(delRes.status).toBe(200);

      const missingRes = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(missingRes.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats to an event (admin only) and validates whole number >= 1', async () => {
      const admin = await createTestUser('admin');
      const user = await createTestUser('user');
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({
          event_code: 'EVT-SEATS',
          name: 'Seat Test',
          venue: 'Arena',
          category: 'concert',
          event_date: futureIsoDate(5),
          ticket_price: 40,
          available_seats: 10,
        });

      const eventId = created.body.event.id;

      const forbiddenRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ seats: 50 });
      expect(forbiddenRes.status).toBe(403);

      const invalidRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 0 });
      expect(invalidRes.status).toBe(400);

      const okRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.available_seats).toBe(60);
    });
  });
});

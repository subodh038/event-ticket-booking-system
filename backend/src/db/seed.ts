import bcrypt from 'bcryptjs';
import { initializeDatabase, query, closeDatabase } from '../config/database';

/**
 * Seeds an admin account, a demo user account, and sample upcoming events
 * if they do not already exist.
 */
export async function seedDatabase(): Promise<void> {
  await initializeDatabase();

  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO NOTHING`,
    ['System Admin', 'admin@ticketbooking.com', adminPasswordHash]
  );

  const userPasswordHash = await bcrypt.hash('User@123', 10);
  await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'user')
     ON CONFLICT (email) DO NOTHING`,
    ['Demo User', 'user@ticketbooking.com', userPasswordHash]
  );

  const now = Date.now();
  const sampleEvents = [
    {
      event_code: 'EVT-CON-001',
      name: 'Symphony Under the Stars',
      venue: 'Royal Opera Grounds',
      category: 'concert',
      event_date: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(),
      ticket_price: 85.0,
      available_seats: 120,
    },
    {
      event_code: 'EVT-CONF-002',
      name: 'Cloud & TypeScript Summit 2027',
      venue: 'Metro Convention Center',
      category: 'conference',
      event_date: new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString(),
      ticket_price: 199.0,
      available_seats: 250,
    },
    {
      event_code: 'EVT-SPT-003',
      name: 'Premier League Championship Night',
      venue: 'National Arena',
      category: 'sports',
      event_date: new Date(now + 21 * 24 * 60 * 60 * 1000).toISOString(),
      ticket_price: 110.0,
      available_seats: 500,
    },
    {
      event_code: 'EVT-THT-004',
      name: 'Hamlet — Modern Stage Production',
      venue: 'Grand Civic Theatre',
      category: 'theatre',
      event_date: new Date(now + 10 * 24 * 60 * 60 * 1000).toISOString(),
      ticket_price: 65.0,
      available_seats: 0,
    },
  ];

  for (const evt of sampleEvents) {
    await query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, available_seats)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (event_code) DO NOTHING`,
      [
        evt.event_code,
        evt.name,
        evt.venue,
        evt.category,
        evt.event_date,
        evt.ticket_price,
        evt.available_seats,
      ]
    );
  }
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      console.log('Database seeded successfully.');
      await closeDatabase();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await closeDatabase();
      process.exit(1);
    });
}

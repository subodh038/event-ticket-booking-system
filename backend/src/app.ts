import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import eventRoutes from './routes/eventRoutes';
import bookingRoutes from './routes/bookingRoutes';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { ForbiddenError } from './utils/errors';

const app = express();

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (curl, health checks, server-to-server)
    if (!origin) {
      callback(null, true);
      return;
    }
    if (env.corsOrigins.length > 0) {
      if (env.corsOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new ForbiddenError('Not allowed by CORS'));
      }
      return;
    }
    // In non-production without explicit CORS_ORIGIN, allow local dev origins
    if (!env.isProduction) {
      callback(null, true);
      return;
    }
    callback(new ForbiddenError('CORS_ORIGIN is not configured'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use(errorHandler);

export default app;

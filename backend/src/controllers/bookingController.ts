import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import {
  bookTickets,
  cancelBooking,
  getUserBookings,
} from '../services/bookingService';
import { BadRequestError, UnauthorizedError } from '../utils/errors';

function parseNumericId(rawId: string | string[], label: string): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError(`Invalid ${label}`);
  }
  return id;
}

export async function book(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const eventId = parseNumericId(req.params.id, 'event ID');
    const booking = await bookTickets(
      req.user.userId,
      eventId,
      req.body?.tickets
    );
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function listMyBookings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const bookings = await getUserBookings(req.user.userId);
    res.status(200).json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function cancel(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const bookingId = parseNumericId(req.params.id, 'booking ID');
    const booking = await cancelBooking(req.user.userId, bookingId);
    res.status(200).json({ booking });
  } catch (error) {
    next(error);
  }
}

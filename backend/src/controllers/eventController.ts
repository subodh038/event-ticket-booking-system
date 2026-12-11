import { Request, Response, NextFunction } from 'express';
import {
  addSeatsToEvent,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from '../services/eventService';
import { BadRequestError } from '../utils/errors';

function parseEventId(rawId: string | string[]): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new BadRequestError('Invalid event ID');
  }
  return id;
}

export async function create(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const event = await createEvent(req.body ?? {});
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
}

export async function list(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const events = await listUpcomingEvents();
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
}

export async function search(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const events = await searchEvents({
      name: typeof req.query.name === 'string' ? req.query.name : undefined,
      venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
      category:
        typeof req.query.category === 'string' ? req.query.category : undefined,
      startDate:
        typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
      endDate:
        typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
      minPrice:
        typeof req.query.minPrice === 'string' ? req.query.minPrice : undefined,
      maxPrice:
        typeof req.query.maxPrice === 'string' ? req.query.maxPrice : undefined,
    });
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
}

export async function update(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const eventId = parseEventId(req.params.id);
    const event = await updateEvent(eventId, req.body ?? {});
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}

export async function remove(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const eventId = parseEventId(req.params.id);
    await deleteEvent(eventId);
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function addSeats(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const eventId = parseEventId(req.params.id);
    const event = await addSeatsToEvent(eventId, req.body?.seats);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}

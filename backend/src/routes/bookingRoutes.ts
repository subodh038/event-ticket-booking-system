import { Router } from 'express';
import { authenticate } from '../middleware/authMiddleware';
import { cancel, listMyBookings } from '../controllers/bookingController';

const router = Router();

router.get('/me', authenticate, listMyBookings);
router.post('/:id/cancel', authenticate, cancel);

export default router;

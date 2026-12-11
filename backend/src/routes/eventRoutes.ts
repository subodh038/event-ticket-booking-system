import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import { book } from '../controllers/bookingController';
import {
  addSeats,
  create,
  list,
  remove,
  search,
  update,
} from '../controllers/eventController';

const router = Router();

router.get('/', list);
router.get('/search', search);
router.post('/', authenticate, requireAdmin, create);
router.put('/:id', authenticate, requireAdmin, update);
router.delete('/:id', authenticate, requireAdmin, remove);
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);
router.post('/:id/book', authenticate, book);

export default router;

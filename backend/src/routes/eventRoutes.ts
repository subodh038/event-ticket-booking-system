import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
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

export default router;

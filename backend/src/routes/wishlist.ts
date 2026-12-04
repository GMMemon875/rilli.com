import { Router } from 'express';
import { z } from 'zod';
import { getWishlist, toggleWishlist } from '../controllers/wishlistController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireDb, requireAuth);

router.get('/', getWishlist);
router.post('/toggle', validateBody(z.object({ productId: z.string().min(1) })), toggleWishlist);

export default router;

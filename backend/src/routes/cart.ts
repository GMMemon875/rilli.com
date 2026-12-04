import { Router } from 'express';
import { z } from 'zod';
import {
  addCartItem,
  clearCart,
  getCart,
  mergeCart,
  updateCartItem,
} from '../controllers/cartController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireDb);

router.get('/', optionalAuth, getCart);
router.post(
  '/items',
  optionalAuth,
  validateBody(
    z.object({
      productId: z.string().min(1),
      variantId: z.string().nullable().optional().default(null),
      quantity: z.number().int().min(1).max(50),
    })
  ),
  addCartItem
);
router.patch(
  '/items',
  optionalAuth,
  validateBody(
    z.object({
      productId: z.string().min(1),
      variantId: z.string().nullable().optional().default(null),
      quantity: z.number().int().min(0).max(50),
    })
  ),
  updateCartItem
);
router.delete('/items', optionalAuth, clearCart);
router.post(
  '/merge',
  requireAuth,
  validateBody(z.object({ guestSessionId: z.string().min(1) })),
  mergeCart
);

export default router;

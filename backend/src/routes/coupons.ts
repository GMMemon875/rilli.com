import { Router } from 'express';
import { z } from 'zod';
import {
  createCoupon,
  deleteCoupon,
  listCoupons,
  updateCoupon,
  validateCoupon,
} from '../controllers/couponsController.js';
import { optionalAuth, requireAdmin } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const couponSchema = z.object({
  code: z.string().min(3).max(32),
  type: z.enum(['percentage', 'fixed']),
  value: z.number().positive(),
  minOrderAmount: z.number().nonnegative().default(0),
  maxDiscount: z.number().nonnegative().default(0),
  startDate: z.string().min(8),
  expiryDate: z.string().min(8),
  usageLimit: z.number().int().positive().default(100),
  perCustomerLimit: z.number().int().positive().default(1),
  isActive: z.boolean().default(true),
});

router.use(requireDb);

router.post(
  '/validate',
  optionalAuth,
  validateBody(z.object({ code: z.string().min(1), subtotal: z.number().nonnegative() })),
  validateCoupon
);
router.get('/', requireAdmin, listCoupons);
router.post('/', requireAdmin, validateBody(couponSchema), createCoupon);
router.put('/:id', requireAdmin, validateBody(couponSchema.partial()), updateCoupon);
router.delete('/:id', requireAdmin, deleteCoupon);

export default router;

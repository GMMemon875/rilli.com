import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, optionalAuth, requireAdmin, validateBody } from '../middleware/auth.ts';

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

router.post(
  '/validate',
  optionalAuth,
  validateBody(z.object({ code: z.string().min(1), subtotal: z.number().nonnegative() })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const coupon = await db.findCouponByCode(req.body.code);
      if (!coupon || !coupon.isActive) {
        return res.status(400).json({ error: 'Coupon code is invalid or inactive' });
      }
      const now = Date.now();
      if (new Date(coupon.startDate).getTime() > now || new Date(coupon.expiryDate).getTime() < now) {
        return res.status(400).json({ error: 'This coupon has expired or is not active yet' });
      }
      if (coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({ error: 'Coupon usage limit reached' });
      }
      if (req.user?.userId) {
        const usedByMe = (coupon.usedByUsers || []).filter((u) => u === req.user!.userId).length;
        if (usedByMe >= coupon.perCustomerLimit) {
          return res.status(400).json({ error: 'Per-customer limit reached for this coupon' });
        }
      }
      if (req.body.subtotal < coupon.minOrderAmount) {
        return res.status(400).json({
          error: `Minimum order of Rs. ${coupon.minOrderAmount.toLocaleString()} required`,
        });
      }

      let discountAmount =
        coupon.type === 'percentage'
          ? Math.round((req.body.subtotal * coupon.value) / 100)
          : coupon.value;
      if (coupon.type === 'percentage' && coupon.maxDiscount > 0) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscount);
      }
      discountAmount = Math.min(discountAmount, req.body.subtotal);

      res.json({
        valid: true,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        discountAmount,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const coupons = await db.listCoupons();
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, validateBody(couponSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const code = req.body.code.trim().toUpperCase();
    const existing = await db.findCouponByCode(code);
    if (existing) return res.status(409).json({ error: 'Coupon code already exists' });

    const coupon = await db.createCoupon({
      ...req.body,
      code,
      usedCount: 0,
      usedByUsers: [],
    });

    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'CREATE_COUPON',
      entityType: 'Coupon',
      entityId: coupon.code,
      details: `Created coupon ${coupon.code}`,
    });

    res.status(201).json({ coupon });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, validateBody(couponSchema.partial()), async (req: AuthenticatedRequest, res, next) => {
  try {
    const patch = { ...req.body };
    if (patch.code) patch.code = patch.code.trim().toUpperCase();
    const updated = await db.updateCoupon(String(req.params.id), patch);
    if (!updated) return res.status(404).json({ error: 'Coupon not found' });
    res.json({ coupon: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const ok = await db.deleteCoupon(String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Coupon not found' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;

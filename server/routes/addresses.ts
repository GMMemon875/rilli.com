import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAuth, validateBody } from '../middleware/auth.ts';

const router = Router();

const addressSchema = z.object({
  label: z.string().min(1).max(40).default('Home'),
  fullName: z.string().min(2).max(80),
  phone: z.string().min(7).max(20),
  province: z.string().min(2).max(60),
  city: z.string().min(2).max(60),
  streetAddress: z.string().min(5).max(200),
  postalCode: z.string().max(20).optional().default(''),
  isDefault: z.boolean().optional().default(false),
});

router.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const addresses = await db.listAddresses(req.user!.userId);
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, validateBody(addressSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const address = await db.createAddress({
      ...req.body,
      userId: req.user!.userId,
    });
    res.status(201).json({ address });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const deleted = await db.deleteAddress(String(req.params.id), req.user!.userId);
    if (!deleted) return res.status(404).json({ error: 'Address not found' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;

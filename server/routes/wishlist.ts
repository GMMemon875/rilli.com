import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAuth, validateBody } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await db.findUserById(req.user!.userId);
    if (!user) return res.json({ items: [] });
    const products = await db.listProducts(false);
    const items = products.filter((p) => (user.wishlist || []).includes(p.id));
    res.json({ items, productIds: user.wishlist || [] });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/toggle',
  requireAuth,
  validateBody(z.object({ productId: z.string().min(1) })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.user!.userId === 'env-admin') {
        return res.status(400).json({ error: 'Wishlist is for customer accounts' });
      }
      const user = await db.findUserById(req.user!.userId);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const current = new Set(user.wishlist || []);
      let added = false;
      if (current.has(req.body.productId)) {
        current.delete(req.body.productId);
      } else {
        current.add(req.body.productId);
        added = true;
      }
      const wishlist = Array.from(current);
      await db.updateUser(user.id, { wishlist });
      res.json({ wishlist, added });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

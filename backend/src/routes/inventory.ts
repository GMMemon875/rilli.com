import { Router } from 'express';
import { z } from 'zod';
import { adjustInventory, getInventory } from '../controllers/inventoryController.js';
import { requireAdmin } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireDb, requireAdmin);

router.get('/', getInventory);
router.post(
  '/adjust',
  validateBody(
    z.object({
      productId: z.string().min(1),
      variantId: z.string().nullable().optional().default(null),
      newStock: z.number().int().min(0),
      reason: z.string().min(2).max(160),
    })
  ),
  adjustInventory
);

export default router;

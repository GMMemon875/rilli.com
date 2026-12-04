import { Router } from 'express';
import { z } from 'zod';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/categoriesController.js';
import { optionalAuth, requireAdmin } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const categorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(400).optional().default(''),
  image: z.string().optional().default(''),
  displayOrder: z.number().int().optional().default(10),
  isActive: z.boolean().optional().default(true),
});

router.use(requireDb);

router.get('/', optionalAuth, listCategories);
router.post('/', requireAdmin, validateBody(categorySchema), createCategory);
router.put('/:id', requireAdmin, validateBody(categorySchema.partial()), updateCategory);
router.delete('/:id', requireAdmin, deleteCategory);

export default router;

import { Router } from 'express';
import { z } from 'zod';
import {
  addProductReview,
  createProduct,
  deleteProduct,
  getProductDetail,
  listProducts,
  updateProduct,
} from '../controllers/productsController.js';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const variantInputSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  sku: z.string().min(1),
  price: z.number().nonnegative(),
  salePrice: z.number().nonnegative().nullable().optional(),
  stock: z.number().int().nonnegative(),
  weight: z.string().optional().default(''),
});

const productSchema = z.object({
  name: z.string().min(2).max(140),
  slug: z.string().min(2).max(160).optional(),
  sku: z.string().min(2).max(60),
  categoryId: z.string().min(1),
  shortDescription: z.string().max(260).optional().default(''),
  description: z.string().min(10),
  regularPrice: z.number().positive(),
  salePrice: z.number().nonnegative().nullable().optional(),
  weightLabel: z.string().optional().default(''),
  stock: z.number().int().nonnegative(),
  images: z.array(z.string().min(1)).min(1, 'At least one product image is required'),
  variants: z.array(variantInputSchema).optional().default([]),
  specifications: z
    .array(z.object({ key: z.string().min(1), value: z.string().min(1) }))
    .optional()
    .default([]),
  isFeatured: z.boolean().optional().default(false),
  featuredPriority: z.number().int().optional().default(10),
  isBestSeller: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
});

router.use(requireDb);

router.get('/', optionalAuth, listProducts);
router.get('/:idOrSlug', optionalAuth, getProductDetail);
router.post(
  '/:id/reviews',
  requireAuth,
  validateBody(
    z.object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().min(5).max(800),
      city: z.string().max(60).optional().default('Pakistan'),
    })
  ),
  addProductReview
);
router.post('/', requireAdmin, validateBody(productSchema), createProduct);
router.put('/:id', requireAdmin, validateBody(productSchema.partial()), updateProduct);
router.delete('/:id', requireAdmin, deleteProduct);

export default router;

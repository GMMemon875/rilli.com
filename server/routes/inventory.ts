import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAdmin, validateBody } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const products = await db.listProducts(true);
    const logs = await db.listInventoryLogs();
    const lowStockThreshold = 8;
    const lowStock = products.filter((p) => {
      if (p.variants.length) return p.variants.some((v) => v.stock <= lowStockThreshold);
      return p.stock <= lowStockThreshold;
    });
    res.json({ products, lowStock, logs });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/adjust',
  requireAdmin,
  validateBody(
    z.object({
      productId: z.string().min(1),
      variantId: z.string().nullable().optional().default(null),
      newStock: z.number().int().min(0),
      reason: z.string().min(2).max(160),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const product = await db.findProductByIdOrSlug(req.body.productId);
      if (!product) return res.status(404).json({ error: 'Product not found' });

      if (req.body.variantId) {
        const variant = product.variants.find((v) => v.id === req.body.variantId);
        if (!variant) return res.status(404).json({ error: 'Variant not found' });

        const prev = variant.stock;
        const next = req.body.newStock;
        const nextVariants = product.variants.map((v) =>
          v.id === variant.id ? { ...v, stock: next } : v
        );
        const totalStock = nextVariants.reduce((s, v) => s + v.stock, 0);
        const updated = await db.updateProduct(product.id, {
          variants: nextVariants,
          stock: totalStock,
        });

        await db.addInventoryLog({
          productId: product.id,
          productName: product.name,
          variantId: variant.id,
          variantLabel: variant.label,
          changeAmount: next - prev,
          previousStock: prev,
          newStock: next,
          reason: req.body.reason.trim(),
          actorName: req.user!.email,
        });

        return res.json({ product: updated });
      }

      const prev = product.stock;
      const next = req.body.newStock;
      const updated = await db.updateProduct(product.id, { stock: next });

      await db.addInventoryLog({
        productId: product.id,
        productName: product.name,
        variantId: null,
        variantLabel: '',
        changeAmount: next - prev,
        previousStock: prev,
        newStock: next,
        reason: req.body.reason.trim(),
        actorName: req.user!.email,
      });

      res.json({ product: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

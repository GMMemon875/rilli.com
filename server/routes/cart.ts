import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, optionalAuth, requireAuth, validateBody } from '../middleware/auth.ts';
import type { CartItemRecord } from '../types/domain.ts';

const router = Router();

function resolveCartOwner(req: AuthenticatedRequest): string {
  if (req.user?.userId) return `user:${req.user.userId}`;
  const session = String(req.headers['x-cart-session'] || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '');
  return `guest:${session || 'anonymous'}`;
}

async function hydrateCart(items: CartItemRecord[]) {
  const products = await db.listProducts(false);
  const pMap = new Map(products.map((p) => [p.id, p]));
  const hydrated: any[] = [];
  let subtotal = 0;

  for (const item of items) {
    const product = pMap.get(item.productId);
    if (!product) {
      hydrated.push({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unavailable: true,
        reason: 'Product is no longer available',
      });
      continue;
    }

    const variant = item.variantId ? product.variants.find((v) => v.id === item.variantId) : null;
    if (item.variantId && !variant) {
      hydrated.push({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unavailable: true,
        reason: 'Selected variant is unavailable',
      });
      continue;
    }

    const availableStock = variant ? variant.stock : product.stock;
    const regularPrice = variant ? variant.price : product.regularPrice;
    const salePrice = variant ? variant.salePrice : product.salePrice;
    const unitPrice = salePrice && salePrice > 0 && salePrice < regularPrice ? salePrice : regularPrice;
    const lineTotal = unitPrice * item.quantity;
    if (availableStock > 0) subtotal += lineTotal;

    hydrated.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] || '',
      variantId: variant?.id || null,
      variantLabel: variant?.label || product.weightLabel || '',
      sku: variant?.sku || product.sku,
      unitPrice,
      regularPrice,
      quantity: item.quantity,
      availableStock,
      unavailable: availableStock <= 0,
      lineTotal,
    });
  }

  return {
    items: hydrated,
    itemCount: hydrated.reduce((s, i) => s + (i.unavailable ? 0 : i.quantity), 0),
    subtotal,
  };
}

router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const owner = resolveCartOwner(req);
    const cart = await db.getCart(owner);
    const hydrated = await hydrateCart(cart.items);
    res.json(hydrated);
  } catch (err) {
    next(err);
  }
});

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
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const product = await db.findProductByIdOrSlug(req.body.productId);
      if (!product || !product.isPublished) {
        return res.status(404).json({ error: 'Product is not available' });
      }
      const variant = req.body.variantId
        ? product.variants.find((v) => v.id === req.body.variantId)
        : product.variants[0] || null;
      const availableStock = variant ? variant.stock : product.stock;

      if (availableStock <= 0) {
        return res.status(400).json({ error: 'Selected item is currently out of stock' });
      }

      const owner = resolveCartOwner(req);
      const cart = await db.getCart(owner);
      const vId = variant?.id || null;
      const idx = cart.items.findIndex((i) => i.productId === product.id && i.variantId === vId);
      const nextQty = (idx >= 0 ? cart.items[idx].quantity : 0) + req.body.quantity;

      if (nextQty > availableStock) {
        return res.status(400).json({ error: `Only ${availableStock} units available in stock` });
      }

      const nextItems = [...cart.items];
      if (idx >= 0) nextItems[idx] = { ...nextItems[idx], quantity: nextQty };
      else nextItems.push({ productId: product.id, variantId: vId, quantity: nextQty });

      await db.saveCart(owner, nextItems);
      res.json(await hydrateCart(nextItems));
    } catch (err) {
      next(err);
    }
  }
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
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const owner = resolveCartOwner(req);
      const cart = await db.getCart(owner);
      let nextItems = [...cart.items];

      if (req.body.quantity === 0) {
        nextItems = nextItems.filter(
          (i) => !(i.productId === req.body.productId && i.variantId === req.body.variantId)
        );
      } else {
        const product = await db.findProductByIdOrSlug(req.body.productId);
        if (!product || !product.isPublished) {
          return res.status(404).json({ error: 'Product no longer available' });
        }
        const variant = req.body.variantId
          ? product.variants.find((v) => v.id === req.body.variantId)
          : null;
        const availableStock = variant ? variant.stock : product.stock;
        if (req.body.quantity > availableStock) {
          return res.status(400).json({ error: `Maximum available stock is ${availableStock}` });
        }
        const idx = nextItems.findIndex(
          (i) => i.productId === req.body.productId && i.variantId === req.body.variantId
        );
        if (idx >= 0) nextItems[idx] = { ...nextItems[idx], quantity: req.body.quantity };
      }

      await db.saveCart(owner, nextItems);
      res.json(await hydrateCart(nextItems));
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/items', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const owner = resolveCartOwner(req);
    await db.saveCart(owner, []);
    res.json(await hydrateCart([]));
  } catch (err) {
    next(err);
  }
});

router.post(
  '/merge',
  requireAuth,
  validateBody(z.object({ guestSessionId: z.string().min(1) })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const guestOwner = `guest:${req.body.guestSessionId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
      const userOwner = `user:${req.user!.userId}`;
      const guestCart = await db.getCart(guestOwner);
      const userCart = await db.getCart(userOwner);

      if (guestCart.items.length > 0) {
        const merged = [...userCart.items];
        for (const gi of guestCart.items) {
          const idx = merged.findIndex((ui) => ui.productId === gi.productId && ui.variantId === gi.variantId);
          if (idx >= 0) merged[idx] = { ...merged[idx], quantity: Math.min(50, merged[idx].quantity + gi.quantity) };
          else merged.push(gi);
        }
        await db.saveCart(userOwner, merged);
        await db.saveCart(guestOwner, []);
        return res.json(await hydrateCart(merged));
      }
      res.json(await hydrateCart(userCart.items));
    } catch (err) {
      next(err);
    }
  }
);

export default router;

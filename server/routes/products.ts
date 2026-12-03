import { Router } from 'express';
import { z } from 'zod';
import { db, makeId } from '../db/store.ts';
import { type AuthenticatedRequest, optionalAuth, requireAdmin, requireAuth, validateBody } from '../middleware/auth.ts';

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

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function effectivePrice(p: any): number {
  return p.salePrice && p.salePrice > 0 && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice;
}

router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const isAdmin = req.user?.role === 'admin' && req.query.includeUnpublished === 'true';
    let products = await db.listProducts(isAdmin);
    const categories = await db.listCategories(false);
    const catMap = new Map(categories.map((c) => [c.id, c]));

    const search = String(req.query.search || '').trim().toLowerCase();
    const categoryParam = String(req.query.category || '').trim().toLowerCase();
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const inStock = req.query.inStock === 'true';
    const featured = req.query.featured === 'true';
    const bestSeller = req.query.bestSeller === 'true';
    const newArrival = req.query.newArrival === 'true';
    const sort = String(req.query.sort || 'featured');

    if (search) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.shortDescription.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search)
      );
    }

    if (categoryParam && categoryParam !== 'all') {
      const matchedCat = categories.find(
        (c) => c.id === categoryParam || c.slug.toLowerCase() === categoryParam
      );
      if (matchedCat) {
        products = products.filter((p) => p.categoryId === matchedCat.id);
      } else {
        products = [];
      }
    }

    if (minPrice !== null && !Number.isNaN(minPrice)) {
      products = products.filter((p) => effectivePrice(p) >= minPrice);
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      products = products.filter((p) => effectivePrice(p) <= maxPrice);
    }
    if (inStock) {
      products = products.filter((p) => {
        const totalStock = p.variants?.length ? p.variants.reduce((acc, v) => acc + v.stock, 0) : p.stock;
        return totalStock > 0;
      });
    }
    if (featured) products = products.filter((p) => p.isFeatured);
    if (bestSeller) products = products.filter((p) => p.isBestSeller);
    if (newArrival) products = products.filter((p) => p.isNewArrival);

    if (sort === 'price_asc') {
      products.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    } else if (sort === 'price_desc') {
      products.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    } else if (sort === 'popular') {
      products.sort((a, b) => b.salesCount - a.salesCount);
    } else if (sort === 'newest') {
      products.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } else {
      products.sort((a, b) => a.featuredPriority - b.featuredPriority);
    }

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 24)));
    const total = products.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginated = products.slice((page - 1) * limit, page * limit).map((p) => ({
      ...p,
      category: catMap.get(p.categoryId) || null,
    }));

    res.json({
      items: paginated,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:idOrSlug', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const product = await db.findProductByIdOrSlug(String(req.params.idOrSlug));
    if (!product || (!product.isPublished && req.user?.role !== 'admin')) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const category = await db.findCategoryById(product.categoryId);
    const reviews = await db.listReviews(product.id);
    const allProducts = await db.listProducts(false);
    const related = allProducts
      .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.isFeatured))
      .slice(0, 4);

    res.json({ product, category, reviews, related });
  } catch (err) {
    next(err);
  }
});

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
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const product = await db.findProductByIdOrSlug(String(req.params.id));
      if (!product) return res.status(404).json({ error: 'Product not found' });

      const orders = await db.listOrders();
      const verifiedPurchase = orders.some(
        (o) =>
          o.userId === req.user!.userId &&
          o.orderStatus !== 'Cancelled' &&
          o.items.some((i) => i.productId === product.id)
      );

      const review = await db.createReview({
        productId: product.id,
        userId: req.user!.userId,
        userName: req.user!.name,
        city: req.body.city.trim(),
        rating: req.body.rating,
        comment: req.body.comment.trim(),
        verifiedPurchase,
      });

      const allReviews = await db.listReviews(product.id);
      const ratingAvg =
        Math.round((allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length) * 10) / 10;
      await db.updateProduct(product.id, { ratingAvg, ratingCount: allReviews.length });

      res.status(201).json({ review, ratingAvg, ratingCount: allReviews.length });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/', requireAdmin, validateBody(productSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const category = await db.findCategoryById(req.body.categoryId);
    if (!category) return res.status(400).json({ error: 'Invalid category selected' });

    const slug = req.body.slug ? slugify(req.body.slug) : `${slugify(req.body.name)}-${Date.now().toString().slice(-4)}`;
    const variants = (req.body.variants || []).map((v: any) => ({
      ...v,
      id: v.id || makeId('var'),
    }));

    const product = await db.createProduct({
      name: req.body.name.trim(),
      slug,
      sku: req.body.sku.trim().toUpperCase(),
      categoryId: category.id,
      shortDescription: req.body.shortDescription.trim(),
      description: req.body.description.trim(),
      regularPrice: req.body.regularPrice,
      salePrice: req.body.salePrice ?? null,
      weightLabel: req.body.weightLabel,
      stock: req.body.stock,
      images: req.body.images,
      variants,
      specifications: req.body.specifications || [],
      isFeatured: req.body.isFeatured,
      featuredPriority: req.body.featuredPriority,
      isBestSeller: req.body.isBestSeller,
      isNewArrival: req.body.isNewArrival,
      isPublished: req.body.isPublished,
      salesCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
    });

    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'CREATE_PRODUCT',
      entityType: 'Product',
      entityId: product.id,
      details: `Created product ${product.name} (${product.sku})`,
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, validateBody(productSchema.partial()), async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await db.findProductByIdOrSlug(String(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    if (req.body.categoryId) {
      const cat = await db.findCategoryById(req.body.categoryId);
      if (!cat) return res.status(400).json({ error: 'Invalid categoryId' });
    }

    const patch: any = { ...req.body };
    if (patch.variants) {
      patch.variants = patch.variants.map((v: any) => ({ ...v, id: v.id || makeId('var') }));
    }

    const updated = await db.updateProduct(existing.id, patch);

    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_PRODUCT',
      entityType: 'Product',
      entityId: existing.id,
      details: `Updated product ${updated?.name}`,
    });

    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await db.findProductByIdOrSlug(String(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    const orders = await db.listOrders();
    const referencedInOrders = orders.some((o) => o.items.some((i) => i.productId === existing.id));

    if (referencedInOrders) {
      // Preserve historical order references by unpublishing instead of hard deletion
      const archived = await db.updateProduct(existing.id, { isPublished: false, isFeatured: false });
      await db.addAdminLog({
        adminId: req.user!.userId,
        adminEmail: req.user!.email,
        action: 'ARCHIVE_PRODUCT',
        entityType: 'Product',
        entityId: existing.id,
        details: `Unpublished ${existing.name} safely because it is referenced in past orders`,
      });
      return res.json({ archived: true, deleted: false, product: archived });
    }

    await db.deleteProduct(existing.id);
    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'DELETE_PRODUCT',
      entityType: 'Product',
      entityId: existing.id,
      details: `Deleted product ${existing.name}`,
    });
    res.json({ archived: false, deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;

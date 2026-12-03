import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, optionalAuth, requireAdmin, validateBody } from '../middleware/auth.ts';

const router = Router();

const categorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(400).optional().default(''),
  image: z.string().optional().default(''),
  displayOrder: z.number().int().optional().default(10),
  isActive: z.boolean().optional().default(true),
});

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

router.get('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.includeInactive === 'true';
    const categories = await db.listCategories(!includeInactive);
    const products = await db.listProducts(includeInactive);

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: products.filter((p) => p.categoryId === cat.id).length,
    }));

    res.json({ categories: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, validateBody(categorySchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const slug = req.body.slug ? slugify(req.body.slug) : slugify(req.body.name);
    const existing = await db.findCategoryById(slug);
    if (existing) return res.status(409).json({ error: 'Category slug already exists' });

    const category = await db.createCategory({
      name: req.body.name.trim(),
      slug,
      description: req.body.description.trim(),
      image: req.body.image,
      displayOrder: req.body.displayOrder,
      isActive: req.body.isActive,
    });

    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'CREATE_CATEGORY',
      entityType: 'Category',
      entityId: category.id,
      details: `Created category ${category.name}`,
    });

    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAdmin, validateBody(categorySchema.partial()), async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await db.findCategoryById(String(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Category not found' });

    const updated = await db.updateCategory(existing.id, req.body);
    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_CATEGORY',
      entityType: 'Category',
      entityId: existing.id,
      details: `Updated category ${updated?.name}`,
    });

    res.json({ category: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await db.findCategoryById(String(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Category not found' });

    const products = await db.listProducts(true);
    const assignedCount = products.filter((p) => p.categoryId === existing.id).length;
    if (assignedCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category "${existing.name}" while ${assignedCount} product(s) are assigned to it. Reassign or remove those products first.`,
      });
    }

    await db.deleteCategory(existing.id);
    await db.addAdminLog({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'DELETE_CATEGORY',
      entityType: 'Category',
      entityId: existing.id,
      details: `Deleted category ${existing.name}`,
    });

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;

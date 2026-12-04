import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { CategoryModel, ProductModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import type { CategoryRecord, ProductRecord } from '../types/domain.js';
import { mapDoc, mapDocs, slugify } from '../utils/helpers.js';

async function findCategoryDoc(idOrSlug: string) {
  if (mongoose.isValidObjectId(idOrSlug)) {
    return CategoryModel.findById(idOrSlug);
  }
  return CategoryModel.findOne({ slug: idOrSlug });
}

export async function listCategories(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const includeInactive = req.user?.role === 'admin' && req.query.includeInactive === 'true';
    const [catDocs, prodDocs] = await Promise.all([
      CategoryModel.find(includeInactive ? {} : { isActive: true }).sort({ displayOrder: 1 }),
      ProductModel.find(includeInactive ? {} : { isPublished: true }),
    ]);

    const categories = mapDocs<CategoryRecord>(catDocs);
    const products = mapDocs<ProductRecord>(prodDocs);

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: products.filter((p) => p.categoryId === cat.id).length,
    }));

    res.json({ categories: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const slug = req.body.slug ? slugify(req.body.slug) : slugify(req.body.name);
    const existing = await CategoryModel.findOne({ slug });
    if (existing) return res.status(409).json({ error: 'Category slug already exists' });

    const created = await CategoryModel.create({
      name: req.body.name.trim(),
      slug,
      description: req.body.description.trim(),
      image: req.body.image,
      displayOrder: req.body.displayOrder,
      isActive: req.body.isActive,
    });

    const category = mapDoc<CategoryRecord>(created);

    await recordAdminAction({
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
}

export async function updateCategory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const existingDoc = await findCategoryDoc(String(req.params.id));
    if (!existingDoc) return res.status(404).json({ error: 'Category not found' });

    const updatedDoc = await CategoryModel.findByIdAndUpdate(existingDoc._id, { $set: req.body }, { new: true });
    const updated = updatedDoc ? mapDoc<CategoryRecord>(updatedDoc) : null;

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_CATEGORY',
      entityType: 'Category',
      entityId: String(existingDoc._id),
      details: `Updated category ${updated?.name}`,
    });

    res.json({ category: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const existingDoc = await findCategoryDoc(String(req.params.id));
    if (!existingDoc) return res.status(404).json({ error: 'Category not found' });
    const existing = mapDoc<CategoryRecord>(existingDoc);

    const assignedCount = await ProductModel.countDocuments({ categoryId: existing.id });
    if (assignedCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category "${existing.name}" while ${assignedCount} product(s) are assigned to it. Reassign or remove those products first.`,
      });
    }

    await CategoryModel.deleteOne({ _id: existingDoc._id });
    await recordAdminAction({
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
}

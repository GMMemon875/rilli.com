import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { CategoryModel, OrderModel, ProductModel, ReviewModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import type { CategoryRecord, OrderRecord, ProductRecord, ReviewRecord } from '../types/domain.js';
import { effectivePrice, makeId, mapDoc, mapDocs, slugify } from '../utils/helpers.js';

async function findProductDoc(idOrSlug: string) {
  if (mongoose.isValidObjectId(idOrSlug)) {
    return ProductModel.findById(idOrSlug);
  }
  return ProductModel.findOne({ slug: idOrSlug });
}

export async function listProducts(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const isAdmin = req.user?.role === 'admin' && req.query.includeUnpublished === 'true';
    const [productDocs, categoryDocs] = await Promise.all([
      ProductModel.find(isAdmin ? {} : { isPublished: true }).sort({ featuredPriority: 1, createdAt: -1 }),
      CategoryModel.find(),
    ]);

    let products = mapDocs<ProductRecord>(productDocs);
    const categories = mapDocs<CategoryRecord>(categoryDocs);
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
}

export async function getProductDetail(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const doc = await findProductDoc(String(req.params.idOrSlug));
    const product = doc ? mapDoc<ProductRecord>(doc) : null;
    if (!product || (!product.isPublished && req.user?.role !== 'admin')) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const categoryDoc = mongoose.isValidObjectId(product.categoryId)
      ? await CategoryModel.findById(product.categoryId)
      : await CategoryModel.findOne({ slug: product.categoryId });
    const category = categoryDoc ? mapDoc<CategoryRecord>(categoryDoc) : null;

    const reviewDocs = await ReviewModel.find({ productId: product.id }).sort({ createdAt: -1 });
    const reviews = mapDocs<ReviewRecord>(reviewDocs);

    const relatedDocs = await ProductModel.find({ isPublished: true, _id: { $ne: product.id } })
      .sort({ featuredPriority: 1 })
      .limit(12);
    const allPublished = mapDocs<ProductRecord>(relatedDocs);
    const related = allPublished
      .filter((p) => p.categoryId === product.categoryId || p.isFeatured)
      .slice(0, 4);

    res.json({ product, category, reviews, related });
  } catch (err) {
    next(err);
  }
}

export async function addProductReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const doc = await findProductDoc(String(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Product not found' });
    const product = mapDoc<ProductRecord>(doc);

    const orderDocs = await OrderModel.find({ userId: req.user!.userId, orderStatus: { $ne: 'Cancelled' } });
    const orders = mapDocs<OrderRecord>(orderDocs);
    const verifiedPurchase = orders.some((o) => o.items.some((i) => i.productId === product.id));

    const createdReview = await ReviewModel.create({
      productId: product.id,
      userId: req.user!.userId,
      userName: req.user!.name,
      city: req.body.city.trim(),
      rating: req.body.rating,
      comment: req.body.comment.trim(),
      verifiedPurchase,
    });

    const allReviewDocs = await ReviewModel.find({ productId: product.id });
    const allReviews = mapDocs<ReviewRecord>(allReviewDocs);
    const ratingAvg =
      Math.round((allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length) * 10) / 10;

    doc.ratingAvg = ratingAvg;
    doc.ratingCount = allReviews.length;
    await doc.save();

    res.status(201).json({ review: mapDoc<ReviewRecord>(createdReview), ratingAvg, ratingCount: allReviews.length });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const catDoc = mongoose.isValidObjectId(req.body.categoryId)
      ? await CategoryModel.findById(req.body.categoryId)
      : await CategoryModel.findOne({ slug: req.body.categoryId });
    if (!catDoc) return res.status(400).json({ error: 'Invalid category selected' });

    const slug = req.body.slug ? slugify(req.body.slug) : `${slugify(req.body.name)}-${Date.now().toString().slice(-4)}`;
    const variants = (req.body.variants || []).map((v: any) => ({
      ...v,
      id: v.id || makeId('var'),
    }));

    const created = await ProductModel.create({
      name: req.body.name.trim(),
      slug,
      sku: req.body.sku.trim().toUpperCase(),
      categoryId: String(catDoc._id),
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

    const product = mapDoc<ProductRecord>(created);

    await recordAdminAction({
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
}

export async function updateProduct(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const existingDoc = await findProductDoc(String(req.params.id));
    if (!existingDoc) return res.status(404).json({ error: 'Product not found' });

    if (req.body.categoryId) {
      const catDoc = mongoose.isValidObjectId(req.body.categoryId)
        ? await CategoryModel.findById(req.body.categoryId)
        : await CategoryModel.findOne({ slug: req.body.categoryId });
      if (!catDoc) return res.status(400).json({ error: 'Invalid categoryId' });
      req.body.categoryId = String(catDoc._id);
    }

    const patch: any = { ...req.body };
    if (patch.variants) {
      patch.variants = patch.variants.map((v: any) => ({ ...v, id: v.id || makeId('var') }));
    }

    const updatedDoc = await ProductModel.findByIdAndUpdate(existingDoc._id, { $set: patch }, { new: true });
    const updated = updatedDoc ? mapDoc<ProductRecord>(updatedDoc) : null;

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_PRODUCT',
      entityType: 'Product',
      entityId: String(existingDoc._id),
      details: `Updated product ${updated?.name}`,
    });

    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const existingDoc = await findProductDoc(String(req.params.id));
    if (!existingDoc) return res.status(404).json({ error: 'Product not found' });
    const existing = mapDoc<ProductRecord>(existingDoc);

    const referenced = await OrderModel.exists({ 'items.productId': existing.id });
    if (referenced) {
      const archivedDoc = await ProductModel.findByIdAndUpdate(
        existingDoc._id,
        { $set: { isPublished: false, isFeatured: false } },
        { new: true }
      );
      await recordAdminAction({
        adminId: req.user!.userId,
        adminEmail: req.user!.email,
        action: 'ARCHIVE_PRODUCT',
        entityType: 'Product',
        entityId: existing.id,
        details: `Unpublished ${existing.name} safely because it is referenced in past orders`,
      });
      return res.json({
        archived: true,
        deleted: false,
        product: archivedDoc ? mapDoc<ProductRecord>(archivedDoc) : null,
      });
    }

    await ProductModel.deleteOne({ _id: existingDoc._id });
    await recordAdminAction({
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
}

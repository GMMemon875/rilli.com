import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ProductModel, UserModel, WishlistModel } from '../models/index.js';
import type { ProductRecord } from '../types/domain.js';
import { mapDocs } from '../utils/helpers.js';

export async function getWishlist(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.user!.userId === 'env-admin') {
      return res.json({ items: [], productIds: [] });
    }

    let wishlistDoc = await WishlistModel.findOne({ userId: req.user!.userId });
    if (!wishlistDoc) {
      const userDoc = await UserModel.findById(req.user!.userId);
      const initialIds = userDoc?.wishlist || [];
      wishlistDoc = await WishlistModel.create({ userId: req.user!.userId, productIds: initialIds });
    }

    const productIds: string[] = wishlistDoc.productIds || [];
    const prodDocs = await ProductModel.find({ isPublished: true });
    const products = mapDocs<ProductRecord>(prodDocs);
    const items = products.filter((p) => productIds.includes(p.id));

    res.json({ items, productIds });
  } catch (err) {
    next(err);
  }
}

export async function toggleWishlist(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.user!.userId === 'env-admin') {
      return res.status(400).json({ error: 'Wishlist is for customer accounts' });
    }

    const productId = String(req.body.productId);
    let wishlistDoc = await WishlistModel.findOne({ userId: req.user!.userId });
    if (!wishlistDoc) {
      const userDoc = await UserModel.findById(req.user!.userId);
      wishlistDoc = await WishlistModel.create({
        userId: req.user!.userId,
        productIds: userDoc?.wishlist || [],
      });
    }

    const current = new Set<string>(wishlistDoc.productIds || []);
    let added = false;
    if (current.has(productId)) {
      current.delete(productId);
    } else {
      current.add(productId);
      added = true;
    }

    const wishlist = Array.from(current);
    wishlistDoc.productIds = wishlist;
    await wishlistDoc.save();

    await UserModel.findByIdAndUpdate(req.user!.userId, { $set: { wishlist } });

    res.json({ wishlist, added });
  } catch (err) {
    next(err);
  }
}

import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { InventoryModel, ProductModel } from '../models/index.js';
import type { InventoryLogRecord, ProductRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';

export async function getInventory(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const [prodDocs, logDocs] = await Promise.all([
      ProductModel.find().sort({ featuredPriority: 1 }),
      InventoryModel.find().sort({ createdAt: -1 }).limit(150),
    ]);

    const products = mapDocs<ProductRecord>(prodDocs);
    const logs = mapDocs<InventoryLogRecord>(logDocs);
    const lowStockThreshold = 8;
    const lowStock = products.filter((p) => {
      if (p.variants.length) return p.variants.some((v) => v.stock <= lowStockThreshold);
      return p.stock <= lowStockThreshold;
    });

    res.json({ products, lowStock, logs });
  } catch (err) {
    next(err);
  }
}

export async function adjustInventory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const doc = mongoose.isValidObjectId(req.body.productId)
      ? await ProductModel.findById(req.body.productId)
      : await ProductModel.findOne({ slug: req.body.productId });
    if (!doc) return res.status(404).json({ error: 'Product not found' });
    const product = mapDoc<ProductRecord>(doc);

    if (req.body.variantId) {
      const variant = product.variants.find((v) => v.id === req.body.variantId);
      if (!variant) return res.status(404).json({ error: 'Variant not found' });

      const prev = variant.stock;
      const next = req.body.newStock;
      const nextVariants = product.variants.map((v) =>
        v.id === variant.id ? { ...v, stock: next } : v
      );
      const totalStock = nextVariants.reduce((s, v) => s + v.stock, 0);
      const updatedDoc = await ProductModel.findByIdAndUpdate(
        product.id,
        { $set: { variants: nextVariants, stock: totalStock } },
        { new: true }
      );

      await InventoryModel.create({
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

      return res.json({ product: updatedDoc ? mapDoc<ProductRecord>(updatedDoc) : null });
    }

    const prev = product.stock;
    const next = req.body.newStock;
    const updatedDoc = await ProductModel.findByIdAndUpdate(
      product.id,
      { $set: { stock: next } },
      { new: true }
    );

    await InventoryModel.create({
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

    res.json({ product: updatedDoc ? mapDoc<ProductRecord>(updatedDoc) : null });
  } catch (err) {
    next(err);
  }
}

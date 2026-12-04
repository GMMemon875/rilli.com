import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { CouponModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import type { CouponRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';

export async function validateCoupon(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const couponDoc = await CouponModel.findOne({ code: req.body.code.trim().toUpperCase() });
    if (!couponDoc || !couponDoc.isActive) {
      return res.status(400).json({ error: 'Coupon code is invalid or inactive' });
    }
    const coupon = mapDoc<CouponRecord>(couponDoc);
    const now = Date.now();
    if (new Date(coupon.startDate).getTime() > now || new Date(coupon.expiryDate).getTime() < now) {
      return res.status(400).json({ error: 'This coupon has expired or is not active yet' });
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ error: 'Coupon usage limit reached' });
    }
    if (req.user?.userId) {
      const usedByMe = (coupon.usedByUsers || []).filter((u) => u === req.user!.userId).length;
      if (usedByMe >= coupon.perCustomerLimit) {
        return res.status(400).json({ error: 'Per-customer limit reached for this coupon' });
      }
    }
    if (req.body.subtotal < coupon.minOrderAmount) {
      return res.status(400).json({
        error: `Minimum order of Rs. ${coupon.minOrderAmount.toLocaleString()} required`,
      });
    }

    let discountAmount =
      coupon.type === 'percentage'
        ? Math.round((req.body.subtotal * coupon.value) / 100)
        : coupon.value;
    if (coupon.type === 'percentage' && coupon.maxDiscount > 0) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
    discountAmount = Math.min(discountAmount, req.body.subtotal);

    res.json({
      valid: true,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discountAmount,
    });
  } catch (err) {
    next(err);
  }
}

export async function listCoupons(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const docs = await CouponModel.find().sort({ createdAt: -1 });
    res.json({ coupons: mapDocs<CouponRecord>(docs) });
  } catch (err) {
    next(err);
  }
}

export async function createCoupon(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const code = req.body.code.trim().toUpperCase();
    const existing = await CouponModel.findOne({ code });
    if (existing) return res.status(409).json({ error: 'Coupon code already exists' });

    const created = await CouponModel.create({
      ...req.body,
      code,
      usedCount: 0,
      usedByUsers: [],
    });
    const coupon = mapDoc<CouponRecord>(created);

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'CREATE_COUPON',
      entityType: 'Coupon',
      entityId: coupon.code,
      details: `Created coupon ${coupon.code}`,
    });

    res.status(201).json({ coupon });
  } catch (err) {
    next(err);
  }
}

export async function updateCoupon(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Coupon not found' });
    const patch = { ...req.body };
    if (patch.code) patch.code = patch.code.trim().toUpperCase();
    const updatedDoc = await CouponModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
    if (!updatedDoc) return res.status(404).json({ error: 'Coupon not found' });
    res.json({ coupon: mapDoc<CouponRecord>(updatedDoc) });
  } catch (err) {
    next(err);
  }
}

export async function deleteCoupon(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Coupon not found' });
    const result = await CouponModel.deleteOne({ _id: id });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Coupon not found' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
}

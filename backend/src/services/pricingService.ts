import mongoose from 'mongoose';
import { getDefaultSettingsPayload } from '../config/db.js';
import { CouponModel, ProductModel, SiteSettingsModel } from '../models/index.js';
import type { OrderItemSnapshot, ProductRecord, SiteSettingsRecord } from '../types/domain.js';
import { mapDoc } from '../utils/helpers.js';

export async function getOrInitSettings(): Promise<SiteSettingsRecord> {
  let doc = await SiteSettingsModel.findOne({ key: 'main' });
  if (!doc) {
    doc = await SiteSettingsModel.create(getDefaultSettingsPayload());
  }
  return mapDoc<SiteSettingsRecord>(doc);
}

export async function calculateOrderPricing(
  items: { productId: string; variantId?: string | null; quantity: number }[],
  city: string,
  couponCode?: string | null,
  userId?: string | null
) {
  const settings = await getOrInitSettings();
  if (!settings.storeAvailable) {
    throw Object.assign(new Error('Store checkout is temporarily paused by administrator'), { status: 503 });
  }

  const snapshots: OrderItemSnapshot[] = [];
  let subtotal = 0;

  for (const item of items) {
    const productDoc = mongoose.isValidObjectId(item.productId)
      ? await ProductModel.findById(item.productId)
      : await ProductModel.findOne({ slug: item.productId });
    const product = productDoc ? mapDoc<ProductRecord>(productDoc) : null;

    if (!product || !product.isPublished) {
      throw Object.assign(new Error(`Product ${item.productId} is no longer available`), { status: 400 });
    }

    const variant = item.variantId ? product.variants.find((v) => v.id === item.variantId) : null;
    if (item.variantId && !variant) {
      throw Object.assign(new Error(`Selected option for ${product.name} is unavailable`), { status: 400 });
    }

    const availableStock = variant ? variant.stock : product.stock;
    if (item.quantity > availableStock) {
      throw Object.assign(
        new Error(
          `Insufficient stock for ${product.name}${variant ? ` (${variant.label})` : ''}. Available: ${availableStock}`
        ),
        { status: 400 }
      );
    }

    const reg = variant ? variant.price : product.regularPrice;
    const sale = variant ? variant.salePrice : product.salePrice;
    const unitPrice = sale && sale > 0 && sale < reg ? sale : reg;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    snapshots.push({
      productId: product.id,
      variantId: variant?.id || null,
      productName: product.name,
      variantLabel: variant?.label || product.weightLabel || '',
      sku: variant?.sku || product.sku,
      image: product.images[0] || '',
      unitPrice,
      quantity: item.quantity,
      lineTotal,
    });
  }

  let discountAmount = 0;
  let appliedCoupon: string | null = null;
  if (couponCode && couponCode.trim()) {
    const couponDoc = await CouponModel.findOne({ code: couponCode.trim().toUpperCase() });
    if (!couponDoc || !couponDoc.isActive) {
      throw Object.assign(new Error('Coupon code is invalid or inactive'), { status: 400 });
    }
    const now = Date.now();
    if (new Date(couponDoc.startDate).getTime() > now || new Date(couponDoc.expiryDate).getTime() < now) {
      throw Object.assign(new Error('This coupon has expired or is not yet active'), { status: 400 });
    }
    if (couponDoc.usedCount >= couponDoc.usageLimit) {
      throw Object.assign(new Error('Coupon usage limit has been reached'), { status: 400 });
    }
    if (userId) {
      const userUses = (couponDoc.usedByUsers || []).filter((u: string) => u === userId).length;
      if (userUses >= couponDoc.perCustomerLimit) {
        throw Object.assign(new Error('You have reached the usage limit for this coupon'), { status: 400 });
      }
    }
    if (subtotal < couponDoc.minOrderAmount) {
      throw Object.assign(
        new Error(`Minimum order amount of Rs. ${couponDoc.minOrderAmount.toLocaleString()} required for ${couponDoc.code}`),
        { status: 400 }
      );
    }
    if (couponDoc.type === 'percentage') {
      discountAmount = Math.round((subtotal * couponDoc.value) / 100);
      if (couponDoc.maxDiscount > 0) discountAmount = Math.min(discountAmount, couponDoc.maxDiscount);
    } else {
      discountAmount = Math.min(subtotal, couponDoc.value);
    }
    appliedCoupon = couponDoc.code;
  }

  const netAfterDiscount = Math.max(0, subtotal - discountAmount);
  const matchedCity = settings.cityDeliveryFees.find(
    (c) => c.city.toLowerCase() === city.trim().toLowerCase()
  );
  const cityFee = matchedCity ? matchedCity.fee : settings.defaultDeliveryFee;
  const deliveryFee = netAfterDiscount >= settings.freeDeliveryThreshold ? 0 : cityFee;
  const taxAmount = settings.taxPercent > 0 ? Math.round((netAfterDiscount * settings.taxPercent) / 100) : 0;
  const totalAmount = netAfterDiscount + deliveryFee + taxAmount;

  return {
    snapshots,
    subtotal,
    discountAmount,
    couponCode: appliedCoupon,
    deliveryFee,
    taxAmount,
    totalAmount,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
  };
}

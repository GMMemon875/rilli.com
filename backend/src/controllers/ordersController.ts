import crypto from 'crypto';
import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  CartModel,
  CouponModel,
  InventoryModel,
  OrderModel,
  PaymentModel,
  ProductModel,
} from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../services/emailService.js';
import { createPaymentSession } from '../services/paymentGateway.js';
import { calculateOrderPricing, getOrInitSettings } from '../services/pricingService.js';
import type { OrderRecord, OrderStatus, ProductRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';

async function findOrderDoc(idOrNumber: string) {
  if (mongoose.isValidObjectId(idOrNumber)) {
    return OrderModel.findById(idOrNumber);
  }
  return OrderModel.findOne({ orderNumber: idOrNumber });
}

export async function previewOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const pricing = await calculateOrderPricing(
      req.body.items,
      req.body.city,
      req.body.couponCode,
      req.user?.userId || null
    );
    res.json(pricing);
  } catch (err) {
    next(err);
  }
}

export async function createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const existingDupDoc = await OrderModel.findOne({ idempotencyKey: req.body.idempotencyKey });
    if (existingDupDoc) {
      return res.json({ order: mapDoc<OrderRecord>(existingDupDoc), duplicatePrevented: true });
    }

    if (req.body.paymentMethod === 'bank_transfer' && !req.body.bankTransferRef?.trim()) {
      return res.status(400).json({ error: 'Please provide your bank transfer reference / transaction ID' });
    }

    const pricing = await calculateOrderPricing(
      req.body.items,
      req.body.shippingAddress.city,
      req.body.couponCode,
      req.user?.userId || null
    );

    const settings = await getOrInitSettings();
    const orderNumber = `RLL-${new Date().getFullYear().toString().slice(-2)}${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    for (const item of pricing.snapshots) {
      const productDoc = await ProductModel.findById(item.productId);
      if (!productDoc) continue;
      const product = mapDoc<ProductRecord>(productDoc);

      if (item.variantId) {
        const nextVariants = [];
        for (const v of product.variants) {
          if (v.id !== item.variantId) {
            nextVariants.push(v);
            continue;
          }
          const prev = v.stock;
          const next = Math.max(0, prev - item.quantity);
          await InventoryModel.create({
            productId: product.id,
            productName: product.name,
            variantId: v.id,
            variantLabel: v.label,
            changeAmount: -item.quantity,
            previousStock: prev,
            newStock: next,
            reason: `Order ${orderNumber}`,
            actorName: req.body.shippingAddress.fullName,
          });
          nextVariants.push({ ...v, stock: next });
        }
        const totalVariantStock = nextVariants.reduce((s, v) => s + v.stock, 0);
        await ProductModel.findByIdAndUpdate(product.id, {
          $set: {
            variants: nextVariants,
            stock: totalVariantStock,
            salesCount: product.salesCount + item.quantity,
          },
        });
      } else {
        const prev = product.stock;
        const next = Math.max(0, prev - item.quantity);
        await ProductModel.findByIdAndUpdate(product.id, {
          $set: {
            stock: next,
            salesCount: product.salesCount + item.quantity,
          },
        });
        await InventoryModel.create({
          productId: product.id,
          productName: product.name,
          variantId: null,
          variantLabel: '',
          changeAmount: -item.quantity,
          previousStock: prev,
          newStock: next,
          reason: `Order ${orderNumber}`,
          actorName: req.body.shippingAddress.fullName,
        });
      }
    }

    if (pricing.couponCode) {
      const couponDoc = await CouponModel.findOne({ code: pricing.couponCode });
      if (couponDoc) {
        couponDoc.usedCount += 1;
        if (req.user?.userId) couponDoc.usedByUsers.push(req.user.userId);
        await couponDoc.save();
      }
    }

    const initialOrderStatus: OrderStatus =
      req.body.paymentMethod === 'cod' && settings.autoConfirmCod ? 'Confirmed' : 'Pending';
    const initialPaymentStatus =
      req.body.paymentMethod === 'bank_transfer' ? 'Awaiting Verification' : 'Pending';

    const createdOrder = await OrderModel.create({
      orderNumber,
      idempotencyKey: req.body.idempotencyKey,
      userId: req.user?.userId || null,
      customerName: req.body.shippingAddress.fullName.trim(),
      customerEmail: req.body.shippingAddress.email.toLowerCase().trim(),
      customerPhone: req.body.shippingAddress.phone.trim(),
      shippingAddress: {
        ...req.body.shippingAddress,
        email: req.body.shippingAddress.email.toLowerCase().trim(),
      },
      orderNotes: req.body.orderNotes.trim(),
      items: pricing.snapshots,
      subtotal: pricing.subtotal,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.couponCode,
      deliveryFee: pricing.deliveryFee,
      totalAmount: pricing.totalAmount,
      paymentMethod: req.body.paymentMethod,
      paymentStatus: initialPaymentStatus,
      orderStatus: initialOrderStatus,
      statusHistory: [
        {
          status: initialOrderStatus,
          note:
            req.body.paymentMethod === 'bank_transfer'
              ? 'Order placed — awaiting manual bank transfer verification'
              : req.body.paymentMethod === 'cod'
              ? 'Order placed with Cash on Delivery'
              : 'Order created — awaiting online gateway payment verification',
          changedBy: 'System',
          changedAt: new Date(),
        },
      ],
      courierName: '',
      trackingNumber: '',
      internalNotes: '',
      bankTransferRef: req.body.bankTransferRef || '',
      bankReceiptUrl: req.body.bankReceiptUrl || '',
    });

    const order = mapDoc<OrderRecord>(createdOrder);

    await PaymentModel.create({
      orderId: order.id,
      orderNumber: order.orderNumber,
      method: req.body.paymentMethod,
      provider:
        req.body.paymentMethod === 'cod'
          ? 'Cash on Delivery'
          : req.body.paymentMethod === 'bank_transfer'
          ? 'Manual Bank Transfer'
          : req.body.paymentMethod === 'payfast_sandbox'
          ? 'PayFast Pakistan'
          : 'Safepay Pakistan',
      amount: order.totalAmount,
      status: initialPaymentStatus,
      transactionId: req.body.bankTransferRef ? `BT-${req.body.bankTransferRef}` : '',
      reference: req.body.bankTransferRef || order.orderNumber,
    });

    const cartOwner = req.user?.userId
      ? `user:${req.user.userId}`
      : `guest:${String(req.headers['x-cart-session'] || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '')}`;
    await CartModel.findOneAndUpdate({ ownerKey: cartOwner }, { $set: { items: [] } }, { upsert: true });

    await sendOrderConfirmationEmail(
      order.customerEmail,
      order.orderNumber,
      order.customerName,
      order.totalAmount
    );

    const paymentSession =
      req.body.paymentMethod === 'safepay_sandbox' || req.body.paymentMethod === 'payfast_sandbox'
        ? createPaymentSession(order, req.body.paymentMethod)
        : null;

    res.status(201).json({ order, paymentSession });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const docs = await OrderModel.find({
      $or: [{ userId: req.user!.userId }, { customerEmail: req.user!.email.toLowerCase() }],
    }).sort({ createdAt: -1 });
    res.json({ orders: mapDocs<OrderRecord>(docs) });
  } catch (err) {
    next(err);
  }
}

export async function trackOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').replace(/\D/g, '');
    if (!orderNumber) return res.status(400).json({ error: 'Order number is required' });

    const doc = await findOrderDoc(orderNumber);
    if (!doc) return res.status(404).json({ error: 'No order found with this order number' });
    const order = mapDoc<OrderRecord>(doc);

    const isOwner = req.user && (order.userId === req.user.userId || req.user.role === 'admin');
    const orderPhoneDigits = order.customerPhone.replace(/\D/g, '');
    const phoneMatches = phone.length >= 4 && orderPhoneDigits.endsWith(phone.slice(-4));

    if (!isOwner && !phoneMatches) {
      return res.status(403).json({
        error: 'Enter the registered mobile number (at least last 4 digits) or sign in to view tracking details.',
      });
    }

    res.json({
      tracking: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        totalAmount: order.totalAmount,
        city: order.shippingAddress.city,
        province: order.shippingAddress.province,
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
        statusHistory: order.statusHistory,
        items: order.items.map((i) => ({
          productName: i.productName,
          variantLabel: i.variantLabel,
          quantity: i.quantity,
          lineTotal: i.lineTotal,
          image: i.image,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const docs = await OrderModel.find().sort({ createdAt: -1 });
    let orders = mapDocs<OrderRecord>(docs);
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const paymentMethod = String(req.query.paymentMethod || '').trim();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();

    if (search) {
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(search) ||
          o.customerName.toLowerCase().includes(search) ||
          o.customerPhone.toLowerCase().includes(search) ||
          o.customerEmail.toLowerCase().includes(search)
      );
    }
    if (status && status !== 'all') orders = orders.filter((o) => o.orderStatus === status);
    if (paymentMethod && paymentMethod !== 'all') orders = orders.filter((o) => o.paymentMethod === paymentMethod);
    if (from) orders = orders.filter((o) => o.createdAt >= from);
    if (to) orders = orders.filter((o) => o.createdAt <= `${to}T23:59:59.999Z`);

    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const doc = await findOrderDoc(String(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Order not found' });
    const order = mapDoc<OrderRecord>(doc);
    if (req.user!.role !== 'admin' && order.userId !== req.user!.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const doc = await findOrderDoc(String(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Order not found' });
    const order = mapDoc<OrderRecord>(doc);

    const prevStatus = order.orderStatus;
    const nextStatus = req.body.orderStatus;

    const wasActive = !['Cancelled', 'Returned'].includes(prevStatus);
    const nowRestorable = ['Cancelled', 'Returned'].includes(nextStatus);
    if (wasActive && nowRestorable) {
      for (const item of order.items) {
        const productDoc = await ProductModel.findById(item.productId);
        if (!productDoc) continue;
        const product = mapDoc<ProductRecord>(productDoc);

        if (item.variantId) {
          const nextVariants = [];
          for (const v of product.variants) {
            if (v.id !== item.variantId) {
              nextVariants.push(v);
              continue;
            }
            const prev = v.stock;
            const restored = prev + item.quantity;
            await InventoryModel.create({
              productId: product.id,
              productName: product.name,
              variantId: v.id,
              variantLabel: v.label,
              changeAmount: item.quantity,
              previousStock: prev,
              newStock: restored,
              reason: `Restored from ${nextStatus} Order ${order.orderNumber}`,
              actorName: req.user!.name,
            });
            nextVariants.push({ ...v, stock: restored });
          }
          await ProductModel.findByIdAndUpdate(product.id, {
            $set: {
              variants: nextVariants,
              stock: nextVariants.reduce((s, v) => s + v.stock, 0),
            },
          });
        } else {
          const prev = product.stock;
          const restored = prev + item.quantity;
          await ProductModel.findByIdAndUpdate(product.id, { $set: { stock: restored } });
          await InventoryModel.create({
            productId: product.id,
            productName: product.name,
            variantId: null,
            variantLabel: '',
            changeAmount: item.quantity,
            previousStock: prev,
            newStock: restored,
            reason: `Restored from ${nextStatus} Order ${order.orderNumber}`,
            actorName: req.user!.name,
          });
        }
      }
    }

    const history = [
      ...order.statusHistory,
      {
        status: nextStatus,
        note: req.body.note || `Status updated to ${nextStatus}`,
        changedBy: req.user!.email,
        changedAt: new Date().toISOString(),
      },
    ];

    const updatedDoc = await OrderModel.findByIdAndUpdate(
      order.id,
      {
        $set: {
          orderStatus: nextStatus,
          courierName: req.body.courierName !== undefined ? req.body.courierName : order.courierName,
          trackingNumber: req.body.trackingNumber !== undefined ? req.body.trackingNumber : order.trackingNumber,
          internalNotes: req.body.internalNotes !== undefined ? req.body.internalNotes : order.internalNotes,
          statusHistory: history,
        },
      },
      { new: true }
    );

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_ORDER_STATUS',
      entityType: 'Order',
      entityId: order.orderNumber,
      details: `${prevStatus} -> ${nextStatus}`,
    });

    await sendOrderStatusEmail(order.customerEmail, order.orderNumber, nextStatus, req.body.note);

    res.json({ order: updatedDoc ? mapDoc<OrderRecord>(updatedDoc) : null });
  } catch (err) {
    next(err);
  }
}

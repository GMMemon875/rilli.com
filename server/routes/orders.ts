import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, optionalAuth, requireAdmin, requireAuth, validateBody } from '../middleware/auth.ts';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../services/emailService.ts';
import { createPaymentSession } from '../services/paymentGateway.ts';
import type { OrderItemSnapshot, OrderStatus } from '../types/domain.ts';

const router = Router();

const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional().default(null),
  quantity: z.number().int().min(1).max(50),
});

const orderPreviewSchema = z.object({
  items: z.array(checkoutItemSchema).min(1),
  city: z.string().min(2),
  couponCode: z.string().optional().nullable(),
});

const createOrderSchema = z.object({
  idempotencyKey: z.string().min(8).max(100),
  items: z.array(checkoutItemSchema).min(1),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    phone: z.string().min(7),
    email: z.string().email(),
    province: z.string().min(2),
    city: z.string().min(2),
    streetAddress: z.string().min(5),
    postalCode: z.string().optional().default(''),
  }),
  orderNotes: z.string().max(500).optional().default(''),
  couponCode: z.string().optional().nullable(),
  paymentMethod: z.enum(['cod', 'bank_transfer', 'safepay_sandbox', 'payfast_sandbox']),
  bankTransferRef: z.string().max(120).optional().default(''),
  bankReceiptUrl: z.string().max(2_800_000).optional().default(''),
});

async function calculatePricing(
  items: { productId: string; variantId?: string | null; quantity: number }[],
  city: string,
  couponCode?: string | null,
  userId?: string | null
) {
  const settings = await db.getSettings();
  if (!settings.storeAvailable) {
    throw Object.assign(new Error('Store checkout is temporarily paused by administrator'), { status: 503 });
  }

  const snapshots: OrderItemSnapshot[] = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await db.findProductByIdOrSlug(item.productId);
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
        new Error(`Insufficient stock for ${product.name}${variant ? ` (${variant.label})` : ''}. Available: ${availableStock}`),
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
    const coupon = await db.findCouponByCode(couponCode.trim().toUpperCase());
    if (!coupon || !coupon.isActive) {
      throw Object.assign(new Error('Coupon code is invalid or inactive'), { status: 400 });
    }
    const now = Date.now();
    if (new Date(coupon.startDate).getTime() > now || new Date(coupon.expiryDate).getTime() < now) {
      throw Object.assign(new Error('This coupon has expired or is not yet active'), { status: 400 });
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw Object.assign(new Error('Coupon usage limit has been reached'), { status: 400 });
    }
    if (userId) {
      const userUses = (coupon.usedByUsers || []).filter((u) => u === userId).length;
      if (userUses >= coupon.perCustomerLimit) {
        throw Object.assign(new Error('You have reached the usage limit for this coupon'), { status: 400 });
      }
    }
    if (subtotal < coupon.minOrderAmount) {
      throw Object.assign(
        new Error(`Minimum order amount of Rs. ${coupon.minOrderAmount.toLocaleString()} required for ${coupon.code}`),
        { status: 400 }
      );
    }
    if (coupon.type === 'percentage') {
      discountAmount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount > 0) discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    } else {
      discountAmount = Math.min(subtotal, coupon.value);
    }
    appliedCoupon = coupon.code;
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

router.post('/preview', optionalAuth, validateBody(orderPreviewSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const pricing = await calculatePricing(
      req.body.items,
      req.body.city,
      req.body.couponCode,
      req.user?.userId || null
    );
    res.json(pricing);
  } catch (err) {
    next(err);
  }
});

router.post('/', optionalAuth, validateBody(createOrderSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const existingDup = await db.findOrderByIdempotency(req.body.idempotencyKey);
    if (existingDup) {
      return res.json({ order: existingDup, duplicatePrevented: true });
    }

    if (req.body.paymentMethod === 'bank_transfer' && !req.body.bankTransferRef?.trim()) {
      return res.status(400).json({ error: 'Please provide your bank transfer reference / transaction ID' });
    }

    const pricing = await calculatePricing(
      req.body.items,
      req.body.shippingAddress.city,
      req.body.couponCode,
      req.user?.userId || null
    );

    const settings = await db.getSettings();
    const orderNumber = `RLL-${new Date().getFullYear().toString().slice(-2)}${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    // Deduct stock atomically and log inventory movement
    for (const item of pricing.snapshots) {
      const product = await db.findProductByIdOrSlug(item.productId);
      if (!product) continue;

      if (item.variantId) {
        const nextVariants = product.variants.map((v) => {
          if (v.id !== item.variantId) return v;
          const prev = v.stock;
          const next = Math.max(0, prev - item.quantity);
          db.addInventoryLog({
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
          return { ...v, stock: next };
        });
        const totalVariantStock = nextVariants.reduce((s, v) => s + v.stock, 0);
        await db.updateProduct(product.id, {
          variants: nextVariants,
          stock: totalVariantStock,
          salesCount: product.salesCount + item.quantity,
        });
      } else {
        const prev = product.stock;
        const next = Math.max(0, prev - item.quantity);
        await db.updateProduct(product.id, {
          stock: next,
          salesCount: product.salesCount + item.quantity,
        });
        await db.addInventoryLog({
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

    // Record coupon usage
    if (pricing.couponCode) {
      const coupon = await db.findCouponByCode(pricing.couponCode);
      if (coupon) {
        const usedByUsers = [...(coupon.usedByUsers || [])];
        if (req.user?.userId) usedByUsers.push(req.user.userId);
        await db.updateCoupon(coupon.id, { usedCount: coupon.usedCount + 1, usedByUsers });
      }
    }

    const initialOrderStatus: OrderStatus =
      req.body.paymentMethod === 'cod' && settings.autoConfirmCod ? 'Confirmed' : 'Pending';
    const initialPaymentStatus =
      req.body.paymentMethod === 'bank_transfer' ? 'Awaiting Verification' : 'Pending';

    const order = await db.createOrder({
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
          changedAt: new Date().toISOString(),
        },
      ],
      courierName: '',
      trackingNumber: '',
      internalNotes: '',
      bankTransferRef: req.body.bankTransferRef || '',
      bankReceiptUrl: req.body.bankReceiptUrl || '',
    });

    await db.createPayment({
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

    // Clear user/guest cart
    const cartOwner = req.user?.userId
      ? `user:${req.user.userId}`
      : `guest:${String(req.headers['x-cart-session'] || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '')}`;
    await db.saveCart(cartOwner, []);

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
});

router.get('/my', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const all = await db.listOrders();
    const mine = all.filter(
      (o) => o.userId === req.user!.userId || o.customerEmail === req.user!.email.toLowerCase()
    );
    res.json({ orders: mine });
  } catch (err) {
    next(err);
  }
});

router.get('/track', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').replace(/\D/g, '');
    if (!orderNumber) return res.status(400).json({ error: 'Order number is required' });

    const order = await db.findOrderById(orderNumber);
    if (!order) return res.status(404).json({ error: 'No order found with this order number' });

    const isOwner = req.user && (order.userId === req.user.userId || req.user.role === 'admin');
    const orderPhoneDigits = order.customerPhone.replace(/\D/g, '');
    const phoneMatches = phone.length >= 4 && orderPhoneDigits.endsWith(phone.slice(-4));

    if (!isOwner && !phoneMatches) {
      return res.status(403).json({
        error: 'Enter the registered mobile number (at least last 4 digits) or sign in to view tracking details.',
      });
    }

    // Safe tracking payload without exposing full street address to non-authenticated phone lookups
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
});

router.get('/', requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    let orders = await db.listOrders();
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
});

router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const order = await db.findOrderById(String(req.params.id));
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (req.user!.role !== 'admin' && order.userId !== req.user!.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  requireAdmin,
  validateBody(
    z.object({
      orderStatus: z.enum(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned']),
      note: z.string().max(300).optional().default(''),
      courierName: z.string().max(100).optional(),
      trackingNumber: z.string().max(100).optional(),
      internalNotes: z.string().max(500).optional(),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const order = await db.findOrderById(String(req.params.id));
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const prevStatus = order.orderStatus;
      const nextStatus = req.body.orderStatus;

      // Restore stock if transitioning from active state into Cancelled/Returned
      const wasActive = !['Cancelled', 'Returned'].includes(prevStatus);
      const nowRestorable = ['Cancelled', 'Returned'].includes(nextStatus);
      if (wasActive && nowRestorable) {
        for (const item of order.items) {
          const product = await db.findProductByIdOrSlug(item.productId);
          if (!product) continue;
          if (item.variantId) {
            const nextVariants = product.variants.map((v) => {
              if (v.id !== item.variantId) return v;
              const prev = v.stock;
              const restored = prev + item.quantity;
              db.addInventoryLog({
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
              return { ...v, stock: restored };
            });
            await db.updateProduct(product.id, {
              variants: nextVariants,
              stock: nextVariants.reduce((s, v) => s + v.stock, 0),
            });
          } else {
            const prev = product.stock;
            const restored = prev + item.quantity;
            await db.updateProduct(product.id, { stock: restored });
            await db.addInventoryLog({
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

      const updated = await db.updateOrder(order.id, {
        orderStatus: nextStatus,
        courierName: req.body.courierName !== undefined ? req.body.courierName : order.courierName,
        trackingNumber: req.body.trackingNumber !== undefined ? req.body.trackingNumber : order.trackingNumber,
        internalNotes: req.body.internalNotes !== undefined ? req.body.internalNotes : order.internalNotes,
        statusHistory: history,
      });

      await db.addAdminLog({
        adminId: req.user!.userId,
        adminEmail: req.user!.email,
        action: 'UPDATE_ORDER_STATUS',
        entityType: 'Order',
        entityId: order.orderNumber,
        details: `${prevStatus} -> ${nextStatus}`,
      });

      await sendOrderStatusEmail(order.customerEmail, order.orderNumber, nextStatus, req.body.note);

      res.json({ order: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

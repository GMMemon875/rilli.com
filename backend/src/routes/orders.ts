import { Router } from 'express';
import { z } from 'zod';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  listOrders,
  previewOrder,
  trackOrder,
  updateOrderStatus,
} from '../controllers/ordersController.js';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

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

router.use(requireDb);

router.post('/preview', optionalAuth, validateBody(orderPreviewSchema), previewOrder);
router.post('/', optionalAuth, validateBody(createOrderSchema), createOrder);
router.get('/my', requireAuth, getMyOrders);
router.get('/track', optionalAuth, trackOrder);
router.get('/', requireAdmin, listOrders);
router.get('/:id', requireAuth, getOrderById);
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
  updateOrderStatus
);

export default router;

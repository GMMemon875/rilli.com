import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAdmin, validateBody } from '../middleware/auth.ts';
import { createPaymentSession, verifyGatewaySignature } from '../services/paymentGateway.ts';

const router = Router();

router.post(
  '/session',
  validateBody(z.object({ orderId: z.string().min(1) })),
  async (req, res, next) => {
    try {
      const order = await db.findOrderById(req.body.orderId);
      if (!order) return res.status(404).json({ error: 'Order not found' });
      if (order.paymentStatus === 'Paid') {
        return res.status(400).json({ error: 'Order has already been paid' });
      }
      const session = createPaymentSession(order, order.paymentMethod);
      res.json({ session });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/verify-sandbox',
  validateBody(
    z.object({
      orderId: z.string().min(1),
      sessionId: z.string().min(1),
      signature: z.string().min(1),
      outcome: z.enum(['paid', 'failed']),
    })
  ),
  async (req, res, next) => {
    try {
      const order = await db.findOrderById(req.body.orderId);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const payload = `${order.id}:${order.orderNumber}:${order.totalAmount}:${req.body.sessionId}`;
      if (!verifyGatewaySignature(payload, req.body.signature)) {
        return res.status(403).json({ error: 'Invalid gateway signature' });
      }

      if (order.paymentStatus === 'Paid') {
        return res.json({ order, duplicateTransactionPrevented: true });
      }

      const txId = `SBX-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
      const existingTx = await db.findPaymentByTransactionId(txId);
      if (existingTx) {
        return res.status(409).json({ error: 'Duplicate transaction detected' });
      }

      const paymentRecord = await db.findPaymentByOrderId(order.id);
      const nextPayStatus = req.body.outcome === 'paid' ? 'Paid' : 'Failed';

      if (paymentRecord) {
        await db.updatePayment(paymentRecord.id, {
          status: nextPayStatus,
          transactionId: txId,
          verifiedAt: req.body.outcome === 'paid' ? new Date().toISOString() : undefined,
        });
      }

      const nextOrderStatus = req.body.outcome === 'paid' && order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus;
      const updatedOrder = await db.updateOrder(order.id, {
        paymentStatus: nextPayStatus,
        orderStatus: nextOrderStatus,
        statusHistory: [
          ...order.statusHistory,
          {
            status: nextOrderStatus,
            note:
              req.body.outcome === 'paid'
                ? `Sandbox gateway verified (${txId})`
                : `Sandbox gateway payment failed (${txId})`,
            changedBy: 'Payment Gateway',
            changedAt: new Date().toISOString(),
          },
        ],
      });

      res.json({ order: updatedOrder, transactionId: txId, status: nextPayStatus });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/webhook', async (req, res, next) => {
  try {
    const signature = String(req.headers['x-gateway-signature'] || '');
    const rawPayload = JSON.stringify(req.body || {});
    if (!verifyGatewaySignature(rawPayload, signature)) {
      return res.status(401).json({ error: 'Webhook signature verification failed' });
    }
    const { orderNumber, transactionId, status } = req.body;
    const order = await db.findOrderById(String(orderNumber || ''));
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const existingTx = await db.findPaymentByTransactionId(String(transactionId || ''));
    if (existingTx && existingTx.status === 'Paid') {
      return res.json({ received: true, duplicateIgnored: true });
    }

    const mappedStatus = status === 'PAID' ? 'Paid' : 'Failed';
    const payment = await db.findPaymentByOrderId(order.id);
    if (payment) {
      await db.updatePayment(payment.id, {
        status: mappedStatus,
        transactionId: String(transactionId),
        verifiedAt: mappedStatus === 'Paid' ? new Date().toISOString() : undefined,
      });
    }
    await db.updateOrder(order.id, {
      paymentStatus: mappedStatus,
      orderStatus: mappedStatus === 'Paid' && order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus,
    });
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const payments = await db.listPayments();
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  requireAdmin,
  validateBody(
    z.object({
      status: z.enum(['Pending', 'Awaiting Verification', 'Paid', 'Failed', 'Refunded', 'Partially Refunded']),
      reference: z.string().max(120).optional(),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const payments = await db.listPayments();
      const payment = payments.find((p) => p.id === req.params.id);
      if (!payment) return res.status(404).json({ error: 'Payment record not found' });

      const updated = await db.updatePayment(payment.id, {
        status: req.body.status,
        reference: req.body.reference ?? payment.reference,
        verifiedAt: req.body.status === 'Paid' ? new Date().toISOString() : payment.verifiedAt,
      });

      const order = await db.findOrderById(payment.orderId);
      if (order) {
        const nextOrderStatus =
          req.body.status === 'Paid' && order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus;
        await db.updateOrder(order.id, {
          paymentStatus: req.body.status,
          orderStatus: nextOrderStatus,
          statusHistory: [
            ...order.statusHistory,
            {
              status: nextOrderStatus,
              note: `Payment marked ${req.body.status} by admin`,
              changedBy: req.user!.email,
              changedAt: new Date().toISOString(),
            },
          ],
        });
      }

      await db.addAdminLog({
        adminId: req.user!.userId,
        adminEmail: req.user!.email,
        action: 'UPDATE_PAYMENT_STATUS',
        entityType: 'Payment',
        entityId: payment.orderNumber,
        details: `Payment status updated to ${req.body.status}`,
      });

      res.json({ payment: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { OrderModel, PaymentModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import { createPaymentSession, verifyGatewaySignature } from '../services/paymentGateway.js';
import type { OrderRecord, PaymentRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';

export async function createGatewaySession(req: Request, res: Response, next: NextFunction) {
  try {
    const orderDoc = mongoose.isValidObjectId(req.body.orderId)
      ? await OrderModel.findById(req.body.orderId)
      : await OrderModel.findOne({ orderNumber: req.body.orderId });
    if (!orderDoc) return res.status(404).json({ error: 'Order not found' });
    const order = mapDoc<OrderRecord>(orderDoc);
    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({ error: 'Order has already been paid' });
    }
    const session = createPaymentSession(order, order.paymentMethod);
    res.json({ session });
  } catch (err) {
    next(err);
  }
}

export async function verifySandboxPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const orderDoc = mongoose.isValidObjectId(req.body.orderId)
      ? await OrderModel.findById(req.body.orderId)
      : await OrderModel.findOne({ orderNumber: req.body.orderId });
    if (!orderDoc) return res.status(404).json({ error: 'Order not found' });
    const order = mapDoc<OrderRecord>(orderDoc);

    const payload = `${order.id}:${order.orderNumber}:${order.totalAmount}:${req.body.sessionId}`;
    if (!verifyGatewaySignature(payload, req.body.signature)) {
      return res.status(403).json({ error: 'Invalid gateway signature' });
    }

    if (order.paymentStatus === 'Paid') {
      return res.json({ order, duplicateTransactionPrevented: true });
    }

    const txId = `SBX-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const existingTx = await PaymentModel.findOne({ transactionId: txId });
    if (existingTx) {
      return res.status(409).json({ error: 'Duplicate transaction detected' });
    }

    const nextPayStatus = req.body.outcome === 'paid' ? 'Paid' : 'Failed';
    await PaymentModel.findOneAndUpdate(
      { orderId: order.id },
      {
        $set: {
          status: nextPayStatus,
          transactionId: txId,
          verifiedAt: req.body.outcome === 'paid' ? new Date() : undefined,
        },
      }
    );

    const nextOrderStatus = req.body.outcome === 'paid' && order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus;
    const updatedOrderDoc = await OrderModel.findByIdAndUpdate(
      order.id,
      {
        $set: {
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
              changedAt: new Date(),
            },
          ],
        },
      },
      { new: true }
    );

    res.json({
      order: updatedOrderDoc ? mapDoc<OrderRecord>(updatedOrderDoc) : order,
      transactionId: txId,
      status: nextPayStatus,
    });
  } catch (err) {
    next(err);
  }
}

export async function handlePaymentWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const signature = String(req.headers['x-gateway-signature'] || '');
    const rawPayload = JSON.stringify(req.body || {});
    if (!verifyGatewaySignature(rawPayload, signature)) {
      return res.status(401).json({ error: 'Webhook signature verification failed' });
    }

    const { orderNumber, transactionId, status } = req.body;
    const orderDoc = await OrderModel.findOne({ orderNumber: String(orderNumber || '') });
    if (!orderDoc) return res.status(404).json({ error: 'Order not found' });
    const order = mapDoc<OrderRecord>(orderDoc);

    const existingTx = transactionId ? await PaymentModel.findOne({ transactionId: String(transactionId) }) : null;
    if (existingTx && existingTx.status === 'Paid') {
      return res.json({ received: true, duplicateIgnored: true });
    }

    const mappedStatus = status === 'PAID' ? 'Paid' : 'Failed';
    await PaymentModel.findOneAndUpdate(
      { orderId: order.id },
      {
        $set: {
          status: mappedStatus,
          transactionId: String(transactionId || ''),
          verifiedAt: mappedStatus === 'Paid' ? new Date() : undefined,
        },
      }
    );

    await OrderModel.findByIdAndUpdate(order.id, {
      $set: {
        paymentStatus: mappedStatus,
        orderStatus: mappedStatus === 'Paid' && order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus,
      },
    });
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}

export async function listPayments(_req: Request, res: Response, next: NextFunction) {
  try {
    const docs = await PaymentModel.find().sort({ createdAt: -1 });
    res.json({ payments: mapDocs<PaymentRecord>(docs) });
  } catch (err) {
    next(err);
  }
}

export async function updatePaymentStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Payment record not found' });
    const paymentDoc = await PaymentModel.findById(id);
    if (!paymentDoc) return res.status(404).json({ error: 'Payment record not found' });

    paymentDoc.status = req.body.status;
    if (req.body.reference !== undefined) paymentDoc.reference = req.body.reference;
    if (req.body.status === 'Paid') paymentDoc.verifiedAt = new Date();
    await paymentDoc.save();

    const payment = mapDoc<PaymentRecord>(paymentDoc);

    const orderDoc = await OrderModel.findById(payment.orderId);
    if (orderDoc) {
      const order = mapDoc<OrderRecord>(orderDoc);
      const nextOrderStatus =
        req.body.status === 'Paid' && order.orderStatus === 'Pending' ? 'Confirmed' : order.orderStatus;
      await OrderModel.findByIdAndUpdate(order.id, {
        $set: {
          paymentStatus: req.body.status,
          orderStatus: nextOrderStatus,
          statusHistory: [
            ...order.statusHistory,
            {
              status: nextOrderStatus,
              note: `Payment marked ${req.body.status} by admin`,
              changedBy: req.user!.email,
              changedAt: new Date(),
            },
          ],
        },
      });
    }

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_PAYMENT_STATUS',
      entityType: 'Payment',
      entityId: payment.orderNumber,
      details: `Payment status updated to ${req.body.status}`,
    });

    res.json({ payment });
  } catch (err) {
    next(err);
  }
}

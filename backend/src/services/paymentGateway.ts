import crypto from 'crypto';
import { env, isLiveGatewayConfigured } from '../config/env.js';
import type { OrderRecord, PaymentMethod } from '../types/domain.js';

export interface PaymentSessionResult {
  sessionId: string;
  provider: string;
  mode: 'sandbox' | 'live';
  signature: string;
  checkoutUrl: string;
  amount: number;
  currency: string;
}

export function createGatewaySignature(payload: string): string {
  const secret = env.payment.safepaySecretKey || env.payment.payfastSecuredKey || env.payment.safepayWebhookSecret;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyGatewaySignature(payload: string, signature: string): boolean {
  if (!signature) return false;
  const expected = createGatewaySignature(payload);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signature, 'utf8'));
  } catch {
    return false;
  }
}

export function createPaymentSession(order: OrderRecord, method: PaymentMethod): PaymentSessionResult {
  const live = isLiveGatewayConfigured();
  const provider =
    method === 'payfast_sandbox' ? 'PayFast Pakistan' : method === 'safepay_sandbox' ? 'Safepay Pakistan' : 'Sandbox';
  const sessionId = `sess_${crypto.randomBytes(8).toString('hex')}`;
  const payload = `${order.id}:${order.orderNumber}:${order.totalAmount}:${sessionId}`;
  const signature = createGatewaySignature(payload);

  return {
    sessionId,
    provider,
    mode: live ? 'live' : 'sandbox',
    signature,
    checkoutUrl: `/checkout?paymentSession=${sessionId}&orderId=${order.id}`,
    amount: order.totalAmount,
    currency: 'PKR',
  };
}

import { Router } from 'express';
import { z } from 'zod';
import {
  createGatewaySession,
  handlePaymentWebhook,
  listPayments,
  updatePaymentStatus,
  verifySandboxPayment,
} from '../controllers/paymentsController.js';
import { requireAdmin } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireDb);

router.post('/session', validateBody(z.object({ orderId: z.string().min(1) })), createGatewaySession);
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
  verifySandboxPayment
);
router.post('/webhook', handlePaymentWebhook);
router.get('/', requireAdmin, listPayments);
router.patch(
  '/:id/status',
  requireAdmin,
  validateBody(
    z.object({
      status: z.enum(['Pending', 'Awaiting Verification', 'Paid', 'Failed', 'Refunded', 'Partially Refunded']),
      reference: z.string().max(120).optional(),
    })
  ),
  updatePaymentStatus
);

export default router;

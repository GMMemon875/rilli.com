import { Router } from 'express';
import { z } from 'zod';
import {
  getAdminOverview,
  listAdminCustomers,
  updateCustomerStatus,
} from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireDb, requireAdmin);

router.get('/overview', getAdminOverview);
router.get('/customers', listAdminCustomers);
router.patch(
  '/customers/:id/status',
  validateBody(z.object({ status: z.enum(['active', 'blocked']) })),
  updateCustomerStatus
);

export default router;

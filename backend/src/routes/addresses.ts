import { Router } from 'express';
import { z } from 'zod';
import {
  createAddress,
  deleteAddress,
  listAddresses,
} from '../controllers/addressesController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const addressSchema = z.object({
  label: z.string().min(1).max(40).default('Home'),
  fullName: z.string().min(2).max(80),
  phone: z.string().min(7).max(20),
  province: z.string().min(2).max(60),
  city: z.string().min(2).max(60),
  streetAddress: z.string().min(5).max(200),
  postalCode: z.string().max(20).optional().default(''),
  isDefault: z.boolean().optional().default(false),
});

router.use(requireDb, requireAuth);

router.get('/', listAddresses);
router.post('/', validateBody(addressSchema), createAddress);
router.delete('/:id', deleteAddress);

export default router;

import { Router } from 'express';
import { z } from 'zod';
import { updateProfile } from '../controllers/authController.js';
import {
  getCurrentUserProfile,
  getUserById,
  listUsers,
  updateUserStatus,
} from '../controllers/usersController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.use(requireDb);

router.get('/me', requireAuth, getCurrentUserProfile);
router.patch(
  '/me',
  requireAuth,
  validateBody(
    z.object({
      name: z.string().min(2).max(80),
      phone: z.string().min(7).max(20),
    })
  ),
  updateProfile
);

router.get('/', requireAdmin, listUsers);
router.get('/:id', requireAdmin, getUserById);
router.patch(
  '/:id/status',
  requireAdmin,
  validateBody(z.object({ status: z.enum(['active', 'blocked']) })),
  updateUserStatus
);

export default router;

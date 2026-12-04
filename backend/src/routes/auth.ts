import { Router } from 'express';
import { z } from 'zod';
import {
  changePassword,
  claimAdmin,
  forgotPassword,
  getAdminStatus,
  getMe,
  login,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required').max(80),
  email: z.string().email('Valid email address is required'),
  phone: z.string().min(7, 'Valid mobile number is required').max(20),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().min(3, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

const claimAdminSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(7).max(20).optional().default('+92 300 0000000'),
  password: z.string().min(8, 'Admin password must be at least 8 characters').max(100),
});

router.get('/admin-status', getAdminStatus);
router.post('/claim-admin', requireDb, validateBody(claimAdminSchema), claimAdmin);
router.post('/register', requireDb, validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', requireAuth, getMe);
router.patch(
  '/profile',
  requireDb,
  requireAuth,
  validateBody(
    z.object({
      name: z.string().min(2).max(80),
      phone: z.string().min(7).max(20),
    })
  ),
  updateProfile
);
router.post(
  '/change-password',
  requireDb,
  requireAuth,
  validateBody(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(6).max(100),
    })
  ),
  changePassword
);
router.post('/forgot-password', requireDb, validateBody(z.object({ email: z.string().email() })), forgotPassword);
router.post(
  '/reset-password',
  requireDb,
  validateBody(
    z.object({
      email: z.string().email(),
      token: z.string().min(10),
      newPassword: z.string().min(6).max(100),
    })
  ),
  resetPassword
);

export default router;

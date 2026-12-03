import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.ts';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAuth, signAuthToken, validateBody } from '../middleware/auth.ts';
import { sendPasswordResetEmail } from '../services/emailService.ts';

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

function sanitizeUser(u: any) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    wishlist: u.wishlist || [],
    createdAt: u.createdAt,
  };
}

router.get('/admin-status', async (_req, res, next) => {
  try {
    const settings = await db.getSettings();
    const users = await db.listUsers();
    const hasAdminUser = users.some((u) => u.role === 'admin');
    res.json({
      envConfigured: Boolean(env.adminPasscode),
      claimed: Boolean(settings.adminClaimedHash || hasAdminUser),
      claimedEmail: settings.adminClaimedEmail || undefined,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/claim-admin', validateBody(claimAdminSchema), async (req, res, next) => {
  try {
    if (env.adminPasscode) {
      return res.status(409).json({ error: 'Admin passcode is managed via server environment variables.' });
    }
    const settings = await db.getSettings();
    const users = await db.listUsers();
    if (settings.adminClaimedHash || users.some((u) => u.role === 'admin')) {
      return res.status(409).json({ error: 'Store administrator account has already been claimed.' });
    }

    const email = req.body.email.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(req.body.password, 12);

    let adminUser = await db.findUserByEmail(email);
    if (adminUser) {
      adminUser = (await db.updateUser(adminUser.id, { role: 'admin', passwordHash, name: req.body.name }))!;
    } else {
      adminUser = await db.createUser({
        name: req.body.name.trim(),
        email,
        phone: req.body.phone.trim(),
        passwordHash,
        role: 'admin',
        status: 'active',
        wishlist: [],
      });
    }

    await db.updateSettings({
      adminClaimedEmail: email,
      adminClaimedHash: passwordHash,
    });

    await db.addAdminLog({
      adminId: adminUser.id,
      adminEmail: adminUser.email,
      action: 'ADMIN_CLAIMED',
      entityType: 'User',
      entityId: adminUser.id,
      details: 'First-run administrator account claimed',
    });

    const token = signAuthToken({
      userId: adminUser.id,
      email: adminUser.email,
      role: 'admin',
      name: adminUser.name,
    });

    res.status(201).json({ token, user: sanitizeUser(adminUser) });
  } catch (err) {
    next(err);
  }
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase().trim();
    const existing = await db.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await db.createUser({
      name: req.body.name.trim(),
      email,
      phone: req.body.phone.trim(),
      passwordHash,
      role: 'customer',
      status: 'active',
      wishlist: [],
    });

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase().trim();
    const password = String(req.body.password);

    // Check configured ADMIN_PASSCODE override if provided in env
    if (env.adminPasscode && (email === 'admin@rilli.com' || email === 'admin')) {
      const aBuf = Buffer.from(password, 'utf8');
      const bBuf = Buffer.from(env.adminPasscode, 'utf8');
      if (aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf)) {
        const token = signAuthToken({
          userId: 'env-admin',
          email: 'admin@rilli.com',
          role: 'admin',
          name: 'Store Administrator',
        });
        return res.json({
          token,
          user: {
            id: 'env-admin',
            name: 'Store Administrator',
            email: 'admin@rilli.com',
            phone: '',
            role: 'admin',
            status: 'active',
            wishlist: [],
          },
        });
      }
    }

    const user = await db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.user!.userId === 'env-admin') {
      return res.json({
        user: {
          id: 'env-admin',
          name: 'Store Administrator',
          email: req.user!.email,
          phone: '',
          role: 'admin',
          status: 'active',
          wishlist: [],
        },
      });
    }
    const user = await db.findUserById(req.user!.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/profile',
  requireAuth,
  validateBody(
    z.object({
      name: z.string().min(2).max(80),
      phone: z.string().min(7).max(20),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.user!.userId === 'env-admin') {
        return res.status(400).json({ error: 'Environment admin profile cannot be edited here' });
      }
      const updated = await db.updateUser(req.user!.userId, {
        name: req.body.name.trim(),
        phone: req.body.phone.trim(),
      });
      if (!updated) return res.status(404).json({ error: 'Account not found' });
      res.json({ user: sanitizeUser(updated) });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/change-password',
  requireAuth,
  validateBody(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(6).max(100),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.user!.userId === 'env-admin') {
        return res.status(400).json({ error: 'Environment admin password is set via server secrets' });
      }
      const user = await db.findUserById(req.user!.userId);
      if (!user) return res.status(404).json({ error: 'Account not found' });

      const ok = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
      if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });

      const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
      await db.updateUser(user.id, { passwordHash });
      res.json({ message: 'Password updated successfully' });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/forgot-password',
  validateBody(z.object({ email: z.string().email() })),
  async (req, res, next) => {
    try {
      const email = req.body.email.toLowerCase().trim();
      const user = await db.findUserByEmail(email);
      if (!user) {
        return res.json({
          message: 'If an account matches this email, password reset instructions have been issued.',
        });
      }
      const rawToken = crypto.randomBytes(24).toString('hex');
      const resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      await db.updateUser(user.id, { resetTokenHash, resetTokenExpires });
      const resetUrl = `${env.appUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(email)}`;
      const emailRes = await sendPasswordResetEmail(email, resetUrl);

      res.json({
        message: emailRes.sent
          ? 'Password reset link sent to your email address.'
          : 'Password reset token generated (SMTP not configured on server; use preview token below if testing locally).',
        previewResetToken: !emailRes.configured && env.nodeEnv !== 'production' ? rawToken : undefined,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/reset-password',
  validateBody(
    z.object({
      email: z.string().email(),
      token: z.string().min(10),
      newPassword: z.string().min(6).max(100),
    })
  ),
  async (req, res, next) => {
    try {
      const email = req.body.email.toLowerCase().trim();
      const user = await db.findUserByEmail(email);
      if (!user || !user.resetTokenHash || !user.resetTokenExpires) {
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }
      if (new Date(user.resetTokenExpires).getTime() < Date.now()) {
        return res.status(400).json({ error: 'Reset token has expired' });
      }
      const incomingHash = crypto.createHash('sha256').update(req.body.token.trim()).digest('hex');
      if (incomingHash !== user.resetTokenHash) {
        return res.status(400).json({ error: 'Invalid reset token' });
      }

      const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
      await db.updateUser(user.id, {
        passwordHash,
        resetTokenHash: undefined,
        resetTokenExpires: undefined,
      });

      res.json({ message: 'Password has been reset. You may now sign in.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

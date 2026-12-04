import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { signAuthToken } from '../middleware/auth.js';
import { SiteSettingsModel, UserModel, WishlistModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { getOrInitSettings } from '../services/pricingService.js';
import type { UserRecord } from '../types/domain.js';
import { mapDoc } from '../utils/helpers.js';

export function sanitizeUser(u: any) {
  return {
    id: u.id || String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    wishlist: u.wishlist || [],
    createdAt: u.createdAt,
  };
}

export async function getAdminStatus(_req: Request, res: Response, next: NextFunction) {
  try {
    if (!isDbConnected()) {
      return res.json({
        envConfigured: Boolean(env.adminPasscode),
        claimed: false,
        dbConnected: false,
      });
    }
    const settings = await getOrInitSettings();
    const adminCount = await UserModel.countDocuments({ role: 'admin' });
    res.json({
      envConfigured: Boolean(env.adminPasscode),
      claimed: Boolean(settings.adminClaimedHash || adminCount > 0),
      claimedEmail: settings.adminClaimedEmail || undefined,
      dbConnected: true,
    });
  } catch (err) {
    next(err);
  }
}

export async function claimAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    if (env.adminPasscode) {
      return res.status(409).json({ error: 'Admin passcode is managed via server environment variables.' });
    }
    const settings = await getOrInitSettings();
    const adminCount = await UserModel.countDocuments({ role: 'admin' });
    if (settings.adminClaimedHash || adminCount > 0) {
      return res.status(409).json({ error: 'Store administrator account has already been claimed.' });
    }

    const email = req.body.email.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(req.body.password, 12);

    let adminDoc = await UserModel.findOne({ email });
    if (adminDoc) {
      adminDoc.role = 'admin';
      adminDoc.passwordHash = passwordHash;
      adminDoc.name = req.body.name.trim();
      await adminDoc.save();
    } else {
      adminDoc = await UserModel.create({
        name: req.body.name.trim(),
        email,
        phone: req.body.phone.trim(),
        passwordHash,
        role: 'admin',
        status: 'active',
        wishlist: [],
      });
    }

    const adminUser = mapDoc<UserRecord>(adminDoc);
    await SiteSettingsModel.findOneAndUpdate(
      { key: 'main' },
      { $set: { adminClaimedEmail: email, adminClaimedHash: passwordHash } },
      { upsert: true }
    );

    await recordAdminAction({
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
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const email = req.body.email.toLowerCase().trim();
    const existing = await UserModel.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const created = await UserModel.create({
      name: req.body.name.trim(),
      email,
      phone: req.body.phone.trim(),
      passwordHash,
      role: 'customer',
      status: 'active',
      wishlist: [],
    });

    const user = mapDoc<UserRecord>(created);
    await WishlistModel.create({ userId: user.id, productIds: [] });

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
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const email = req.body.email.toLowerCase().trim();
    const password = String(req.body.password);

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

    if (!isDbConnected()) {
      return res.status(503).json({
        error: 'MongoDB Atlas is not connected. Configure MONGODB_URI in backend/.env.',
      });
    }

    const doc = await UserModel.findOne({ email });
    if (!doc) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const user = mapDoc<UserRecord>(doc);
    if (user.status === 'blocked') {
      return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const wishlistDoc = await WishlistModel.findOne({ userId: user.id });
    if (wishlistDoc) {
      user.wishlist = wishlistDoc.productIds || [];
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
}

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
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
    const doc = await UserModel.findById(req.user!.userId);
    if (!doc) return res.status(404).json({ error: 'User not found' });
    const user = mapDoc<UserRecord>(doc);
    const wishlistDoc = await WishlistModel.findOne({ userId: user.id });
    if (wishlistDoc) user.wishlist = wishlistDoc.productIds || [];
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.user!.userId === 'env-admin') {
      return res.status(400).json({ error: 'Environment admin profile cannot be edited here' });
    }
    const updated = await UserModel.findByIdAndUpdate(
      req.user!.userId,
      { $set: { name: req.body.name.trim(), phone: req.body.phone.trim() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Account not found' });
    res.json({ user: sanitizeUser(mapDoc<UserRecord>(updated)) });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.user!.userId === 'env-admin') {
      return res.status(400).json({ error: 'Environment admin password is set via server secrets' });
    }
    const doc = await UserModel.findById(req.user!.userId);
    if (!doc) return res.status(404).json({ error: 'Account not found' });

    const ok = await bcrypt.compare(req.body.currentPassword, doc.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Current password is incorrect' });

    doc.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    await doc.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const email = req.body.email.toLowerCase().trim();
    const doc = await UserModel.findOne({ email });
    if (!doc) {
      return res.json({
        message: 'If an account matches this email, password reset instructions have been issued.',
      });
    }
    const rawToken = crypto.randomBytes(24).toString('hex');
    doc.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    doc.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await doc.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(email)}`;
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

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const email = req.body.email.toLowerCase().trim();
    const doc = await UserModel.findOne({ email });
    if (!doc || !doc.resetTokenHash || !doc.resetTokenExpires) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }
    if (new Date(doc.resetTokenExpires).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Reset token has expired' });
    }
    const incomingHash = crypto.createHash('sha256').update(req.body.token.trim()).digest('hex');
    if (incomingHash !== doc.resetTokenHash) {
      return res.status(400).json({ error: 'Invalid reset token' });
    }

    doc.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    doc.resetTokenHash = undefined;
    doc.resetTokenExpires = undefined;
    await doc.save();

    res.json({ message: 'Password has been reset. You may now sign in.' });
  } catch (err) {
    next(err);
  }
}

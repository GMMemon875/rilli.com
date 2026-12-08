import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { UserModel } from '../models/index.js';
import type { UserRole } from '../types/domain.js';

export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export function signAuthToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '7d' });
}

export function verifyAuthToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, env.jwtSecret) as AuthPayload;
  } catch {
    return null;
  }
}

export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const decoded = verifyAuthToken(token);
      if (decoded) {
        if (decoded.userId !== 'env-admin' && isDbConnected() && mongoose.isValidObjectId(decoded.userId)) {
          const user = await UserModel.findById(decoded.userId);
          if (user && user.status === 'active') {
            req.user = { userId: String(user._id), email: user.email, role: user.role, name: user.name };
          }
        } else if (decoded.userId === 'env-admin') {
          req.user = decoded;
        }
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = header.slice(7).trim();
    const decoded = verifyAuthToken(token);
    if (!decoded) {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }
    if (decoded.userId !== 'env-admin') {
      if (!isDbConnected()) {
        return res.status(503).json({
          error: 'MongoDB Atlas is not connected. Configure MONGODB_URI and try again.',
          code: 'DB_UNAVAILABLE',
        });
      }
      if (!mongoose.isValidObjectId(decoded.userId)) {
        return res.status(401).json({ error: 'Invalid account identifier' });
      }
      const user = await UserModel.findById(decoded.userId);
      if (!user) return res.status(401).json({ error: 'Account not found' });
      if (user.status === 'blocked') return res.status(403).json({ error: 'Account has been suspended' });
      req.user = { userId: String(user._id), email: user.email, role: user.role, name: user.name };
    } else {
      req.user = decoded;
    }
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator privileges required' });
    }
    next();
  });
}

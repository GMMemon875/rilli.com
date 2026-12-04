import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { OrderModel, UserModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import type { OrderRecord, UserRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';
import { sanitizeUser } from './authController.js';

export async function getCurrentUserProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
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
    res.json({ user: sanitizeUser(mapDoc<UserRecord>(doc)) });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const roleFilter = String(req.query.role || '').trim();
    const docs = await UserModel.find(roleFilter ? { role: roleFilter } : {}).sort({ createdAt: -1 });
    let users = mapDocs<UserRecord>(docs);

    if (search) {
      users = users.filter(
        (u) =>
          u.name.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.phone.toLowerCase().includes(search)
      );
    }

    const orderDocs = await OrderModel.find();
    const orders = mapDocs<OrderRecord>(orderDocs);

    const enriched = users.map((u) => {
      const userOrders = orders.filter(
        (o) => o.userId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
      );
      const totalSpent = userOrders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((s, o) => s + o.totalAmount, 0);
      return {
        ...sanitizeUser(u),
        orderCount: userOrders.length,
        totalSpent,
      };
    });

    res.json({ users: enriched });
  } catch (err) {
    next(err);
  }
}

export async function getUserById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'User not found' });
    const doc = await UserModel.findById(id);
    if (!doc) return res.status(404).json({ error: 'User not found' });
    res.json({ user: sanitizeUser(mapDoc<UserRecord>(doc)) });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'User not found' });
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: { status: req.body.status } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: 'User not found' });
    const user = mapDoc<UserRecord>(doc);

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_USER_STATUS',
      entityType: 'User',
      entityId: user.id,
      details: `${user.email} marked ${req.body.status}`,
    });

    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

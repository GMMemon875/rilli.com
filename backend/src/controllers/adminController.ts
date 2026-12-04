import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { AdminActivityLogModel, OrderModel, ProductModel, UserModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import type { AdminActivityLogRecord, OrderRecord, ProductRecord, UserRecord } from '../types/domain.js';
import { mapDoc, mapDocs } from '../utils/helpers.js';

export async function getAdminOverview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const range = String(req.query.range || '30d');
    const customFrom = String(req.query.from || '');
    const customTo = String(req.query.to || '');

    const now = new Date();
    let startMs = 0;
    let endMs = now.getTime();

    if (range === 'today') {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      startMs = start.getTime();
    } else if (range === '7d') {
      startMs = now.getTime() - 7 * 86400000;
    } else if (range === '30d') {
      startMs = now.getTime() - 30 * 86400000;
    } else if (range === '6m') {
      startMs = now.getTime() - 180 * 86400000;
    } else if (range === 'custom' && customFrom) {
      startMs = new Date(customFrom).getTime();
      if (customTo) endMs = new Date(`${customTo}T23:59:59.999Z`).getTime();
    }

    const [orderDocs, userDocs, productDocs, logDocs] = await Promise.all([
      OrderModel.find().sort({ createdAt: -1 }),
      UserModel.find().sort({ createdAt: -1 }),
      ProductModel.find().sort({ featuredPriority: 1 }),
      AdminActivityLogModel.find().sort({ createdAt: -1 }).limit(20),
    ]);

    const allOrders = mapDocs<OrderRecord>(orderDocs);
    const users = mapDocs<UserRecord>(userDocs);
    const products = mapDocs<ProductRecord>(productDocs);
    const adminLogs = mapDocs<AdminActivityLogRecord>(logDocs);

    const filteredOrders = allOrders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= startMs && t <= endMs;
    });

    const customers = users.filter((u) => u.role === 'customer');
    const totalRevenue = filteredOrders
      .filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned')
      .reduce((s, o) => s + o.totalAmount, 0);

    const statusCounts: Record<string, number> = {
      Pending: 0,
      Confirmed: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
      Returned: 0,
    };
    filteredOrders.forEach((o) => {
      statusCounts[o.orderStatus] = (statusCounts[o.orderStatus] || 0) + 1;
    });

    const lowStockProducts = products.filter((p) =>
      p.variants.length ? p.variants.some((v) => v.stock <= 8) : p.stock <= 8
    );

    const dayMap = new Map<string, { date: string; revenue: number; orders: number }>();
    filteredOrders.forEach((o) => {
      const dayKey = o.createdAt.slice(0, 10);
      const curr = dayMap.get(dayKey) || { date: dayKey, revenue: 0, orders: 0 };
      if (o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned') {
        curr.revenue += o.totalAmount;
      }
      curr.orders += 1;
      dayMap.set(dayKey, curr);
    });
    const salesSeries = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    const bestSellers = [...products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 5);

    res.json({
      metrics: {
        totalOrders: filteredOrders.length,
        totalCustomers: customers.length,
        totalProducts: products.length,
        totalRevenue,
        pendingOrders: statusCounts.Pending + statusCounts.Confirmed,
        deliveredOrders: statusCounts.Delivered,
        cancelledOrders: statusCounts.Cancelled,
        lowStockCount: lowStockProducts.length,
      },
      statusDistribution: statusCounts,
      salesSeries,
      recentOrders: filteredOrders.slice(0, 8),
      bestSellers,
      recentCustomers: customers.slice(0, 6).map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        status: c.status,
        createdAt: c.createdAt,
      })),
      lowStockProducts,
      adminLogs,
      dbMode: 'MongoDB Atlas',
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminCustomers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const [userDocs, orderDocs] = await Promise.all([
      UserModel.find({ role: 'customer' }).sort({ createdAt: -1 }),
      OrderModel.find(),
    ]);

    let customers = mapDocs<UserRecord>(userDocs);
    const orders = mapDocs<OrderRecord>(orderDocs);

    if (search) {
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.email.toLowerCase().includes(search) ||
          c.phone.toLowerCase().includes(search)
      );
    }

    const enriched = customers.map((c) => {
      const custOrders = orders.filter(
        (o) => o.userId === c.id || o.customerEmail.toLowerCase() === c.email.toLowerCase()
      );
      const totalSpent = custOrders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((s, o) => s + o.totalAmount, 0);
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        status: c.status,
        orderCount: custOrders.length,
        totalSpent,
        createdAt: c.createdAt,
      };
    });

    res.json({ customers: enriched });
  } catch (err) {
    next(err);
  }
}

export async function updateCustomerStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Customer not found' });
    const updatedDoc = await UserModel.findByIdAndUpdate(
      id,
      { $set: { status: req.body.status } },
      { new: true }
    );
    if (!updatedDoc) return res.status(404).json({ error: 'Customer not found' });
    const updated = mapDoc<UserRecord>(updatedDoc);

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'CUSTOMER_STATUS',
      entityType: 'User',
      entityId: updated.id,
      details: `${updated.email} marked ${req.body.status}`,
    });

    res.json({
      customer: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        status: updated.status,
      },
    });
  } catch (err) {
    next(err);
  }
}

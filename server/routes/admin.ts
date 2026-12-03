import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAdmin, validateBody } from '../middleware/auth.ts';

const router = Router();

router.get('/overview', requireAdmin, async (req, res, next) => {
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

    const [allOrders, users, products, adminLogs] = await Promise.all([
      db.listOrders(),
      db.listUsers(),
      db.listProducts(true),
      db.listAdminLogs(),
    ]);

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

    // Build real daily/period revenue trend from filteredOrders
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
      adminLogs: adminLogs.slice(0, 20),
      dbMode: db.isMongo() ? 'MongoDB Atlas' : 'Server Disk Store',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customers', requireAdmin, async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const [users, orders] = await Promise.all([db.listUsers(), db.listOrders()]);
    let customers = users.filter((u) => u.role === 'customer');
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
});

router.patch(
  '/customers/:id/status',
  requireAdmin,
  validateBody(z.object({ status: z.enum(['active', 'blocked']) })),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await db.updateUser(String(req.params.id), { status: req.body.status });
      if (!updated) return res.status(404).json({ error: 'Customer not found' });

      await db.addAdminLog({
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
);

export default router;

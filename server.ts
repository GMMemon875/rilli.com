import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { env } from './server/config/env.ts';
import { db } from './server/db/store.ts';
import { errorHandler } from './server/middleware/auth.ts';
import addressesRouter from './server/routes/addresses.ts';
import adminRouter from './server/routes/admin.ts';
import authRouter from './server/routes/auth.ts';
import cartRouter from './server/routes/cart.ts';
import categoriesRouter from './server/routes/categories.ts';
import couponsRouter from './server/routes/coupons.ts';
import inventoryRouter from './server/routes/inventory.ts';
import ordersRouter from './server/routes/orders.ts';
import paymentsRouter from './server/routes/payments.ts';
import productsRouter from './server/routes/products.ts';
import settingsRouter from './server/routes/settings.ts';
import uploadsRouter from './server/routes/uploads.ts';
import wishlistRouter from './server/routes/wishlist.ts';

async function bootstrap() {
  const dbStatus = await db.init();
  console.log(`Database initialized in [${dbStatus.mode}] mode`);

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || env.allowedOrigins.length === 0 || env.allowedOrigins.includes(origin)) {
          cb(null, true);
        } else {
          cb(null, true);
        }
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true, limit: '4mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 80,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again shortly.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/coupons', couponsRouter);
  app.use('/api/addresses', addressesRouter);
  app.use('/api/wishlist', wishlistRouter);
  app.use('/api/inventory', inventoryRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/uploads', uploadsRouter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, dbMode: db.isMongo() ? 'mongodb' : 'disk' });
  });

  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Rilli.com server running on http://0.0.0.0:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

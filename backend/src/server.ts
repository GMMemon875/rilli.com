import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { connectDatabase, isDbConnected } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import addressesRouter from "./routes/addresses.js";
import adminRouter from "./routes/admin.js";
import authRouter from "./routes/auth.js";
import cartRouter from "./routes/cart.js";
import categoriesRouter from "./routes/categories.js";
import couponsRouter from "./routes/coupons.js";
import inventoryRouter from "./routes/inventory.js";
import ordersRouter from "./routes/orders.js";
import paymentsRouter from "./routes/payments.js";
import productsRouter from "./routes/products.js";
import settingsRouter from "./routes/settings.js";
import uploadsRouter from "./routes/uploads.js";
import usersRouter from "./routes/users.js";
import wishlistRouter from "./routes/wishlist.js";

const helmetMiddleware = helmet as unknown as (
  options?: Record<string, unknown>,
) => express.RequestHandler;

async function bootstrap() {
  const dbConnected = await connectDatabase();

  const app = express();
  app.set("trust proxy", 1);

  app.use(
    helmetMiddleware({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (env.allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error(`Origin ${origin} is not allowed by CORS policy`));
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Cart-Session",
        "X-Gateway-Signature",
      ],
      credentials: false,
    }),
  );

  app.use(express.json({ limit: "4mb" }));
  app.use(express.urlencoded({ extended: true, limit: "4mb" }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 80,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: "Too many authentication attempts. Please try again shortly.",
    },
  });

  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many file uploads. Please try again shortly." },
  });

  app.use("/api", apiLimiter);
  app.use("/api/auth", authLimiter, authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/categories", categoriesRouter);
  app.use("/api/cart", cartRouter);
  app.use("/api/orders", ordersRouter);
  app.use("/api/coupons", couponsRouter);
  app.use("/api/addresses", addressesRouter);
  app.use("/api/wishlist", wishlistRouter);
  app.use("/api/inventory", inventoryRouter);
  app.use("/api/payments", paymentsRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/uploads", uploadLimiter, uploadsRouter);
  app.use("/api/settings", settingsRouter);

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "rilli-backend",
      dbConnected: isDbConnected(),
      dbEngine: "mongodb-mongoose",
    });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  app.use(errorHandler);

  app.listen(env.port, "0.0.0.0", () => {
    console.log(
      `Rilli.com Backend API running on http://0.0.0.0:${env.port} (MongoDB connected: ${dbConnected})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error("Fatal backend startup error:", err);
  process.exit(1);
});

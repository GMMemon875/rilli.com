# Rilli.com — Sindhi Heritage Store (Separated MERN Stack Architecture)

A production-oriented, strictly separated MERN Stack e-commerce platform for traditional Sindhi crafts and pure desi foods across Pakistan (**Sindhi Rilli**, **Sindhi Topi**, **Khairpur Khajoor**, **Pure Honey**, **Pure Makhan**).

Frontend and backend run as **two completely independent applications**:

- **`frontend/`**: React 19 + TypeScript + Vite + Tailwind CSS + React Router + **Axios** (default port `5173`)
- **`backend/`**: Node.js + Express.js + TypeScript + **MongoDB Atlas (Mongoose)** + JWT + bcryptjs + Zod + Helmet + CORS + Rate Limiting + Multer + Cloudinary + Nodemailer (default port `5000`)

---

## Project Folder Structure

```text
rilli.com/
├── frontend/
│   ├── src/
│   │   ├── assets/images/        # Product & heritage photography
│   │   ├── components/           # Navbar, Footer, CartDrawer, CommonUI
│   │   ├── context/              # StoreContext (auth, cart, wishlist, settings)
│   │   ├── pages/                # Storefront + Admin Dashboard pages
│   │   ├── services/api.ts       # Axios HTTP client using VITE_API_URL
│   │   ├── types/                # Frontend TypeScript interfaces
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env.example              # VITE_API_URL=http://localhost:5000/api
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.ts             # MongoDB Atlas Mongoose connection & seeder
│   │   │   └── env.ts            # Environment variable configuration
│   │   ├── controllers/          # Route controllers (14 resource modules)
│   │   ├── models/               # Mongoose schemas (User, Product, Category, Order, Cart, Coupon, Address, Wishlist, Inventory, SiteSettings, Payment, Review, AdminActivityLog)
│   │   ├── routes/               # Express REST API routers
│   │   ├── middleware/           # auth, dbGuard, validate, errorHandler
│   │   ├── services/             # emailService, uploadService, paymentGateway, pricingService, auditService
│   │   ├── utils/                # helpers & doc mappers
│   │   ├── types/                # Backend domain types
│   │   └── server.ts             # Standalone Express API entrypoint (port 5000)
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example              # PORT, MONGODB_URI, JWT_SECRET, CLIENT_URL, etc.
│
└── README.md
```

---

## Local Development Setup

### 1. Configure MongoDB Atlas & Backend (`http://localhost:5000`)

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, allow your IP (`0.0.0.0/0` for development/Render), and copy your connection string.
2. Create `backend/.env` from `backend/.env.example`:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=http://localhost:5173`, and optional `ADMIN_PASSCODE`, Cloudinary, SMTP, and payment credentials in `backend/.env`.
4. Install and start the backend API server:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   On first connection to an empty MongoDB database, the backend automatically seeds the 5 heritage categories, 7 Sindhi products, 2 active coupons (`SINDH10`, `HERITAGE250`), 5 verified customer reviews, and initial `SiteSettings`.

### 2. Configure & Start Frontend (`http://localhost:5173`)

1. Create `frontend/.env` from `frontend/.env.example`:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
   Ensure `VITE_API_URL=http://localhost:5000/api`.
2. Install and start the Vite frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

*(Optional root convenience script: `npm run dev` from the repository root launches both `backend` on `:5000` and `frontend` simultaneously using `concurrently`.)*

---

## REST API Endpoints (`/api/*`)

| Route Prefix | Purpose |
| :--- | :--- |
| `/api/auth` | Registration, login, JWT session (`/me`), profile, password change/reset, first-run admin claim |
| `/api/users` | Authenticated user profile & admin customer/user account management |
| `/api/products` | Product catalog search, category/price/stock filtering, detail by slug, reviews, admin CRUD |
| `/api/categories` | Category listing with live product counts, admin CRUD |
| `/api/cart` | Guest (`X-Cart-Session`) & user shopping cart persistence and login cart merge |
| `/api/orders` | Server-side pricing preview, idempotent order placement, stock deduction, guest/user tracking, admin workflow |
| `/api/coupons` | Server-side coupon validation & admin coupon management |
| `/api/addresses` | Customer saved Pakistani shipping addresses |
| `/api/wishlist` | Customer wishlist backed by Mongoose `Wishlist` collection |
| `/api/inventory` | Stock alerts, manual stock adjustments, and inventory audit logs |
| `/api/payments` | Sandbox/gateway payment session creation, HMAC verification, webhooks, admin verification |
| `/api/admin` | Dashboard analytics KPIs, date-range revenue trend, customer listing & status control |
| `/api/uploads` | Multer image validation (JPG/PNG/WebP <= 2MB) with Cloudinary upload support |
| `/api/settings` | Storefront configuration, delivery fees, bank details, banners, newsletter signup |

---

## Admin Access & Security

- Passwords are hashed with `bcryptjs`; JWT tokens are verified server-side and held strictly in React/JS memory on the client (never `localStorage`).
- **Admin Setup**: Either set `ADMIN_PASSCODE` in `backend/.env` (sign in with `admin@rilli.com` and your passcode), or leave `ADMIN_PASSCODE` empty and claim the primary store administrator account once via the **First-Run Admin Setup** card on `/login`.
- Order totals, coupon discounts, delivery fees, and inventory deductions are calculated strictly on the backend.

---

## Production Deployment (Render + MongoDB Atlas)

### Backend Web Service (Render)
- **Root Directory**: `backend`
- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: `NODE_ENV=production`, `PORT=5000`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://rilli.com`, `ALLOWED_ORIGINS=https://rilli.com,https://www.rilli.com`, `CLOUDINARY_*`, `SMTP_*`, `SAFEPAY_*` / `PAYFAST_*`

### Frontend Static Site (Render)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variable**: `VITE_API_URL=https://api.rilli.com/api`
- Add SPA rewrite rule on Render (`/*` -> `/index.html`).

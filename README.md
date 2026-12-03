# Rilli.com — Sindhi Heritage Store

Full-stack TypeScript MERN e-commerce platform selling traditional Sindhi crafts and pure desi foods across Pakistan.

## Stack
- **Frontend**: React 19, Vite, TypeScript, React Router, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express, TypeScript, Zod validation, JWT authentication, bcryptjs, Helmet, Rate Limiting
- **Database**: MongoDB Atlas via Mongoose ODM (`server/models/schemas.ts`), with automatic persistent server-side disk fallback when `MONGODB_URI` is unset
- **Media & Email Adapters**: Cloudinary image upload adapter (`CLOUDINARY_*`) and Nodemailer SMTP adapter (`SMTP_*`)
- **Payments**: Cash on Delivery, Manual Bank Transfer (IBFT/Raast with receipt upload & admin verification), and configurable Safepay / PayFast Pakistan gateway adapter with HMAC webhook verification & Sandbox Mode

## Local Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your values (never commit `.env`):
   - `MONGODB_URI`: MongoDB Atlas connection string (leave blank for local server disk storage)
   - `ADMIN_PASSCODE`: Optional server-managed admin passcode (or claim the first-run admin account via `/login`)
   - `CLOUDINARY_*`: Optional Cloudinary credentials for media hosting
   - `SAFEPAY_*` / `PAYFAST_*`: Optional merchant gateway credentials (runs in Sandbox Mode when unset)
   - `SMTP_*`: Optional SMTP credentials for transactional order & password reset emails
3. Start development server on port 3000:
   ```bash
   npm run dev
   ```

## MongoDB Atlas Setup
1. Create a free M0 or dedicated cluster on MongoDB Atlas.
2. Add your application server IP (or `0.0.0.0/0` for Render dynamic IPs) under Network Access.
3. Create a database user with `readWrite` role and copy the SRV connection string into `MONGODB_URI`.
4. On boot, `server/db/store.ts` automatically connects via Mongoose and seeds initial Sindhi heritage categories, products, coupons (`SINDH10`, `HERITAGE250`), and store settings if empty.

## Render Deployment & Custom Domain
1. Push repository to GitHub.
2. Create a **Web Service** on Render:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm run start`
   - Environment: `NODE_ENV=production`, `PORT=3000`, `MONGODB_URI=...`, `APP_URL=https://rilli.com`
3. In Hostinger / domain DNS, point your `A` record / `CNAME` to Render's target and enable automatic HTTPS certificates in Render.

## Payment Gateway Activation
- **Cash on Delivery** works immediately with zero external accounts.
- **Manual Bank Transfer** displays your configured Meezan/bank IBAN from Admin Settings and holds orders in `Awaiting Verification` until approved by an admin.
- **Online Gateway (Safepay / PayFast)**: Set `SAFEPAY_API_KEY`, `SAFEPAY_SECRET_KEY`, `SAFEPAY_WEBHOOK_SECRET` (or `PAYFAST_*`) in environment variables and configure your merchant webhook URL to `https://yourdomain.com/api/payments/webhook`.

## Testing Checklist
- Register & login as a customer (`/register`, `/login`), or claim the first-run admin account at `/login`.
- Search, filter by category/price/stock, and sort products on `/shop`.
- Select product variants (e.g. 250g / 500g / 1kg) and verify variant stock on `/product/:slug`.
- Add items to bag, test coupon `SINDH10`, checkout via COD, Bank Transfer, or Safepay Sandbox.
- Track any order via `/track-order` with Order Number + registered mobile number.
- Manage products, categories, stock adjustments, orders, payments, coupons, and banners in `/admin`.

## Known Limitations
- Live online card/wallet payments require merchant onboarding and live keys from Safepay or PayFast; without keys, the gateway operates strictly in Sandbox Mode.
- Courier shipments use manual tracking number assignment (TCS/Leopards/Trax) without automated courier API booking.
- When `SMTP_*` variables are unset, email notifications are logged on the server instead of dispatching external emails.

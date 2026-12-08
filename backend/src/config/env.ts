import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeJwtFallback = crypto.randomBytes(32).toString('hex');
const runtimeWebhookFallback = crypto.randomBytes(24).toString('hex');

const rawAllowed = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const clientUrl = (process.env.CLIENT_URL?.trim() || 'http://localhost:5173').replace(/\/+$/, '');

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl,
  allowedOrigins: Array.from(new Set([clientUrl, 'http://localhost:5173', 'http://localhost:3000', ...rawAllowed])),
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || runtimeJwtFallback,
  adminPasscode: process.env.ADMIN_PASSCODE?.trim() || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
  },
  payment: {
    provider: process.env.PAYMENT_PROVIDER?.trim() || 'sandbox',
    safepayApiKey: process.env.SAFEPAY_API_KEY?.trim() || '',
    safepaySecretKey: process.env.SAFEPAY_SECRET_KEY?.trim() || '',
    safepayWebhookSecret: process.env.SAFEPAY_WEBHOOK_SECRET?.trim() || runtimeWebhookFallback,
    payfastMerchantId: process.env.PAYFAST_MERCHANT_ID?.trim() || '',
    payfastSecuredKey: process.env.PAYFAST_SECURED_KEY?.trim() || '',
  },
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER?.trim() || '',
    pass: process.env.SMTP_PASS?.trim() || '',
    from: process.env.SMTP_FROM?.trim() || 'Rilli.com <orders@rilli.com>',
  },
};

export const isCloudinaryConfigured = () =>
  Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

export const isSmtpConfigured = () =>
  Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

export const isLiveGatewayConfigured = () =>
  Boolean(
    (env.payment.safepayApiKey && env.payment.safepaySecretKey) ||
      (env.payment.payfastMerchantId && env.payment.payfastSecuredKey)
  );

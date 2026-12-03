import nodemailer from 'nodemailer';
import { env, isSmtpConfigured } from '../config/env.ts';

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  message: string;
}

async function sendMail(to: string, subject: string, html: string): Promise<EmailSendResult> {
  if (!isSmtpConfigured()) {
    console.info(`[Email Notice - SMTP not configured] To: ${to} | Subject: ${subject}`);
    return {
      sent: false,
      configured: false,
      message: 'SMTP credentials not configured. Notification logged on server.',
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
    await transporter.sendMail({ from: env.smtp.from, to, subject, html });
    return { sent: true, configured: true, message: 'Email sent' };
  } catch (err: any) {
    console.error('[Email Send Error]', err?.message || err);
    return { sent: false, configured: true, message: 'Failed to deliver email via SMTP' };
  }
}

export async function sendOrderConfirmationEmail(
  to: string,
  orderNumber: string,
  customerName: string,
  totalAmount: number
): Promise<EmailSendResult> {
  return sendMail(
    to,
    `Rilli.com — Order ${orderNumber} Received`,
    `<h2>Assalam-o-Alaikum ${customerName},</h2>
     <p>Thank you for ordering from <strong>Rilli.com — Sindhi Heritage Store</strong>.</p>
     <p>Your order <strong>${orderNumber}</strong> totaling <strong>Rs. ${totalAmount.toLocaleString()}</strong> has been placed.</p>
     <p>You can track your order anytime using your order number on our website.</p>`
  );
}

export async function sendOrderStatusEmail(
  to: string,
  orderNumber: string,
  status: string,
  note?: string
): Promise<EmailSendResult> {
  return sendMail(
    to,
    `Rilli.com — Order ${orderNumber} is now ${status}`,
    `<p>Your Rilli.com order <strong>${orderNumber}</strong> status has been updated to <strong>${status}</strong>.</p>
     ${note ? `<p>Note: ${note}</p>` : ''}`
  );
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<EmailSendResult> {
  return sendMail(
    to,
    `Rilli.com — Password Reset Request`,
    `<p>We received a request to reset your Rilli.com password.</p>
     <p><a href="${resetUrl}">Reset your password</a> (link valid for 30 minutes).</p>`
  );
}

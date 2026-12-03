import { Router } from 'express';
import { z } from 'zod';
import { isCloudinaryConfigured, isLiveGatewayConfigured, isSmtpConfigured } from '../config/env.ts';
import { db } from '../db/store.ts';
import { type AuthenticatedRequest, requireAdmin, validateBody } from '../middleware/auth.ts';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const s = await db.getSettings();
    res.json({
      settings: {
        storeName: s.storeName,
        tagline: s.tagline,
        announcementText: s.announcementText,
        contactEmail: s.contactEmail,
        contactPhone: s.contactPhone,
        address: s.address,
        currency: s.currency,
        defaultDeliveryFee: s.defaultDeliveryFee,
        freeDeliveryThreshold: s.freeDeliveryThreshold,
        cityDeliveryFees: s.cityDeliveryFees,
        autoConfirmCod: s.autoConfirmCod,
        taxPercent: s.taxPercent,
        storeAvailable: s.storeAvailable,
        bankDetails: s.bankDetails,
        banners: s.banners,
        aboutUs: s.aboutUs,
        socialLinks: s.socialLinks,
      },
      integrations: {
        databaseMode: db.isMongo() ? 'mongodb' : 'disk',
        cloudinaryConfigured: isCloudinaryConfigured(),
        smtpConfigured: isSmtpConfigured(),
        paymentGatewayMode: isLiveGatewayConfigured() ? 'live' : 'sandbox',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/',
  requireAdmin,
  validateBody(
    z.object({
      storeName: z.string().min(2).optional(),
      tagline: z.string().optional(),
      announcementText: z.string().optional(),
      contactEmail: z.string().email().optional(),
      contactPhone: z.string().optional(),
      address: z.string().optional(),
      defaultDeliveryFee: z.number().nonnegative().optional(),
      freeDeliveryThreshold: z.number().nonnegative().optional(),
      cityDeliveryFees: z.array(z.object({ city: z.string(), fee: z.number().nonnegative() })).optional(),
      autoConfirmCod: z.boolean().optional(),
      taxPercent: z.number().min(0).max(50).optional(),
      storeAvailable: z.boolean().optional(),
      bankDetails: z
        .object({
          bankName: z.string(),
          accountTitle: z.string(),
          accountNumber: z.string(),
          iban: z.string(),
        })
        .optional(),
      banners: z
        .array(
          z.object({
            id: z.string(),
            title: z.string(),
            subtitle: z.string(),
            buttonText: z.string(),
            buttonLink: z.string(),
            image: z.string(),
            isActive: z.boolean(),
          })
        )
        .optional(),
      aboutUs: z.string().optional(),
      socialLinks: z
        .object({
          facebook: z.string(),
          instagram: z.string(),
          whatsapp: z.string(),
        })
        .optional(),
    })
  ),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await db.updateSettings(req.body);
      await db.addAdminLog({
        adminId: req.user!.userId,
        adminEmail: req.user!.email,
        action: 'UPDATE_SETTINGS',
        entityType: 'StoreSettings',
        entityId: 'main',
        details: 'Updated storefront settings / banners / delivery rates',
      });
      res.json({ settings: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/newsletter',
  validateBody(z.object({ email: z.string().email() })),
  async (req, res, next) => {
    try {
      const email = req.body.email.toLowerCase().trim();
      const s = await db.getSettings();
      const set = new Set(s.newsletterSubscribers || []);
      set.add(email);
      await db.updateSettings({ newsletterSubscribers: Array.from(set) });
      res.json({ subscribed: true, message: 'Thank you for joining the Rilli.com Heritage Dispatch.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

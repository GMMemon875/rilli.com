import { Router } from 'express';
import { z } from 'zod';
import {
  getSiteSettings,
  subscribeNewsletter,
  updateSiteSettings,
} from '../controllers/settingsController.js';
import { requireAdmin } from '../middleware/auth.js';
import { requireDb } from '../middleware/dbGuard.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', getSiteSettings);

router.put(
  '/',
  requireDb,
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
  updateSiteSettings
);

router.post('/newsletter', requireDb, validateBody(z.object({ email: z.string().email() })), subscribeNewsletter);

export default router;

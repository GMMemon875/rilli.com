import type { NextFunction, Request, Response } from 'express';
import { getDefaultSettingsPayload, isDbConnected } from '../config/db.js';
import { isCloudinaryConfigured, isLiveGatewayConfigured, isSmtpConfigured } from '../config/env.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { SiteSettingsModel } from '../models/index.js';
import { recordAdminAction } from '../services/auditService.js';
import { getOrInitSettings } from '../services/pricingService.js';
import type { SiteSettingsRecord } from '../types/domain.js';
import { mapDoc } from '../utils/helpers.js';

export async function getSiteSettings(_req: Request, res: Response, next: NextFunction) {
  try {
    const dbConnected = isDbConnected();
    const s = dbConnected ? await getOrInitSettings() : (getDefaultSettingsPayload() as unknown as SiteSettingsRecord);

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
        databaseMode: dbConnected ? 'mongodb' : 'disconnected',
        cloudinaryConfigured: isCloudinaryConfigured(),
        smtpConfigured: isSmtpConfigured(),
        paymentGatewayMode: isLiveGatewayConfigured() ? 'live' : 'sandbox',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSiteSettings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const updatedDoc = await SiteSettingsModel.findOneAndUpdate(
      { key: 'main' },
      { $set: req.body },
      { new: true, upsert: true }
    );

    await recordAdminAction({
      adminId: req.user!.userId,
      adminEmail: req.user!.email,
      action: 'UPDATE_SETTINGS',
      entityType: 'SiteSettings',
      entityId: 'main',
      details: 'Updated storefront settings / banners / delivery rates',
    });

    res.json({ settings: mapDoc<SiteSettingsRecord>(updatedDoc) });
  } catch (err) {
    next(err);
  }
}

export async function subscribeNewsletter(req: Request, res: Response, next: NextFunction) {
  try {
    const email = req.body.email.toLowerCase().trim();
    await SiteSettingsModel.findOneAndUpdate(
      { key: 'main' },
      { $addToSet: { newsletterSubscribers: email } },
      { upsert: true }
    );
    res.json({ subscribed: true, message: 'Thank you for joining the Rilli.com Heritage Dispatch.' });
  } catch (err) {
    next(err);
  }
}

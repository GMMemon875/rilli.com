import mongoose, { Schema } from 'mongoose';

const siteSettingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    storeName: { type: String, default: 'Rilli.com' },
    tagline: { type: String, default: 'Bringing Sindhi Heritage to Every Home' },
    announcementText: { type: String, default: 'Free Nationwide Delivery across Pakistan on orders above Rs. 5,000' },
    contactEmail: { type: String, default: 'orders@rilli.com' },
    contactPhone: { type: String, default: '+92 300 0000000' },
    address: { type: String, default: 'Latifabad Unit 7, Hyderabad, Sindh, Pakistan' },
    currency: { type: String, default: 'PKR' },
    defaultDeliveryFee: { type: Number, default: 250 },
    freeDeliveryThreshold: { type: Number, default: 5000 },
    cityDeliveryFees: [
      {
        city: { type: String, required: true },
        fee: { type: Number, required: true },
        _id: false,
      },
    ],
    autoConfirmCod: { type: Boolean, default: false },
    taxPercent: { type: Number, default: 0 },
    storeAvailable: { type: Boolean, default: true },
    bankDetails: {
      bankName: { type: String, default: 'Meezan Bank Limited' },
      accountTitle: { type: String, default: 'Rilli Sindhi Heritage Store' },
      accountNumber: { type: String, default: '0104-0109283741' },
      iban: { type: String, default: 'PK36MEZN0001040109283741' },
    },
    banners: [
      {
        id: { type: String, required: true },
        title: { type: String, required: true },
        subtitle: { type: String, default: '' },
        buttonText: { type: String, default: 'Explore Collection' },
        buttonLink: { type: String, default: '/shop' },
        image: { type: String, required: true },
        isActive: { type: Boolean, default: true },
        _id: false,
      },
    ],
    aboutUs: { type: String, default: '' },
    socialLinks: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
    },
    newsletterSubscribers: [{ type: String }],
    adminClaimedEmail: { type: String, default: '' },
    adminClaimedHash: { type: String, default: '' },
  },
  { timestamps: true }
);

export const SiteSettingsModel =
  mongoose.models.SiteSettings || mongoose.model('SiteSettings', siteSettingsSchema);

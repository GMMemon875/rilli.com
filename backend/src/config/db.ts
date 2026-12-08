import mongoose from 'mongoose';
import {
  CategoryModel,
  CouponModel,
  ProductModel,
  ReviewModel,
  SiteSettingsModel,
} from '../models/index.js';
import { env } from './env.js';

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDefaultSettingsPayload() {
  return {
    key: 'main',
    storeName: 'Rilli.com',
    tagline: 'Bringing Sindhi Heritage to Every Home',
    announcementText: 'Free Nationwide Delivery across Pakistan on orders above Rs. 5,000 · Use code SINDH10 for 10% off',
    contactEmail: 'orders@rilli.com',
    contactPhone: '+92 300 2849102',
    address: 'Latifabad Unit 7, Hyderabad, Sindh, Pakistan',
    currency: 'PKR',
    defaultDeliveryFee: 250,
    freeDeliveryThreshold: 5000,
    cityDeliveryFees: [
      { city: 'Hyderabad', fee: 150 },
      { city: 'Karachi', fee: 180 },
      { city: 'Sukkur', fee: 150 },
      { city: 'Larkana', fee: 180 },
      { city: 'Lahore', fee: 250 },
      { city: 'Islamabad', fee: 250 },
      { city: 'Rawalpindi', fee: 250 },
      { city: 'Multan', fee: 220 },
      { city: 'Peshawar', fee: 300 },
      { city: 'Quetta', fee: 320 },
    ],
    autoConfirmCod: false,
    taxPercent: 0,
    storeAvailable: true,
    bankDetails: {
      bankName: 'Meezan Bank Limited',
      accountTitle: 'Rilli Sindhi Heritage Store',
      accountNumber: '0104-0109283741',
      iban: 'PK36MEZN0001040109283741',
    },
    banners: [
      {
        id: 'banner_hero_1',
        title: 'Discover the Rich Culture of Sindh',
        subtitle:
          'Hand-stitched Sindhi Rilli, mirrorwork Topi, Khairpur Khajoor, raw Sidr honey, and fresh desi Makhan crafted by heritage artisans.',
        buttonText: 'Explore Collection',
        buttonLink: '/shop',
        image: '/src/assets/images/hero_sindhi_heritage_1796295523202.jpg',
        isActive: true,
      },
      {
        id: 'banner_promo_2',
        title: 'Heirloom Rilli Quilts Direct from Tharparkar',
        subtitle: 'Every quilt sustains rural women cooperatives across Mithi, Umerkot, and Bhitshah.',
        buttonText: 'Shop Sindhi Rilli',
        buttonLink: '/shop?category=sindhi-rilli',
        image: '/src/assets/images/product_sindhi_rilli_1796295525225.jpg',
        isActive: true,
      },
    ],
    aboutUs:
      'Founded in Hyderabad, Rilli.com connects master craftspeople, rural needlewomen cooperatives, and heritage food producers across Sindh directly with households throughout Pakistan.',
    socialLinks: {
      facebook: 'https://facebook.com/rillicompany',
      instagram: 'https://instagram.com/rillicompany',
      whatsapp: 'https://wa.me/923002849102',
    },
    newsletterSubscribers: [],
    adminClaimedEmail: '',
    adminClaimedHash: '',
  };
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingSettings = await SiteSettingsModel.findOne({ key: 'main' });
  if (!existingSettings) {
    await SiteSettingsModel.create(getDefaultSettingsPayload());
  }

  const catCount = await CategoryModel.countDocuments();
  if (catCount > 0) return;

  const createdCategories = await CategoryModel.insertMany([
    {
      name: 'Sindhi Rilli',
      slug: 'sindhi-rilli',
      description: 'Hand-stitched geometric patchwork quilts crafted by women artisans across rural Sindh.',
      image: '/src/assets/images/product_sindhi_rilli_1796295525225.jpg',
      displayOrder: 1,
      isActive: true,
    },
    {
      name: 'Sindhi Topi',
      slug: 'sindhi-topi',
      description: 'Traditional cylindrical caps with intricate shisha mirrorwork and hand-woven zari embroidery.',
      image: '/src/assets/images/product_sindhi_topi_1796295523015.jpg',
      displayOrder: 2,
      isActive: true,
    },
    {
      name: 'Khajoor',
      slug: 'khajoor',
      description: 'Sun-ripened Khairpur Aseel dates hand-sorted from heritage palm groves in upper Sindh.',
      image: '/src/assets/images/product_sindhi_khajoor_1796295524873.jpg',
      displayOrder: 3,
      isActive: true,
    },
    {
      name: 'Pure Honey',
      slug: 'pure-honey',
      description: 'Unfiltered raw Sidr and wildflower honey harvested ethically without heat processing.',
      image: '/src/assets/images/product_pure_honey_1796295526217.jpg',
      displayOrder: 4,
      isActive: true,
    },
    {
      name: 'Pure Makhan',
      slug: 'pure-makhan',
      description: 'Freshly hand-churned white desi butter prepared daily from grass-fed Sindh dairy farms.',
      image: '/src/assets/images/product_pure_makhan_1796295524922.jpg',
      displayOrder: 5,
      isActive: true,
    },
  ]);

  const catBySlug = new Map(createdCategories.map((c) => [c.slug, String(c._id)]));

  const createdProducts = await ProductModel.insertMany([
    {
      name: 'Tharparkar Starburst Hand-Stitched Rilli',
      slug: 'tharparkar-starburst-hand-stitched-rilli',
      sku: 'RIL-001',
      categoryId: catBySlug.get('sindhi-rilli')!,
      shortDescription: 'Double-bed cotton patchwork quilt with 1,200+ hand-appliquéd geometric pieces.',
      description:
        'Crafted over six weeks by master needlewomen of Mithi and Umerkot, this heirloom Sindhi Rilli combines deep maroon, indigo, mustard, and unbleached cotton into balanced star medallions. Breathable 100% handloom cotton lining makes it ideal year-round across Pakistani homes.',
      regularPrice: 14500,
      salePrice: 12400,
      weightLabel: 'Double Bed · 2.4 kg',
      stock: 14,
      images: ['/src/assets/images/product_sindhi_rilli_1796295525225.jpg', '/src/assets/images/hero_sindhi_heritage_1796295523202.jpg'],
      variants: [
        { id: 'var_rilli_single', label: 'Single Bed (60 x 90 in)', sku: 'RIL-001-S', price: 9800, salePrice: 8600, stock: 6, weight: '1.6 kg' },
        { id: 'var_rilli_double', label: 'Double Bed (90 x 100 in)', sku: 'RIL-001-D', price: 14500, salePrice: 12400, stock: 8, weight: '2.4 kg' },
        { id: 'var_rilli_king', label: 'King Heirloom (100 x 108 in)', sku: 'RIL-001-K', price: 17900, salePrice: 15500, stock: 4, weight: '2.9 kg' },
      ],
      specifications: [
        { key: 'Origin', value: 'Mithi, Tharparkar, Sindh' },
        { key: 'Fabric', value: '100% Pure Handloom Cotton' },
        { key: 'Craft Technique', value: 'Hand-Cut Appliqué & Running Stitch' },
        { key: 'Care', value: 'Gentle cold wash, shade dry' },
      ],
      isFeatured: true,
      featuredPriority: 1,
      isBestSeller: true,
      isNewArrival: false,
      isPublished: true,
      salesCount: 68,
      ratingAvg: 4.9,
      ratingCount: 2,
    },
    {
      name: 'Bhitshah Indigo & Maroon Patchwork Rilli',
      slug: 'bhitshah-indigo-maroon-patchwork-rilli',
      sku: 'RIL-002',
      categoryId: catBySlug.get('sindhi-rilli')!,
      shortDescription: 'Traditional diamond-grid Rilli dyed with natural indigo and madder root tones.',
      description:
        'Inspired by classic Ajrak palettes, the Bhitshah Rilli pairs earthy maroon borders with crisp ivory and indigo patchwork diamonds. Hand-quilted with reinforced piping for decades of daily use or gifting.',
      regularPrice: 11200,
      salePrice: null,
      weightLabel: 'Double Bed · 2.2 kg',
      stock: 11,
      images: ['/src/assets/images/product_sindhi_rilli_1796295525225.jpg'],
      variants: [
        { id: 'var_bhit_single', label: 'Single Throw (60 x 90 in)', sku: 'RIL-002-S', price: 8500, salePrice: null, stock: 5, weight: '1.5 kg' },
        { id: 'var_bhit_double', label: 'Double Bed (90 x 100 in)', sku: 'RIL-002-D', price: 11200, salePrice: null, stock: 6, weight: '2.2 kg' },
      ],
      specifications: [
        { key: 'Origin', value: 'Bhitshah, Matiari, Sindh' },
        { key: 'Fabric', value: 'Natural Dyed Cotton' },
        { key: 'Stitch Density', value: 'Fine Kantha-style hand quilting' },
      ],
      isFeatured: false,
      featuredPriority: 5,
      isBestSeller: false,
      isNewArrival: true,
      isPublished: true,
      salesCount: 24,
      ratingAvg: 4.8,
      ratingCount: 1,
    },
    {
      name: 'Larkana Royal Shisha Sindhi Topi',
      slug: 'larkana-royal-shisha-sindhi-topi',
      sku: 'TOP-001',
      categoryId: catBySlug.get('sindhi-topi')!,
      shortDescription: 'Hand-embroidered maroon and gold Sindhi Topi with genuine glass mirrorwork.',
      description:
        'Woven with structured cotton canvas and crowned with dense silk-thread embroidery and authentic tiny glass mirrors (shisha). Features the signature front arch cut for comfort during cultural gatherings, Eid, and Sindhi Cultural Day.',
      regularPrice: 3200,
      salePrice: 2750,
      weightLabel: 'Standard Sizing · 180g',
      stock: 30,
      images: ['/src/assets/images/product_sindhi_topi_1796295523015.jpg', '/src/assets/images/hero_sindhi_heritage_1796295523202.jpg'],
      variants: [
        { id: 'var_topi_21', label: 'Medium (21.5 in / 55 cm)', sku: 'TOP-001-M', price: 3200, salePrice: 2750, stock: 12, weight: '180g' },
        { id: 'var_topi_22', label: 'Large (22.5 in / 57 cm)', sku: 'TOP-001-L', price: 3200, salePrice: 2750, stock: 10, weight: '190g' },
        { id: 'var_topi_23', label: 'XL (23.5 in / 60 cm)', sku: 'TOP-001-XL', price: 3400, salePrice: 2900, stock: 8, weight: '200g' },
      ],
      specifications: [
        { key: 'Origin', value: 'Larkana, Sindh' },
        { key: 'Embroidery', value: 'Hand-stitched Silk & Zari Thread' },
        { key: 'Embellishment', value: 'Real Glass Shisha Mirrors' },
      ],
      isFeatured: true,
      featuredPriority: 2,
      isBestSeller: true,
      isNewArrival: false,
      isPublished: true,
      salesCount: 112,
      ratingAvg: 5.0,
      ratingCount: 1,
    },
    {
      name: 'Shikarpur Heritage Gold Zari Topi',
      slug: 'shikarpur-heritage-gold-zari-topi',
      sku: 'TOP-002',
      categoryId: catBySlug.get('sindhi-topi')!,
      shortDescription: 'Ceremonial deep burgundy cap accented with antique gold geometric embroidery.',
      description:
        'Tailored for weddings and ceremonial hospitality, the Shikarpur Gold Zari Topi features fine metallic thread motifs balanced against breathable inner cotton lining.',
      regularPrice: 3800,
      salePrice: null,
      weightLabel: 'Custom Fit · 195g',
      stock: 18,
      images: ['/src/assets/images/product_sindhi_topi_1796295523015.jpg'],
      variants: [
        { id: 'var_zari_m', label: 'Medium (21.5 in)', sku: 'TOP-002-M', price: 3800, salePrice: null, stock: 9, weight: '195g' },
        { id: 'var_zari_l', label: 'Large (22.5 in)', sku: 'TOP-002-L', price: 3800, salePrice: null, stock: 9, weight: '205g' },
      ],
      specifications: [
        { key: 'Origin', value: 'Shikarpur, Sindh' },
        { key: 'Lining', value: 'Soft Breathable Muslin' },
      ],
      isFeatured: false,
      featuredPriority: 6,
      isBestSeller: false,
      isNewArrival: true,
      isPublished: true,
      salesCount: 31,
      ratingAvg: 4.9,
      ratingCount: 1,
    },
    {
      name: 'Khairpur Prime Aseel Khajoor',
      slug: 'khairpur-prime-aseel-khajoor',
      sku: 'KHJ-001',
      categoryId: catBySlug.get('khajoor')!,
      shortDescription: 'Export-grade plump amber-brown Aseel dates from single-estate Khairpur orchards.',
      description:
        'Hand-picked at peak caramel ripeness in Khairpur Mirs, Pakistan’s date capital. Naturally sweet, soft-fleshed, and packed without glucose syrup, preservatives, or artificial glazing.',
      regularPrice: 1450,
      salePrice: 1250,
      weightLabel: '500g / 1kg / 2kg',
      stock: 75,
      images: ['/src/assets/images/product_sindhi_khajoor_1796295524873.jpg'],
      variants: [
        { id: 'var_khajoor_500g', label: '500g Heritage Pouch', sku: 'KHJ-001-500', price: 850, salePrice: 750, stock: 30, weight: '500g' },
        { id: 'var_khajoor_1kg', label: '1kg Sealed Glass/Kraft Box', sku: 'KHJ-001-1KG', price: 1450, salePrice: 1250, stock: 28, weight: '1kg' },
        { id: 'var_khajoor_2kg', label: '2kg Family Crate', sku: 'KHJ-001-2KG', price: 2700, salePrice: 2350, stock: 17, weight: '2kg' },
      ],
      specifications: [
        { key: 'Cultivar', value: 'Grade-A Sindhi Aseel' },
        { key: 'Harvest Region', value: 'Khairpur Mirs, Sindh' },
        { key: 'Additives', value: 'Zero added sugar or syrup' },
      ],
      isFeatured: true,
      featuredPriority: 3,
      isBestSeller: true,
      isNewArrival: false,
      isPublished: true,
      salesCount: 185,
      ratingAvg: 4.9,
      ratingCount: 1,
    },
    {
      name: 'Thar Desert Wild Sidr (Beri) Honey',
      slug: 'thar-desert-wild-sidr-honey',
      sku: 'HNY-001',
      categoryId: catBySlug.get('pure-honey')!,
      shortDescription: 'Raw, cold-extracted monofloral Sidr honey prized for rich butterscotch depth.',
      description:
        'Harvested seasonally from wild Ziziphus (Beri) blossoms across Sindh’s arid belt. Cold-strained through coarse linen to preserve natural enzymes, pollen, and aroma. Every batch is moisture-tested for purity.',
      regularPrice: 3600,
      salePrice: 3200,
      weightLabel: '250g / 500g / 1kg',
      stock: 52,
      images: ['/src/assets/images/product_pure_honey_1796295526217.jpg', '/src/assets/images/hero_sindhi_heritage_1796295523202.jpg'],
      variants: [
        { id: 'var_honey_250', label: '250g Apothecary Jar', sku: 'HNY-001-250', price: 1950, salePrice: 1750, stock: 22, weight: '250g' },
        { id: 'var_honey_500', label: '500g Glass Jar', sku: 'HNY-001-500', price: 3600, salePrice: 3200, stock: 20, weight: '500g' },
        { id: 'var_honey_1kg', label: '1kg Reserve Jar', sku: 'HNY-001-1KG', price: 6800, salePrice: 5950, stock: 10, weight: '1kg' },
      ],
      specifications: [
        { key: 'Floral Source', value: 'Wild Sidr / Beri Blossom' },
        { key: 'Extraction', value: 'Cold-strained, Unheated, Raw' },
        { key: 'Packaging', value: 'Food-grade sealed glass jar' },
      ],
      isFeatured: true,
      featuredPriority: 4,
      isBestSeller: true,
      isNewArrival: false,
      isPublished: true,
      salesCount: 140,
      ratingAvg: 5.0,
      ratingCount: 1,
    },
    {
      name: 'Farm-Fresh Hand-Churned Desi Makhan',
      slug: 'farm-fresh-hand-churned-desi-makhan',
      sku: 'MKH-001',
      categoryId: catBySlug.get('pure-makhan')!,
      shortDescription: 'Traditional cultured white butter churned from whole Sindhi buffalo curd.',
      description:
        'Prepared every morning using traditional wooden madhani churning of fermented whole-milk dahi. Delivered in insulated chilled food-safe tubs across major cities so it arrives fresh for parathas, saag, and home ghee.',
      regularPrice: 1650,
      salePrice: 1490,
      weightLabel: '500g / 1kg',
      stock: 26,
      images: ['/src/assets/images/product_pure_makhan_1796295524922.jpg'],
      variants: [
        { id: 'var_makhan_500', label: '500g Chilled Tub', sku: 'MKH-001-500', price: 1650, salePrice: 1490, stock: 16, weight: '500g' },
        { id: 'var_makhan_1kg', label: '1kg Family Tub', sku: 'MKH-001-1KG', price: 3100, salePrice: 2800, stock: 10, weight: '1kg' },
      ],
      specifications: [
        { key: 'Milk Source', value: 'Free-grazing Kundhi Buffalo' },
        { key: 'Method', value: 'Cultured Curd Wooden Churning' },
        { key: 'Shelf Life', value: '10 days refrigerated' },
      ],
      isFeatured: true,
      featuredPriority: 5,
      isBestSeller: false,
      isNewArrival: true,
      isPublished: true,
      salesCount: 54,
      ratingAvg: 4.9,
      ratingCount: 1,
    },
  ]);

  const prodBySlug = new Map(createdProducts.map((p) => [p.slug, String(p._id)]));

  await CouponModel.insertMany([
    {
      code: 'SINDH10',
      type: 'percentage',
      value: 10,
      minOrderAmount: 2000,
      maxDiscount: 1500,
      startDate: new Date(Date.now() - 86400000 * 10),
      expiryDate: new Date(Date.now() + 86400000 * 180),
      usageLimit: 500,
      usedCount: 12,
      perCustomerLimit: 3,
      usedByUsers: [],
      isActive: true,
    },
    {
      code: 'HERITAGE250',
      type: 'fixed',
      value: 250,
      minOrderAmount: 1500,
      maxDiscount: 250,
      startDate: new Date(Date.now() - 86400000 * 5),
      expiryDate: new Date(Date.now() + 86400000 * 120),
      usageLimit: 250,
      usedCount: 4,
      perCustomerLimit: 2,
      usedByUsers: [],
      isActive: true,
    },
  ]);

  await ReviewModel.insertMany([
    {
      productId: prodBySlug.get('tharparkar-starburst-hand-stitched-rilli')!,
      userId: 'seed_user_1',
      userName: 'Sadia Talpur',
      city: 'Karachi',
      rating: 5,
      comment:
        'The stitching on the Tharparkar Rilli is museum-grade. Sent two to Lahore for my sister’s trousseau and every guest asked where they came from.',
      verifiedPurchase: true,
    },
    {
      productId: prodBySlug.get('tharparkar-starburst-hand-stitched-rilli')!,
      userId: 'seed_user_2',
      userName: 'Bilawal Bhutto-Memon',
      city: 'Hyderabad',
      rating: 5,
      comment: 'Authentic soft cotton and balanced maroon and indigo colors. Packaging arrived neat and moisture-sealed.',
      verifiedPurchase: true,
    },
    {
      productId: prodBySlug.get('larkana-royal-shisha-sindhi-topi')!,
      userId: 'seed_user_3',
      userName: 'Kamran Soomro',
      city: 'Islamabad',
      rating: 5,
      comment: 'Exact sizing and neat mirrorwork without loose threads. Wore it on Cultural Day and Eid.',
      verifiedPurchase: true,
    },
    {
      productId: prodBySlug.get('thar-desert-wild-sidr-honey')!,
      userId: 'seed_user_4',
      userName: 'Dr. Ayesha Qureshi',
      city: 'Lahore',
      rating: 5,
      comment: 'Rich caramel aroma and thick texture that clearly comes from genuine raw Beri honey.',
      verifiedPurchase: true,
    },
    {
      productId: prodBySlug.get('khairpur-prime-aseel-khajoor')!,
      userId: 'seed_user_5',
      userName: 'Zafar Abbasi',
      city: 'Sukkur',
      rating: 5,
      comment: 'Clean, soft, naturally sweet Khairpur Aseel dates with zero sticky syrup.',
      verifiedPurchase: true,
    },
  ]);
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  seedPromise: Promise<void> | null;
  seeded: boolean;
  warnedMissingUri: boolean;
}

declare global {
  // eslint-disable-next-line no-var
  var __rilliMongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = globalThis.__rilliMongooseCache ?? {
  conn: null,
  promise: null,
  seedPromise: null,
  seeded: false,
  warnedMissingUri: false,
};

globalThis.__rilliMongooseCache = cache;

async function ensureSeededOnce(): Promise<void> {
  if (cache.seeded) return;
  if (!cache.seedPromise) {
    cache.seedPromise = seedDatabaseIfEmpty()
      .then(() => {
        cache.seeded = true;
      })
      .catch((err) => {
        cache.seedPromise = null;
        console.error('Database seeding check failed:', err instanceof Error ? err.message : err);
      });
  }
  await cache.seedPromise;
}

export async function connectDatabase(): Promise<boolean> {
  mongoose.set('sanitizeFilter', true);

  if (!env.mongodbUri) {
    if (!cache.warnedMissingUri) {
      cache.warnedMissingUri = true;
      console.warn('MONGODB_URI is not configured. Set MONGODB_URI in environment variables to connect MongoDB Atlas.');
    }
    return false;
  }

  if (isDbConnected()) {
    cache.conn = mongoose;
    await ensureSeededOnce();
    return true;
  }

  try {
    if (!cache.promise) {
      cache.promise = mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        maxPoolSize: 10,
      });
    }

    cache.conn = await cache.promise;
    if (!isDbConnected()) {
      cache.promise = null;
      return false;
    }

    await ensureSeededOnce();
    return true;
  } catch (err) {
    cache.promise = null;
    cache.conn = null;
    console.error('MongoDB Atlas connection failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

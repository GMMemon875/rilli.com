import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from '../config/env.ts';
import {
  AddressModel,
  AdminActivityLogModel,
  CartModel,
  CategoryModel,
  CouponModel,
  InventoryLogModel,
  OrderModel,
  PaymentModel,
  ProductModel,
  ReviewModel,
  StoreSettingsModel,
  UserModel,
} from '../models/schemas.ts';
import type {
  AddressRecord,
  AdminActivityLogRecord,
  CartRecord,
  CategoryRecord,
  CouponRecord,
  InventoryLogRecord,
  OrderRecord,
  PaymentRecord,
  ProductRecord,
  ReviewRecord,
  StoreSettingsRecord,
  UserRecord,
} from '../types/domain.ts';

interface DatabaseSnapshot {
  users: UserRecord[];
  addresses: AddressRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  carts: CartRecord[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  coupons: CouponRecord[];
  reviews: ReviewRecord[];
  inventoryLogs: InventoryLogRecord[];
  settings: StoreSettingsRecord;
  adminLogs: AdminActivityLogRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'rilli-store.json');

export function makeId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialData(): DatabaseSnapshot {
  const ts = nowIso();
  const catRilli = 'cat_sindhi_rilli';
  const catTopi = 'cat_sindhi_topi';
  const catKhajoor = 'cat_khajoor';
  const catHoney = 'cat_pure_honey';
  const catMakhan = 'cat_pure_makhan';

  const categories: CategoryRecord[] = [
    {
      id: catRilli,
      name: 'Sindhi Rilli',
      slug: 'sindhi-rilli',
      description: 'Hand-stitched geometric patchwork quilts crafted by women artisans across rural Sindh.',
      image: '/src/assets/images/product_sindhi_rilli_1796295525225.jpg',
      displayOrder: 1,
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: catTopi,
      name: 'Sindhi Topi',
      slug: 'sindhi-topi',
      description: 'Traditional cylindrical caps with intricate shisha mirrorwork and hand-woven zari embroidery.',
      image: '/src/assets/images/product_sindhi_topi_1796295523015.jpg',
      displayOrder: 2,
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: catKhajoor,
      name: 'Khajoor',
      slug: 'khajoor',
      description: 'Sun-ripened Khairpur Aseel dates hand-sorted from heritage palm groves in upper Sindh.',
      image: '/src/assets/images/product_sindhi_khajoor_1796295524873.jpg',
      displayOrder: 3,
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: catHoney,
      name: 'Pure Honey',
      slug: 'pure-honey',
      description: 'Unfiltered raw Sidr and wildflower honey harvested ethically without heat processing.',
      image: '/src/assets/images/product_pure_honey_1796295526217.jpg',
      displayOrder: 4,
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: catMakhan,
      name: 'Pure Makhan',
      slug: 'pure-makhan',
      description: 'Freshly hand-churned white desi butter prepared daily from grass-fed Sindh dairy farms.',
      image: '/src/assets/images/product_pure_makhan_1796295524922.jpg',
      displayOrder: 5,
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const products: ProductRecord[] = [
    {
      id: 'prod_rilli_starburst',
      name: 'Tharparkar Starburst Hand-Stitched Rilli',
      slug: 'tharparkar-starburst-hand-stitched-rilli',
      sku: 'RIL-001',
      categoryId: catRilli,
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
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'prod_rilli_indigo',
      name: 'Bhitshah Indigo & Maroon Patchwork Rilli',
      slug: 'bhitshah-indigo-maroon-patchwork-rilli',
      sku: 'RIL-002',
      categoryId: catRilli,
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
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'prod_topi_larkana',
      name: 'Larkana Royal Shisha Sindhi Topi',
      slug: 'larkana-royal-shisha-sindhi-topi',
      sku: 'TOP-001',
      categoryId: catTopi,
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
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'prod_topi_zari',
      name: 'Shikarpur Heritage Gold Zari Topi',
      slug: 'shikarpur-heritage-gold-zari-topi',
      sku: 'TOP-002',
      categoryId: catTopi,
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
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'prod_khajoor_aseel',
      name: 'Khairpur Prime Aseel Khajoor',
      slug: 'khairpur-prime-aseel-khajoor',
      sku: 'KHJ-001',
      categoryId: catKhajoor,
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
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'prod_honey_sidr',
      name: 'Thar Desert Wild Sidr (Beri) Honey',
      slug: 'thar-desert-wild-sidr-honey',
      sku: 'HNY-001',
      categoryId: catHoney,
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
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'prod_makhan_desi',
      name: 'Farm-Fresh Hand-Churned Desi Makhan',
      slug: 'farm-fresh-hand-churned-desi-makhan',
      sku: 'MKH-001',
      categoryId: catMakhan,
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
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const coupons: CouponRecord[] = [
    {
      id: 'cpn_sindh10',
      code: 'SINDH10',
      type: 'percentage',
      value: 10,
      minOrderAmount: 2000,
      maxDiscount: 1500,
      startDate: new Date(Date.now() - 86400000 * 10).toISOString(),
      expiryDate: new Date(Date.now() + 86400000 * 180).toISOString(),
      usageLimit: 500,
      usedCount: 12,
      perCustomerLimit: 3,
      usedByUsers: [],
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'cpn_heritage250',
      code: 'HERITAGE250',
      type: 'fixed',
      value: 250,
      minOrderAmount: 1500,
      maxDiscount: 250,
      startDate: new Date(Date.now() - 86400000 * 5).toISOString(),
      expiryDate: new Date(Date.now() + 86400000 * 120).toISOString(),
      usageLimit: 250,
      usedCount: 4,
      perCustomerLimit: 2,
      usedByUsers: [],
      isActive: true,
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const reviews: ReviewRecord[] = [
    {
      id: 'rev_1',
      productId: 'prod_rilli_starburst',
      userId: 'seed_user_1',
      userName: 'Sadia Talpur',
      city: 'Karachi',
      rating: 5,
      comment: 'The stitching on the Tharparkar Rilli is museum-grade. Sent two to Lahore for my sister’s trousseau and every guest asked where they came from.',
      verifiedPurchase: true,
      createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    },
    {
      id: 'rev_2',
      productId: 'prod_rilli_starburst',
      userId: 'seed_user_2',
      userName: 'Bilawal Bhutto-Memon',
      city: 'Hyderabad',
      rating: 5,
      comment: 'Authentic soft cotton and balanced maroon and indigo colors. Packaging arrived neat and moisture-sealed.',
      verifiedPurchase: true,
      createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    },
    {
      id: 'rev_3',
      productId: 'prod_topi_larkana',
      userId: 'seed_user_3',
      userName: 'Kamran Soomro',
      city: 'Islamabad',
      rating: 5,
      comment: 'Exact sizing and neat mirrorwork without loose threads. Wore it on Cultural Day and Eid.',
      verifiedPurchase: true,
      createdAt: new Date(Date.now() - 86400000 * 9).toISOString(),
    },
    {
      id: 'rev_4',
      productId: 'prod_honey_sidr',
      userId: 'seed_user_4',
      userName: 'Dr. Ayesha Qureshi',
      city: 'Lahore',
      rating: 5,
      comment: 'Rich caramel aroma and thick texture that clearly comes from genuine raw Beri honey.',
      verifiedPurchase: true,
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: 'rev_5',
      productId: 'prod_khajoor_aseel',
      userId: 'seed_user_5',
      userName: 'Zafar Abbasi',
      city: 'Sukkur',
      rating: 5,
      comment: 'Clean, soft, naturally sweet Khairpur Aseel dates with zero sticky syrup.',
      verifiedPurchase: true,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];

  const settings: StoreSettingsRecord = {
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
        subtitle: 'Hand-stitched Sindhi Rilli, mirrorwork Topi, Khairpur Khajoor, raw Sidr honey, and fresh desi Makhan crafted by heritage artisans.',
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
    updatedAt: ts,
  };

  return {
    users: [],
    addresses: [],
    categories,
    products,
    carts: [],
    orders: [],
    payments: [],
    coupons,
    reviews,
    inventoryLogs: [],
    settings,
    adminLogs: [],
  };
}

class StoreRepository {
  private mongoConnected = false;
  private snapshot: DatabaseSnapshot;

  constructor() {
    this.snapshot = this.loadDiskSnapshot();
  }

  private loadDiskSnapshot(): DatabaseSnapshot {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSnapshot;
        if (parsed && parsed.categories && parsed.products && parsed.settings) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Could not read local store snapshot, initializing fresh dataset:', err);
    }
    const fresh = createInitialData();
    this.persistDisk(fresh);
    return fresh;
  }

  private persistDisk(data: DatabaseSnapshot = this.snapshot): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpFile = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tmpFile, DATA_FILE);
    } catch (err) {
      console.error('Failed to persist store snapshot:', err);
    }
  }

  async init(): Promise<{ mode: 'mongodb' | 'disk' }> {
    if (env.mongodbUri) {
      try {
        await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 6000 });
        this.mongoConnected = true;
        await this.seedMongoIfEmpty();
        console.log('Connected to MongoDB Atlas via Mongoose ODM');
        return { mode: 'mongodb' };
      } catch (err) {
        console.error('MongoDB connection failed, falling back to server-side disk store:', err);
        this.mongoConnected = false;
      }
    }
    return { mode: 'disk' };
  }

  isMongo(): boolean {
    return this.mongoConnected;
  }

  private async seedMongoIfEmpty(): Promise<void> {
    const catCount = await CategoryModel.countDocuments();
    if (catCount === 0) {
      const initial = createInitialData();
      await CategoryModel.insertMany(initial.categories.map((c) => ({ ...c, _id: undefined })));
      await ProductModel.insertMany(initial.products.map((p) => ({ ...p, _id: undefined })));
      await CouponModel.insertMany(initial.coupons.map((c) => ({ ...c, _id: undefined })));
      await ReviewModel.insertMany(initial.reviews.map((r) => ({ ...r, _id: undefined })));
      await StoreSettingsModel.create({ key: 'main', ...initial.settings });
    } else {
      const existingSettings = await StoreSettingsModel.findOne({ key: 'main' });
      if (!existingSettings) {
        await StoreSettingsModel.create({ key: 'main', ...createInitialData().settings });
      }
    }
  }

  // Generic doc mapper
  private mapDoc<T>(doc: any): T {
    if (!doc) return doc;
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    if (obj._id && !obj.id) obj.id = String(obj._id);
    delete obj._id;
    delete obj.__v;
    return obj as T;
  }

  // --- USERS ---
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const clean = email.toLowerCase().trim();
    if (this.mongoConnected) {
      const doc = await UserModel.findOne({ email: clean });
      return doc ? this.mapDoc<UserRecord>(doc) : null;
    }
    return this.snapshot.users.find((u) => u.email.toLowerCase() === clean) || null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    if (this.mongoConnected) {
      const doc = mongoose.isValidObjectId(id) ? await UserModel.findById(id) : null;
      return doc ? this.mapDoc<UserRecord>(doc) : null;
    }
    return this.snapshot.users.find((u) => u.id === id) || null;
  }

  async createUser(input: Omit<UserRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserRecord> {
    if (this.mongoConnected) {
      const doc = await UserModel.create(input);
      return this.mapDoc<UserRecord>(doc);
    }
    const ts = nowIso();
    const rec: UserRecord = { ...input, id: makeId('usr'), createdAt: ts, updatedAt: ts };
    this.snapshot.users.push(rec);
    this.persistDisk();
    return rec;
  }

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
    if (this.mongoConnected) {
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? this.mapDoc<UserRecord>(doc) : null;
    }
    const idx = this.snapshot.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.snapshot.users[idx] = { ...this.snapshot.users[idx], ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.users[idx];
  }

  async listUsers(): Promise<UserRecord[]> {
    if (this.mongoConnected) {
      const docs = await UserModel.find().sort({ createdAt: -1 });
      return docs.map((d) => this.mapDoc<UserRecord>(d));
    }
    return [...this.snapshot.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // --- ADDRESSES ---
  async listAddresses(userId: string): Promise<AddressRecord[]> {
    if (this.mongoConnected) {
      const docs = await AddressModel.find({ userId }).sort({ isDefault: -1, createdAt: -1 });
      return docs.map((d) => this.mapDoc<AddressRecord>(d));
    }
    return this.snapshot.addresses.filter((a) => a.userId === userId);
  }

  async createAddress(input: Omit<AddressRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<AddressRecord> {
    if (input.isDefault) {
      if (this.mongoConnected) {
        await AddressModel.updateMany({ userId: input.userId }, { $set: { isDefault: false } });
      } else {
        this.snapshot.addresses.forEach((a) => {
          if (a.userId === input.userId) a.isDefault = false;
        });
      }
    }
    if (this.mongoConnected) {
      const doc = await AddressModel.create(input);
      return this.mapDoc<AddressRecord>(doc);
    }
    const ts = nowIso();
    const rec: AddressRecord = { ...input, id: makeId('adr'), createdAt: ts, updatedAt: ts };
    this.snapshot.addresses.push(rec);
    this.persistDisk();
    return rec;
  }

  async deleteAddress(id: string, userId: string): Promise<boolean> {
    if (this.mongoConnected) {
      const res = await AddressModel.deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    }
    const before = this.snapshot.addresses.length;
    this.snapshot.addresses = this.snapshot.addresses.filter((a) => !(a.id === id && a.userId === userId));
    if (this.snapshot.addresses.length !== before) {
      this.persistDisk();
      return true;
    }
    return false;
  }

  // --- CATEGORIES ---
  async listCategories(onlyActive = false): Promise<CategoryRecord[]> {
    if (this.mongoConnected) {
      const docs = await CategoryModel.find(onlyActive ? { isActive: true } : {}).sort({ displayOrder: 1 });
      return docs.map((d) => this.mapDoc<CategoryRecord>(d));
    }
    return this.snapshot.categories
      .filter((c) => !onlyActive || c.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async findCategoryById(id: string): Promise<CategoryRecord | null> {
    if (this.mongoConnected) {
      const doc = mongoose.isValidObjectId(id) ? await CategoryModel.findById(id) : await CategoryModel.findOne({ slug: id });
      return doc ? this.mapDoc<CategoryRecord>(doc) : null;
    }
    return this.snapshot.categories.find((c) => c.id === id || c.slug === id) || null;
  }

  async createCategory(input: Omit<CategoryRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<CategoryRecord> {
    if (this.mongoConnected) {
      const doc = await CategoryModel.create(input);
      return this.mapDoc<CategoryRecord>(doc);
    }
    const ts = nowIso();
    const rec: CategoryRecord = { ...input, id: makeId('cat'), createdAt: ts, updatedAt: ts };
    this.snapshot.categories.push(rec);
    this.persistDisk();
    return rec;
  }

  async updateCategory(id: string, patch: Partial<CategoryRecord>): Promise<CategoryRecord | null> {
    if (this.mongoConnected) {
      const doc = await CategoryModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? this.mapDoc<CategoryRecord>(doc) : null;
    }
    const idx = this.snapshot.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.snapshot.categories[idx] = { ...this.snapshot.categories[idx], ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.categories[idx];
  }

  async deleteCategory(id: string): Promise<boolean> {
    if (this.mongoConnected) {
      const res = await CategoryModel.deleteOne({ _id: id });
      return res.deletedCount > 0;
    }
    const before = this.snapshot.categories.length;
    this.snapshot.categories = this.snapshot.categories.filter((c) => c.id !== id);
    if (this.snapshot.categories.length !== before) {
      this.persistDisk();
      return true;
    }
    return false;
  }

  // --- PRODUCTS ---
  async listProducts(includeUnpublished = false): Promise<ProductRecord[]> {
    if (this.mongoConnected) {
      const docs = await ProductModel.find(includeUnpublished ? {} : { isPublished: true }).sort({
        featuredPriority: 1,
        createdAt: -1,
      });
      return docs.map((d) => this.mapDoc<ProductRecord>(d));
    }
    return this.snapshot.products
      .filter((p) => includeUnpublished || p.isPublished)
      .sort((a, b) => a.featuredPriority - b.featuredPriority);
  }

  async findProductByIdOrSlug(idOrSlug: string): Promise<ProductRecord | null> {
    if (this.mongoConnected) {
      const doc = mongoose.isValidObjectId(idOrSlug)
        ? await ProductModel.findById(idOrSlug)
        : await ProductModel.findOne({ slug: idOrSlug });
      return doc ? this.mapDoc<ProductRecord>(doc) : null;
    }
    return this.snapshot.products.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
  }

  async createProduct(input: Omit<ProductRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductRecord> {
    if (this.mongoConnected) {
      const doc = await ProductModel.create(input);
      return this.mapDoc<ProductRecord>(doc);
    }
    const ts = nowIso();
    const rec: ProductRecord = { ...input, id: makeId('prod'), createdAt: ts, updatedAt: ts };
    this.snapshot.products.push(rec);
    this.persistDisk();
    return rec;
  }

  async updateProduct(id: string, patch: Partial<ProductRecord>): Promise<ProductRecord | null> {
    if (this.mongoConnected) {
      const doc = await ProductModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? this.mapDoc<ProductRecord>(doc) : null;
    }
    const idx = this.snapshot.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.snapshot.products[idx] = { ...this.snapshot.products[idx], ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.products[idx];
  }

  async deleteProduct(id: string): Promise<boolean> {
    if (this.mongoConnected) {
      const res = await ProductModel.deleteOne({ _id: id });
      return res.deletedCount > 0;
    }
    const before = this.snapshot.products.length;
    this.snapshot.products = this.snapshot.products.filter((p) => p.id !== id);
    if (this.snapshot.products.length !== before) {
      this.persistDisk();
      return true;
    }
    return false;
  }

  // --- CARTS ---
  async getCart(ownerKey: string): Promise<CartRecord> {
    if (this.mongoConnected) {
      let doc = await CartModel.findOne({ ownerKey });
      if (!doc) doc = await CartModel.create({ ownerKey, items: [] });
      return this.mapDoc<CartRecord>(doc);
    }
    let cart = this.snapshot.carts.find((c) => c.ownerKey === ownerKey);
    if (!cart) {
      cart = { id: makeId('crt'), ownerKey, items: [], updatedAt: nowIso() };
      this.snapshot.carts.push(cart);
      this.persistDisk();
    }
    return cart;
  }

  async saveCart(ownerKey: string, items: CartRecord['items']): Promise<CartRecord> {
    if (this.mongoConnected) {
      const doc = await CartModel.findOneAndUpdate(
        { ownerKey },
        { $set: { items } },
        { new: true, upsert: true }
      );
      return this.mapDoc<CartRecord>(doc);
    }
    let cart = this.snapshot.carts.find((c) => c.ownerKey === ownerKey);
    if (!cart) {
      cart = { id: makeId('crt'), ownerKey, items, updatedAt: nowIso() };
      this.snapshot.carts.push(cart);
    } else {
      cart.items = items;
      cart.updatedAt = nowIso();
    }
    this.persistDisk();
    return cart;
  }

  // --- ORDERS ---
  async listOrders(): Promise<OrderRecord[]> {
    if (this.mongoConnected) {
      const docs = await OrderModel.find().sort({ createdAt: -1 });
      return docs.map((d) => this.mapDoc<OrderRecord>(d));
    }
    return [...this.snapshot.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findOrderById(id: string): Promise<OrderRecord | null> {
    if (this.mongoConnected) {
      const doc = mongoose.isValidObjectId(id) ? await OrderModel.findById(id) : await OrderModel.findOne({ orderNumber: id });
      return doc ? this.mapDoc<OrderRecord>(doc) : null;
    }
    return this.snapshot.orders.find((o) => o.id === id || o.orderNumber === id) || null;
  }

  async findOrderByIdempotency(key: string): Promise<OrderRecord | null> {
    if (!key) return null;
    if (this.mongoConnected) {
      const doc = await OrderModel.findOne({ idempotencyKey: key });
      return doc ? this.mapDoc<OrderRecord>(doc) : null;
    }
    return this.snapshot.orders.find((o) => o.idempotencyKey === key) || null;
  }

  async createOrder(input: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<OrderRecord> {
    if (this.mongoConnected) {
      const doc = await OrderModel.create(input);
      return this.mapDoc<OrderRecord>(doc);
    }
    const ts = nowIso();
    const rec: OrderRecord = { ...input, id: makeId('ord'), createdAt: ts, updatedAt: ts };
    this.snapshot.orders.unshift(rec);
    this.persistDisk();
    return rec;
  }

  async updateOrder(id: string, patch: Partial<OrderRecord>): Promise<OrderRecord | null> {
    if (this.mongoConnected) {
      const doc = await OrderModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? this.mapDoc<OrderRecord>(doc) : null;
    }
    const idx = this.snapshot.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    this.snapshot.orders[idx] = { ...this.snapshot.orders[idx], ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.orders[idx];
  }

  // --- PAYMENTS ---
  async listPayments(): Promise<PaymentRecord[]> {
    if (this.mongoConnected) {
      const docs = await PaymentModel.find().sort({ createdAt: -1 });
      return docs.map((d) => this.mapDoc<PaymentRecord>(d));
    }
    return [...this.snapshot.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findPaymentByOrderId(orderId: string): Promise<PaymentRecord | null> {
    if (this.mongoConnected) {
      const doc = await PaymentModel.findOne({ orderId });
      return doc ? this.mapDoc<PaymentRecord>(doc) : null;
    }
    return this.snapshot.payments.find((p) => p.orderId === orderId) || null;
  }

  async findPaymentByTransactionId(transactionId: string): Promise<PaymentRecord | null> {
    if (!transactionId) return null;
    if (this.mongoConnected) {
      const doc = await PaymentModel.findOne({ transactionId });
      return doc ? this.mapDoc<PaymentRecord>(doc) : null;
    }
    return this.snapshot.payments.find((p) => p.transactionId === transactionId) || null;
  }

  async createPayment(input: Omit<PaymentRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<PaymentRecord> {
    if (this.mongoConnected) {
      const doc = await PaymentModel.create(input);
      return this.mapDoc<PaymentRecord>(doc);
    }
    const ts = nowIso();
    const rec: PaymentRecord = { ...input, id: makeId('pay'), createdAt: ts, updatedAt: ts };
    this.snapshot.payments.unshift(rec);
    this.persistDisk();
    return rec;
  }

  async updatePayment(id: string, patch: Partial<PaymentRecord>): Promise<PaymentRecord | null> {
    if (this.mongoConnected) {
      const doc = await PaymentModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? this.mapDoc<PaymentRecord>(doc) : null;
    }
    const idx = this.snapshot.payments.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.snapshot.payments[idx] = { ...this.snapshot.payments[idx], ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.payments[idx];
  }

  // --- COUPONS ---
  async listCoupons(): Promise<CouponRecord[]> {
    if (this.mongoConnected) {
      const docs = await CouponModel.find().sort({ createdAt: -1 });
      return docs.map((d) => this.mapDoc<CouponRecord>(d));
    }
    return [...this.snapshot.coupons].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findCouponByCode(code: string): Promise<CouponRecord | null> {
    const upper = code.trim().toUpperCase();
    if (this.mongoConnected) {
      const doc = await CouponModel.findOne({ code: upper });
      return doc ? this.mapDoc<CouponRecord>(doc) : null;
    }
    return this.snapshot.coupons.find((c) => c.code.toUpperCase() === upper) || null;
  }

  async createCoupon(input: Omit<CouponRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<CouponRecord> {
    if (this.mongoConnected) {
      const doc = await CouponModel.create(input);
      return this.mapDoc<CouponRecord>(doc);
    }
    const ts = nowIso();
    const rec: CouponRecord = { ...input, id: makeId('cpn'), createdAt: ts, updatedAt: ts };
    this.snapshot.coupons.unshift(rec);
    this.persistDisk();
    return rec;
  }

  async updateCoupon(id: string, patch: Partial<CouponRecord>): Promise<CouponRecord | null> {
    if (this.mongoConnected) {
      const doc = await CouponModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return doc ? this.mapDoc<CouponRecord>(doc) : null;
    }
    const idx = this.snapshot.coupons.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.snapshot.coupons[idx] = { ...this.snapshot.coupons[idx], ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.coupons[idx];
  }

  async deleteCoupon(id: string): Promise<boolean> {
    if (this.mongoConnected) {
      const res = await CouponModel.deleteOne({ _id: id });
      return res.deletedCount > 0;
    }
    const before = this.snapshot.coupons.length;
    this.snapshot.coupons = this.snapshot.coupons.filter((c) => c.id !== id);
    if (this.snapshot.coupons.length !== before) {
      this.persistDisk();
      return true;
    }
    return false;
  }

  // --- REVIEWS ---
  async listReviews(productId?: string): Promise<ReviewRecord[]> {
    if (this.mongoConnected) {
      const docs = await ReviewModel.find(productId ? { productId } : {}).sort({ createdAt: -1 });
      return docs.map((d) => this.mapDoc<ReviewRecord>(d));
    }
    return this.snapshot.reviews
      .filter((r) => !productId || r.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createReview(input: Omit<ReviewRecord, 'id' | 'createdAt'>): Promise<ReviewRecord> {
    if (this.mongoConnected) {
      const doc = await ReviewModel.create(input);
      return this.mapDoc<ReviewRecord>(doc);
    }
    const rec: ReviewRecord = { ...input, id: makeId('rev'), createdAt: nowIso() };
    this.snapshot.reviews.unshift(rec);
    this.persistDisk();
    return rec;
  }

  // --- INVENTORY LOGS ---
  async listInventoryLogs(): Promise<InventoryLogRecord[]> {
    if (this.mongoConnected) {
      const docs = await InventoryLogModel.find().sort({ createdAt: -1 }).limit(150);
      return docs.map((d) => this.mapDoc<InventoryLogRecord>(d));
    }
    return this.snapshot.inventoryLogs.slice(0, 150);
  }

  async addInventoryLog(input: Omit<InventoryLogRecord, 'id' | 'createdAt'>): Promise<InventoryLogRecord> {
    if (this.mongoConnected) {
      const doc = await InventoryLogModel.create(input);
      return this.mapDoc<InventoryLogRecord>(doc);
    }
    const rec: InventoryLogRecord = { ...input, id: makeId('inv'), createdAt: nowIso() };
    this.snapshot.inventoryLogs.unshift(rec);
    this.persistDisk();
    return rec;
  }

  // --- SETTINGS ---
  async getSettings(): Promise<StoreSettingsRecord> {
    if (this.mongoConnected) {
      let doc = await StoreSettingsModel.findOne({ key: 'main' });
      if (!doc) doc = await StoreSettingsModel.create({ key: 'main', ...createInitialData().settings });
      return this.mapDoc<StoreSettingsRecord>(doc);
    }
    return this.snapshot.settings;
  }

  async updateSettings(patch: Partial<StoreSettingsRecord>): Promise<StoreSettingsRecord> {
    if (this.mongoConnected) {
      const doc = await StoreSettingsModel.findOneAndUpdate(
        { key: 'main' },
        { $set: patch },
        { new: true, upsert: true }
      );
      return this.mapDoc<StoreSettingsRecord>(doc);
    }
    this.snapshot.settings = { ...this.snapshot.settings, ...patch, updatedAt: nowIso() };
    this.persistDisk();
    return this.snapshot.settings;
  }

  // --- ADMIN ACTIVITY LOGS ---
  async listAdminLogs(): Promise<AdminActivityLogRecord[]> {
    if (this.mongoConnected) {
      const docs = await AdminActivityLogModel.find().sort({ createdAt: -1 }).limit(100);
      return docs.map((d) => this.mapDoc<AdminActivityLogRecord>(d));
    }
    return this.snapshot.adminLogs.slice(0, 100);
  }

  async addAdminLog(input: Omit<AdminActivityLogRecord, 'id' | 'createdAt'>): Promise<void> {
    if (this.mongoConnected) {
      await AdminActivityLogModel.create(input);
      return;
    }
    this.snapshot.adminLogs.unshift({ ...input, id: makeId('act'), createdAt: nowIso() });
    if (this.snapshot.adminLogs.length > 250) this.snapshot.adminLogs.length = 250;
    this.persistDisk();
  }
}

export const db = new StoreRepository();

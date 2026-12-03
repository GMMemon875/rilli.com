export type UserRole = 'customer' | 'admin';
export type UserStatus = 'active' | 'blocked';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  wishlist: string[];
  resetTokenHash?: string;
  resetTokenExpires?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  province: string;
  city: string;
  streetAddress: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariantRecord {
  id: string;
  label: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  weight?: string;
}

export interface ProductSpecification {
  key: string;
  value: string;
}

export interface ProductRecord {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  regularPrice: number;
  salePrice?: number | null;
  weightLabel: string;
  stock: number;
  images: string[];
  variants: ProductVariantRecord[];
  specifications: ProductSpecification[];
  isFeatured: boolean;
  featuredPriority: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isPublished: boolean;
  salesCount: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItemRecord {
  productId: string;
  variantId: string | null;
  quantity: number;
}

export interface CartRecord {
  id: string;
  ownerKey: string;
  items: CartItemRecord[];
  updatedAt: string;
}

export type PaymentMethod = 'cod' | 'bank_transfer' | 'safepay_sandbox' | 'payfast_sandbox';
export type PaymentStatus = 'Pending' | 'Awaiting Verification' | 'Paid' | 'Failed' | 'Refunded' | 'Partially Refunded';
export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned';

export interface OrderItemSnapshot {
  productId: string;
  variantId: string | null;
  productName: string;
  variantLabel: string;
  sku: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderStatusHistoryItem {
  status: OrderStatus;
  note: string;
  changedBy: string;
  changedAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    email: string;
    province: string;
    city: string;
    streetAddress: string;
    postalCode: string;
  };
  orderNotes: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory: OrderStatusHistoryItem[];
  courierName: string;
  trackingNumber: string;
  internalNotes: string;
  bankTransferRef: string;
  bankReceiptUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  method: PaymentMethod;
  provider: string;
  amount: number;
  status: PaymentStatus;
  transactionId: string;
  reference: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxDiscount: number;
  startDate: string;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  perCustomerLimit: number;
  usedByUsers: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  city: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface InventoryLogRecord {
  id: string;
  productId: string;
  productName: string;
  variantId: string | null;
  variantLabel: string;
  changeAmount: number;
  previousStock: number;
  newStock: number;
  reason: string;
  actorName: string;
  createdAt: string;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  image: string;
  isActive: boolean;
}

export interface StoreSettingsRecord {
  storeName: string;
  tagline: string;
  announcementText: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  currency: string;
  defaultDeliveryFee: number;
  freeDeliveryThreshold: number;
  cityDeliveryFees: { city: string; fee: number }[];
  autoConfirmCod: boolean;
  taxPercent: number;
  storeAvailable: boolean;
  bankDetails: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    iban: string;
  };
  banners: BannerItem[];
  aboutUs: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    whatsapp: string;
  };
  newsletterSubscribers: string[];
  adminClaimedEmail: string;
  adminClaimedHash: string;
  updatedAt: string;
}

export interface AdminActivityLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

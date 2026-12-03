export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  status: 'active' | 'blocked';
  wishlist: string[];
  createdAt?: string;
}

export interface Address {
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
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  weight?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  category?: Category | null;
  shortDescription: string;
  description: string;
  regularPrice: number;
  salePrice?: number | null;
  weightLabel: string;
  stock: number;
  images: string[];
  variants: ProductVariant[];
  specifications: { key: string; value: string }[];
  isFeatured: boolean;
  featuredPriority: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isPublished: boolean;
  salesCount: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug?: string;
  name?: string;
  image?: string;
  variantId: string | null;
  variantLabel?: string;
  sku?: string;
  unitPrice?: number;
  regularPrice?: number;
  quantity: number;
  availableStock?: number;
  unavailable?: boolean;
  reason?: string;
  lineTotal?: number;
}

export interface CartData {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

export type PaymentMethod = 'cod' | 'bank_transfer' | 'safepay_sandbox' | 'payfast_sandbox';
export type PaymentStatus = 'Pending' | 'Awaiting Verification' | 'Paid' | 'Failed' | 'Refunded' | 'Partially Refunded';
export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned';

export interface Order {
  id: string;
  orderNumber: string;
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
  items: {
    productId: string;
    variantId: string | null;
    productName: string;
    variantLabel: string;
    sku: string;
    image: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory: {
    status: OrderStatus;
    note: string;
    changedBy: string;
    changedAt: string;
  }[];
  courierName: string;
  trackingNumber: string;
  internalNotes: string;
  bankTransferRef: string;
  bankReceiptUrl: string;
  createdAt: string;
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
}

export interface Coupon {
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
  isActive: boolean;
}

export interface Review {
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

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  image: string;
  isActive: boolean;
}

export interface StoreSettings {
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
  banners: Banner[];
  aboutUs: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    whatsapp: string;
  };
}

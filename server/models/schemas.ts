import mongoose, { Schema } from 'mongoose';

// 1. User Schema
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer', index: true },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    wishlist: [{ type: String }],
    resetTokenHash: { type: String },
    resetTokenExpires: { type: Date },
  },
  { timestamps: true }
);

// 2. Address Schema
const addressSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    label: { type: String, default: 'Home' },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    province: { type: String, required: true },
    city: { type: String, required: true },
    streetAddress: { type: String, required: true },
    postalCode: { type: String, default: '' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// 3. Category Schema
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// 4. Product & Variant Schema
const variantSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    sku: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    weight: { type: String, default: '' },
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    sku: { type: String, required: true, unique: true, index: true },
    categoryId: { type: String, required: true, index: true },
    shortDescription: { type: String, default: '' },
    description: { type: String, required: true },
    regularPrice: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, min: 0 },
    weightLabel: { type: String, default: '' },
    stock: { type: Number, required: true, min: 0, default: 0 },
    images: [{ type: String }],
    variants: [variantSchema],
    specifications: [
      {
        key: { type: String, required: true },
        value: { type: String, required: true },
        _id: false,
      },
    ],
    isFeatured: { type: Boolean, default: false, index: true },
    featuredPriority: { type: Number, default: 10 },
    isBestSeller: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isPublished: { type: Boolean, default: true, index: true },
    salesCount: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
productSchema.index({ name: 'text', description: 'text', sku: 'text' });

// 5. Cart Schema
const cartSchema = new Schema(
  {
    ownerKey: { type: String, required: true, unique: true, index: true },
    items: [
      {
        productId: { type: String, required: true },
        variantId: { type: String, default: null },
        quantity: { type: Number, required: true, min: 1 },
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

// 6. Order & OrderItem Snapshot Schema
const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    variantId: { type: String, default: null },
    productName: { type: String, required: true },
    variantLabel: { type: String, default: '' },
    sku: { type: String, required: true },
    image: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, unique: true, sparse: true, index: true },
    userId: { type: String, default: null, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, index: true },
    customerPhone: { type: String, required: true, index: true },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
      province: { type: String, required: true },
      city: { type: String, required: true },
      streetAddress: { type: String, required: true },
      postalCode: { type: String, default: '' },
    },
    orderNotes: { type: String, default: '' },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: null },
    deliveryFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['cod', 'bank_transfer', 'safepay_sandbox', 'payfast_sandbox'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Awaiting Verification', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'],
      default: 'Pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'],
      default: 'Pending',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        changedBy: { type: String, required: true },
        changedAt: { type: Date, default: Date.now },
        _id: false,
      },
    ],
    courierName: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    internalNotes: { type: String, default: '' },
    bankTransferRef: { type: String, default: '' },
    bankReceiptUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

// 7. Payment Schema
const paymentSchema = new Schema(
  {
    orderId: { type: String, required: true, index: true },
    orderNumber: { type: String, required: true, index: true },
    method: { type: String, required: true },
    provider: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Awaiting Verification', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'],
      default: 'Pending',
      index: true,
    },
    transactionId: { type: String, index: true },
    reference: { type: String, default: '' },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

// 8. Coupon Schema
const couponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    type: { type: String, enum: ['percentage', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    usageLimit: { type: Number, default: 100 },
    usedCount: { type: Number, default: 0 },
    perCustomerLimit: { type: Number, default: 1 },
    usedByUsers: [{ type: String }],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// 9. Review Schema
const reviewSchema = new Schema(
  {
    productId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    city: { type: String, default: 'Pakistan' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    verifiedPurchase: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// 10. InventoryLog Schema
const inventoryLogSchema = new Schema(
  {
    productId: { type: String, required: true, index: true },
    productName: { type: String, required: true },
    variantId: { type: String, default: null },
    variantLabel: { type: String, default: '' },
    changeAmount: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: { type: String, required: true },
    actorName: { type: String, required: true },
  },
  { timestamps: true }
);

// 11. StoreSettings Schema
const storeSettingsSchema = new Schema(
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

// 12. AdminActivityLog Schema
const adminActivityLogSchema = new Schema(
  {
    adminId: { type: String, required: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: '' },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const AddressModel = mongoose.models.Address || mongoose.model('Address', addressSchema);
export const CategoryModel = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const ProductModel = mongoose.models.Product || mongoose.model('Product', productSchema);
export const CartModel = mongoose.models.Cart || mongoose.model('Cart', cartSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', orderSchema);
export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const CouponModel = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
export const ReviewModel = mongoose.models.Review || mongoose.model('Review', reviewSchema);
export const InventoryLogModel = mongoose.models.InventoryLog || mongoose.model('InventoryLog', inventoryLogSchema);
export const StoreSettingsModel = mongoose.models.StoreSettings || mongoose.model('StoreSettings', storeSettingsSchema);
export const AdminActivityLogModel =
  mongoose.models.AdminActivityLog || mongoose.model('AdminActivityLog', adminActivityLogSchema);

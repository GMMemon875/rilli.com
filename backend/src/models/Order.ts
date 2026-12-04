import mongoose, { Schema } from 'mongoose';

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

export const OrderModel = mongoose.models.Order || mongoose.model('Order', orderSchema);

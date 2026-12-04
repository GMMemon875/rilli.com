import mongoose, { Schema } from 'mongoose';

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

export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);

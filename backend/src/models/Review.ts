import mongoose, { Schema } from 'mongoose';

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

export const ReviewModel = mongoose.models.Review || mongoose.model('Review', reviewSchema);

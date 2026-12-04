import mongoose, { Schema } from 'mongoose';

const wishlistSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    productIds: [{ type: String }],
  },
  { timestamps: true }
);

export const WishlistModel = mongoose.models.Wishlist || mongoose.model('Wishlist', wishlistSchema);

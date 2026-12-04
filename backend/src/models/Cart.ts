import mongoose, { Schema } from 'mongoose';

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

export const CartModel = mongoose.models.Cart || mongoose.model('Cart', cartSchema);

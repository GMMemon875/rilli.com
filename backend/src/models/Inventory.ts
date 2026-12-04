import mongoose, { Schema } from 'mongoose';

const inventorySchema = new Schema(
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

export const InventoryModel = mongoose.models.Inventory || mongoose.model('Inventory', inventorySchema);

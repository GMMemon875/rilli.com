import mongoose, { Schema } from 'mongoose';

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

export const ProductModel = mongoose.models.Product || mongoose.model('Product', productSchema);

import crypto from 'crypto';

export function makeId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function mapDoc<T>(doc: any): T {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id && !obj.id) obj.id = String(obj._id);
  delete obj._id;
  delete obj.__v;
  if (obj.createdAt instanceof Date) obj.createdAt = obj.createdAt.toISOString();
  if (obj.updatedAt instanceof Date) obj.updatedAt = obj.updatedAt.toISOString();
  if (obj.verifiedAt instanceof Date) obj.verifiedAt = obj.verifiedAt.toISOString();
  if (obj.startDate instanceof Date) obj.startDate = obj.startDate.toISOString();
  if (obj.expiryDate instanceof Date) obj.expiryDate = obj.expiryDate.toISOString();
  if (obj.resetTokenExpires instanceof Date) obj.resetTokenExpires = obj.resetTokenExpires.toISOString();
  if (Array.isArray(obj.statusHistory)) {
    obj.statusHistory = obj.statusHistory.map((h: any) => ({
      ...h,
      changedAt: h.changedAt instanceof Date ? h.changedAt.toISOString() : h.changedAt,
    }));
  }
  return obj as T;
}

export function mapDocs<T>(docs: any[]): T[] {
  return docs.map((d) => mapDoc<T>(d));
}

export function effectivePrice(p: { regularPrice: number; salePrice?: number | null }): number {
  return p.salePrice && p.salePrice > 0 && p.salePrice < p.regularPrice ? p.salePrice : p.regularPrice;
}

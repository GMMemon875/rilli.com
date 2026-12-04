import mongoose, { Schema } from 'mongoose';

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

export const AdminActivityLogModel =
  mongoose.models.AdminActivityLog || mongoose.model('AdminActivityLog', adminActivityLogSchema);

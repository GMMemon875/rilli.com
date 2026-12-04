import { AdminActivityLogModel } from '../models/index.js';

export async function recordAdminAction(input: {
  adminId: string;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
}): Promise<void> {
  await AdminActivityLogModel.create({
    adminId: input.adminId,
    adminEmail: input.adminEmail,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId || '',
    details: input.details || '',
  });
}

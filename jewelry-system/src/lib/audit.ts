import prisma from "./prisma";

export type AuditAction =
  | "ITEM_CREATED"
  | "ITEM_SOLD"
  | "ITEM_EDITED"
  | "ITEM_DELETED"
  | "USER_LOGIN"
  | "USER_LOGOUT"
  | "USER_CREATED"
  | "SETTING_CHANGED"
  | "SALE_CREATED";

export async function logAudit(params: {
  action: AuditAction;
  entity: string;
  entityId?: string;
  details?: string;
  userId?: string;
}) {
  await prisma.auditLog.create({
    data: {
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      details: params.details,
      userId: params.userId,
    },
  });
}

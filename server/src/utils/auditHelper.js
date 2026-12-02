import AuditLog from "../models/auditLogModel.js";

export const logAudit = async ({
  actorId,
  actorRole,
  action,
  targetType,
  targetId,
  details = {},
  ipAddress = "",
}) => {
  try {
    return await AuditLog.create({
      actorId,
      actorRole,
      action,
      targetType,
      targetId: String(targetId),
      details,
      ipAddress,
    });
  } catch (err) {
    console.error("Audit log error:", err.message);
    return null;
  }
};

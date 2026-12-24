import { AuditEvent } from "../models/AuditEvent.js";

// Only insert and read. There is intentionally no function that changes or deletes an event.

export function insert(event) {
  return AuditEvent.create(event);
}

export function listByUser(userId, limit) {
  return AuditEvent.find({ userId }).sort({ occurredAt: -1 }).limit(limit).lean();
}

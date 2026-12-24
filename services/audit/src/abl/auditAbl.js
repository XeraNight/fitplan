import { badRequest, toInt } from "@fitplan/shared";
import * as auditDao from "../dao/auditDao.js";
import { EVENT_TYPES } from "../models/AuditEvent.js";

// The audit log (Technical Design §6.4): who did what and when.
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

// The user comes from the x-user-id header and the time from this service, never from the body.
export async function record(userId, { eventType, service, entityType, entityId, payload } = {}) {
  if (!EVENT_TYPES.includes(eventType)) {
    throw badRequest("AUDIT_EVENT_TYPE_UNKNOWN", "Unknown event type", { eventType });
  }
  const occurredAt = new Date();
  return auditDao.insert({
    eventType,
    userId,
    service,
    entityType,
    entityId,
    payload,
    occurredAt,
  });
}

// The user's own events, newest first.
export function listMine(userId, { limit } = {}) {
  return auditDao.listByUser(userId, toInt(limit, DEFAULT_LIMIT, MAX_LIMIT));
}

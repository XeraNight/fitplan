import mongoose from "mongoose";
import { notFound } from "@fitplan/shared";
import * as sessionDao from "../dao/sessionDao.js";

// US4: the user's finished workouts, newest first, page by page.
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export async function list(userId, { page, limit } = {}) {
  const p = toInt(page, 1);
  const l = Math.min(toInt(limit, DEFAULT_LIMIT), MAX_LIMIT);
  const [sessions, total] = await Promise.all([
    sessionDao.listCompleted(userId, { page: p, limit: l }),
    sessionDao.countCompleted(userId),
  ]);
  return { items: sessions.map(summary), page: p, total };
}

// One finished workout with every set; another user's workout answers 404.
export async function detail(userId, id) {
  const session = mongoose.isValidObjectId(id)
    ? await sessionDao.getCompletedForUser(userId, id)
    : null;
  if (!session) throw notFound("SESSION_NOT_FOUND", "Workout not found");
  return session;
}

// SessionSummary (Technical Design §9.4)
function summary(s) {
  return {
    id: String(s._id),
    routineName: s.routineName,
    startTime: s.startTime,
    durationSec: s.durationSec,
    totalVolumeKg: s.totalVolumeKg,
    prCount: s.sets.filter((set) => set.isPR).length,
  };
}

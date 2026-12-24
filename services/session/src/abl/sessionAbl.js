import mongoose from "mongoose";
import { badRequest, conflict, createAuditClient, notFound } from "@fitplan/shared";
import * as sessionDao from "../dao/sessionDao.js";
import * as routineClient from "../clients/routineClient.js";
import * as prAbl from "./prAbl.js";
import { MAX_WEIGHT_KG, MIN_WEIGHT_KG } from "../models/WorkoutSession.js";

// All rules of a workout live in this file: R-3 (one active workout), R-2 (weight), the set limit
// of the plan and the order start → log sets → finish or discard. R-4 is in prAbl.js.
const audit = createAuditClient({
  url: process.env.AUDIT_URL,
  key: process.env.INTERNAL_KEY,
  service: "session",
});

const MIN_REPS = 1;
const MAX_REPS = 100;

export async function start(userId, routineId) {
  const active = await sessionDao.findActive(userId);
  if (active) throw activeExists(active);
  if (!mongoose.isValidObjectId(routineId))
    throw notFound("ROUTINE_NOT_FOUND", "Routine not found");

  const routine = await routineClient.getRoutine(userId, routineId);
  // the routine is copied: later changes of the routine do not change this workout
  const plan = routine.exercises.map(
    ({ exerciseId, exerciseName, targetSets, repMin, repMax, restSeconds }) => ({
      exerciseId,
      exerciseName,
      targetSets,
      repMin,
      repMax,
      restSeconds,
    }),
  );

  let session;
  try {
    session = await sessionDao.insertActive({
      userId,
      routineId,
      routineName: routine.name,
      plan,
      startTime: new Date(),
    });
  } catch (err) {
    // R-3 at the database level: two starts at the same moment, the unique index lets one win
    if (err.code === 11000) throw activeExists(await sessionDao.findActive(userId));
    throw err;
  }
  sendAudit("SESSION_STARTED", userId, session, { routineName: session.routineName });
  return session;
}

export function getActive(userId) {
  return sessionDao.findActive(userId);
}

export async function logSet(userId, sessionId, dto = {}) {
  const session = await getOwn(userId, sessionId);
  if (session.status !== "active") throw notActive();

  const item = session.plan.find((p) => String(p.exerciseId) === String(dto.exerciseId));
  if (!item)
    throw badRequest("SET_EXERCISE_NOT_IN_PLAN", "This exercise is not part of the workout.");
  // the plan is also the limit: an exercise takes exactly as many sets as the routine says
  const logged = session.sets.filter((s) => String(s.exerciseId) === String(item.exerciseId));
  if (logged.length >= item.targetSets) throw limitReached(item);

  const { weightKg, reps } = dto;
  // R-2: 0 kg < weight < 500 kg, whole kilograms
  if (typeof weightKg !== "number" || !(weightKg > MIN_WEIGHT_KG && weightKg < MAX_WEIGHT_KG)) {
    throw badRequest(
      "SET_WEIGHT_OUT_OF_RANGE",
      "Weight must be more than 0 and less than 500 kg.",
      { weightKg },
    );
  }
  if (!Number.isInteger(weightKg)) {
    throw badRequest("SET_WEIGHT_NOT_WHOLE_KG", "Weight must be a whole number of kilograms.", {
      weightKg,
    });
  }
  if (!Number.isInteger(reps) || reps < MIN_REPS || reps > MAX_REPS) {
    throw badRequest("SET_REPS_INVALID", "Reps must be a whole number from 1 to 100.", { reps });
  }

  const at = new Date();
  const setNumber = logged.length + 1;
  const { isPR } = await prAbl.evaluateSet({
    userId,
    exerciseId: item.exerciseId,
    exerciseName: item.exerciseName,
    sessionId: session._id,
    weightKg,
    at,
  });
  const updated = await sessionDao.pushSet(
    userId,
    session._id,
    {
      exerciseId: item.exerciseId,
      exerciseName: item.exerciseName,
      setNumber,
      weightKg,
      reps,
      isPR,
      loggedAt: at,
    },
    item.targetSets,
  );
  if (!updated) {
    // in the meantime the workout was finished or discarded, or another request took the last set:
    // the set is not saved, so it must not leave a record either
    await prAbl.recalculateRecords(userId, session._id);
    const now = await sessionDao.getByIdForUser(userId, session._id);
    throw now?.status === "active" ? limitReached(item) : notActive();
  }

  const set = updated.sets.at(-1);
  sendAudit("SET_LOGGED", userId, updated, { exerciseName: item.exerciseName, weightKg, reps });
  if (isPR)
    sendAudit("PR_ACHIEVED", userId, updated, { exerciseName: item.exerciseName, weightKg });
  return { set, isPR };
}

export async function finish(userId, sessionId) {
  const session = await getOwn(userId, sessionId);
  if (session.status !== "active") throw notActive();
  // no empty workout in the history (Technical Design §8.6); sets are never removed, so a set
  // that arrives at the same moment can only make the workout non-empty
  if (session.sets.length === 0)
    throw conflict("SESSION_EMPTY", "A workout without sets cannot be saved. Discard it instead.");
  const endTime = new Date();
  const updated = await sessionDao.complete(userId, session._id, {
    endTime,
    durationSec: Math.round((endTime - new Date(session.startTime)) / 1000),
    totalVolumeKg: session.sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0),
  });
  if (!updated) throw notActive();
  sendAudit("SESSION_FINISHED", userId, updated, { totalVolumeKg: updated.totalVolumeKg });
  return updated;
}

export async function discard(userId, sessionId) {
  const session = await getOwn(userId, sessionId);
  if (session.status !== "active") throw notActive();
  const updated = await sessionDao.discard(userId, session._id, new Date());
  if (!updated) throw notActive();
  await prAbl.recalculateRecords(userId, session._id); // its records no longer count (R-4)
  sendAudit("SESSION_DISCARDED", userId, updated);
  return updated;
}

// A workout of another user answers exactly like a workout that does not exist.
async function getOwn(userId, sessionId) {
  const session = mongoose.isValidObjectId(sessionId)
    ? await sessionDao.getByIdForUser(userId, sessionId)
    : null;
  if (!session) throw notFound("SESSION_NOT_FOUND", "Workout not found");
  return session;
}

function activeExists(active) {
  return conflict("ACTIVE_SESSION_EXISTS", "You already have an unfinished workout.", {
    sessionId: active ? String(active._id) : undefined,
  });
}

function limitReached(item) {
  return badRequest(
    "SET_LIMIT_REACHED",
    `All ${item.targetSets} planned sets of this exercise are logged.`,
    { targetSets: item.targetSets },
  );
}

function notActive() {
  return conflict("SESSION_NOT_ACTIVE", "This workout is already finished.");
}

function sendAudit(eventType, userId, session, payload = {}) {
  audit.send(eventType, {
    userId,
    entityType: "WorkoutSession",
    entityId: String(session._id),
    payload,
  });
}

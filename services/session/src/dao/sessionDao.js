import { WorkoutSession } from "../models/WorkoutSession.js";

// The only place that queries workouts. Every function filters by userId, and the functions
// that change a workout only touch it while it is still active.
const ACTIVE = "active";

export async function insertActive(doc) {
  return (await WorkoutSession.create({ ...doc, status: ACTIVE })).toObject();
}

export function findActive(userId) {
  return WorkoutSession.findOne({ userId, status: ACTIVE }).lean();
}

export function getByIdForUser(userId, id) {
  return WorkoutSession.findOne({ _id: id, userId }).lean();
}

// Adds a set only if the workout is still active and the exercise has fewer than maxSets sets;
// both conditions are checked by MongoDB in the same atomic update. Returns the workout or null.
export function pushSet(userId, sessionId, set, maxSets) {
  const setsOfExercise = {
    $size: { $filter: { input: "$sets", cond: { $eq: ["$$this.exerciseId", set.exerciseId] } } },
  };
  return WorkoutSession.findOneAndUpdate(
    { _id: sessionId, userId, status: ACTIVE, $expr: { $lt: [setsOfExercise, maxSets] } },
    { $push: { sets: set } },
    { new: true, runValidators: true },
  ).lean();
}

export function complete(userId, id, { endTime, durationSec, totalVolumeKg }) {
  return WorkoutSession.findOneAndUpdate(
    { _id: id, userId, status: ACTIVE },
    { $set: { status: "completed", endTime, durationSec, totalVolumeKg } },
    { new: true },
  ).lean();
}

export function discard(userId, id, endTime) {
  return WorkoutSession.findOneAndUpdate(
    { _id: id, userId, status: ACTIVE },
    { $set: { status: "discarded", endTime } },
    { new: true },
  ).lean();
}

// History (US4): only completed workouts, newest first.
export function listCompleted(userId, { page, limit }) {
  return WorkoutSession.find({ userId, status: "completed" })
    .sort({ startTime: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
}

export function countCompleted(userId) {
  return WorkoutSession.countDocuments({ userId, status: "completed" });
}

export function getCompletedForUser(userId, id) {
  return WorkoutSession.findOne({ _id: id, userId, status: "completed" }).lean();
}

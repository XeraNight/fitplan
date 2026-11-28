import { ProgressLog } from "../models/ProgressLog.js";

// The PR registry: one document per (user, exercise) with the heaviest weight so far (R-4).

export function findOne(userId, exerciseId) {
  return ProgressLog.findOne({ userId, exerciseId }).lean();
}

// The first set of an exercise becomes the baseline. A second baseline for the same
// (user, exercise) is rejected by the unique index (E11000).
export function createBaseline(doc) {
  return ProgressLog.create(doc);
}

// Atomic: the record is raised only if the new weight is strictly higher than the stored one.
// MongoDB checks the condition and writes in one step, so two sets logged at the same moment
// cannot both win. Returns true when the record was raised (= a new PR).
export async function raiseMaxWeight(userId, exerciseId, weightKg, at, sessionId) {
  const result = await ProgressLog.updateOne(
    { userId, exerciseId, maxWeightKg: { $lt: weightKg } },
    { $set: { maxWeightKg: weightKg, maxWeightAt: at, maxWeightSessionId: sessionId } },
  );
  return result.modifiedCount === 1;
}

export function listByUser(userId) {
  return ProgressLog.find({ userId }).sort({ exerciseName: 1 }).lean();
}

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

// Taking back the records of a discarded workout (Technical Design §8.4). Both changes work only
// while the record still comes from that workout, so a newer record is never lost.

export function listFromSession(userId, sessionId) {
  return ProgressLog.find({ userId, maxWeightSessionId: sessionId }).lean();
}

export function replaceRecord(userId, exerciseId, sessionId, best) {
  const { maxWeightKg, maxWeightAt, maxWeightSessionId } = best;
  return ProgressLog.updateOne(
    { userId, exerciseId, maxWeightSessionId: sessionId },
    { $set: { maxWeightKg, maxWeightAt, maxWeightSessionId } },
  );
}

export function removeRecord(userId, exerciseId, sessionId) {
  return ProgressLog.deleteOne({ userId, exerciseId, maxWeightSessionId: sessionId });
}

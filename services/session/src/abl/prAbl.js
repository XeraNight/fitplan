import * as analyticsDao from "../dao/analyticsDao.js";
import * as progressLogDao from "../dao/progressLogDao.js";

// R-4 in one file (Technical Design §8.4): a set is a personal record when its weight is
// strictly higher than the heaviest weight the user ever logged for that exercise.
// The first set of an exercise is the baseline, not a record. Reps do not matter.
export async function evaluateSet({ userId, exerciseId, exerciseName, sessionId, weightKg, at }) {
  const existing = await progressLogDao.findOne(userId, exerciseId);
  if (!existing) {
    try {
      await progressLogDao.createBaseline({
        userId,
        exerciseId,
        exerciseName,
        maxWeightKg: weightKg,
        maxWeightAt: at,
        maxWeightSessionId: sessionId,
      });
      return { isPR: false };
    } catch (err) {
      // another set of the same exercise created the baseline at the same moment
      if (err.code !== 11000) throw err;
    }
  }
  const isPR = await progressLogDao.raiseMaxWeight(userId, exerciseId, weightKg, at, sessionId);
  return { isPR };
}

// Takes back the records of a workout whose sets do not count (discarded, or a set that was refused
// at the last moment). Each one goes back to the heaviest set of the workouts that were not
// discarded; without such a set it is deleted and the next set is a baseline again.
export async function recalculateRecords(userId, sessionId) {
  const records = await progressLogDao.listFromSession(userId, sessionId);
  if (records.length === 0) return;
  const heaviest = await analyticsDao.heaviestSets({ userId, status: { $ne: "discarded" } });
  for (const { exerciseId } of records) {
    const best = heaviest.find((set) => String(set.exerciseId) === String(exerciseId));
    if (best) await progressLogDao.replaceRecord(userId, exerciseId, sessionId, best);
    else await progressLogDao.removeRecord(userId, exerciseId, sessionId);
  }
}

// US3: the record of every trained exercise. Only finished workouts count here, like in the chart.
export function listPRs(userId) {
  return analyticsDao.heaviestSets({ userId, status: "completed" });
}

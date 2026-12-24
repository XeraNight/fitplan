// Repairs records saved before a discarded workout took its records back (Technical Design §8.4).
// Compares every ProgressLog with the heaviest set of the workouts that were not discarded.
// Run: npm run db:records -w @fitplan/session               lists the differences, changes nothing
//      npm run db:records -w @fitplan/session -- --write    corrects them
import { connectDb, disconnectDb } from "../src/db.js";
import { heaviestSets } from "../src/dao/analyticsDao.js";
import { removeRecord, replaceRecord } from "../src/dao/progressLogDao.js";
import { ProgressLog } from "../src/models/ProgressLog.js";

const write = process.argv.includes("--write");
const connection = await connectDb(process.env.MONGODB_URI);
console.log(`Connected to database "${connection.name}"`);

let wrong = 0;
for (const userId of await ProgressLog.distinct("userId")) {
  const heaviest = await heaviestSets({ userId, status: { $ne: "discarded" } });
  for (const record of await ProgressLog.find({ userId }).lean()) {
    const best = heaviest.find((set) => String(set.exerciseId) === String(record.exerciseId));
    if (best?.maxWeightKg === record.maxWeightKg) continue;
    wrong += 1;
    const { exerciseName, exerciseId, maxWeightKg, maxWeightSessionId } = record;
    console.log(`${exerciseName}: ${maxWeightKg} kg -> ${best?.maxWeightKg ?? "no record"}`);
    if (!write) continue;
    if (best) await replaceRecord(userId, exerciseId, maxWeightSessionId, best);
    else await removeRecord(userId, exerciseId, maxWeightSessionId);
  }
}
const next = wrong && !write ? ", run again with -- --write to correct them" : "";
console.log(`${wrong} wrong records ${write ? "corrected" : "found"}${next}`);
await disconnectDb();

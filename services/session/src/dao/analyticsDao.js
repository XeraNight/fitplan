import mongoose from "mongoose";
import { WorkoutSession } from "../models/WorkoutSession.js";

// The only aggregations of the project. Unlike find(), an aggregation does not convert a text id
// to an ObjectId, so it is done here.
const toId = (id) => new mongoose.Types.ObjectId(String(id));

// US3: the last finished workouts with the exercise, oldest first. One row per workout:
// { sessionId, date, topWeightKg, tonnageKg, isPR }
export function exerciseSeries(userId, exerciseId, last) {
  const id = toId(exerciseId);
  return WorkoutSession.aggregate([
    { $match: { userId, status: "completed", "sets.exerciseId": id } },
    { $sort: { startTime: -1 } },
    { $limit: last },
    { $unwind: "$sets" }, // one document per set
    { $match: { "sets.exerciseId": id } },
    {
      $group: {
        _id: "$_id", // back to one document per workout
        date: { $first: "$startTime" },
        topWeightKg: { $max: "$sets.weightKg" },
        tonnageKg: { $sum: { $multiply: ["$sets.weightKg", "$sets.reps"] } },
        isPR: { $max: "$sets.isPR" }, // true when at least one set was a record
      },
    },
    { $sort: { date: 1 } },
    { $project: { _id: 0, sessionId: "$_id", date: 1, topWeightKg: 1, tonnageKg: 1, isPR: 1 } },
  ]);
}

// The heaviest set of every exercise in the workouts that match the filter (the earliest one of
// equal weights), sorted by name. The rows have the same fields as a ProgressLog.
export function heaviestSets(filter) {
  return WorkoutSession.aggregate([
    { $match: filter },
    { $unwind: "$sets" },
    { $sort: { "sets.weightKg": -1, "sets.loggedAt": 1 } },
    {
      $group: {
        _id: "$sets.exerciseId",
        exerciseName: { $first: "$sets.exerciseName" },
        maxWeightKg: { $first: "$sets.weightKg" },
        maxWeightAt: { $first: "$sets.loggedAt" },
        maxWeightSessionId: { $first: "$_id" },
      },
    },
    { $sort: { exerciseName: 1 } },
    { $set: { exerciseId: "$_id" } },
    { $unset: "_id" },
  ]);
}

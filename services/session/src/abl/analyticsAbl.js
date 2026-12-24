import mongoose from "mongoose";
import { toInt } from "@fitplan/shared";
import * as analyticsDao from "../dao/analyticsDao.js";

// US3: the numbers behind the progress chart of one exercise.
const DEFAULT_LAST = 10;
const MAX_LAST = 50;

// An exercise the user never trained (or an id that does not exist) simply has no points.
export async function exerciseProgress(userId, exerciseId, { last } = {}) {
  if (!mongoose.isValidObjectId(exerciseId)) return { points: [] };
  const count = toInt(last, DEFAULT_LAST, MAX_LAST);
  return { points: await analyticsDao.exerciseSeries(userId, exerciseId, count) };
}

import "./setup.js";
import { beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { WorkoutSession } from "../src/models/WorkoutSession.js";
import { INTERNAL_KEY, asUser, bench, press } from "./helpers.js";

const app = createApp({ internalKey: INTERNAL_KEY });
const alex = asUser(app, "alex");
const tomas = asUser(app, "tomas");

const day = (n) => new Date(Date.UTC(2026, 10, n, 7, 0));
const set = (exercise, weightKg, reps, isPR = false) => ({
  exerciseId: exercise.exerciseId,
  exerciseName: exercise.exerciseName,
  setNumber: 1,
  weightKg,
  reps,
  isPR,
});
const workout = (userId, status, startDay, sets) => ({
  userId,
  routineId: new mongoose.Types.ObjectId(),
  routineName: "Push Day",
  status,
  startTime: day(startDay),
  sets,
});

const progress = async (user, query = "") =>
  (await user.get(`/analytics/exercises/${bench.exerciseId}${query}`).expect(200)).body.points;

beforeEach(async () => {
  await WorkoutSession.insertMany([
    // saved in another order than the dates, so the test also proves the sorting
    workout("alex", "completed", 9, [set(bench, 100, 8), set(bench, 105, 6, true)]),
    workout("alex", "completed", 2, [set(bench, 100, 8), set(bench, 95, 10), set(press, 50, 8)]),
    workout("alex", "completed", 16, [set(bench, 90, 5), set(press, 60, 8, true)]),
    workout("alex", "completed", 18, [set(press, 55, 8)]),
    workout("alex", "discarded", 20, [set(bench, 300, 1, true)]),
    workout("alex", "active", 23, [set(bench, 200, 1, true)]),
    workout("tomas", "completed", 10, [set(bench, 60, 8)]),
  ]);
});

describe("Analytics API (US3)", () => {
  it("one point per finished workout, oldest first: top weight, tonnage and PR", async () => {
    const points = await progress(alex);
    expect(points).toEqual([
      expect.objectContaining({ date: day(2).toISOString(), topWeightKg: 100, isPR: false }),
      expect.objectContaining({ date: day(9).toISOString(), topWeightKg: 105, isPR: true }),
      expect.objectContaining({ date: day(16).toISOString(), topWeightKg: 90, isPR: false }),
    ]);
    // only the sets of this exercise count: 100×8 + 95×10, 100×8 + 105×6, 90×5
    expect(points.map((p) => p.tonnageKg)).toEqual([1750, 1430, 450]);
    expect(points[0].sessionId).toMatch(/^[0-9a-f]{24}$/);
  });

  it("?last=2 returns the two newest workouts, still oldest first", async () => {
    expect((await progress(alex, "?last=2")).map((p) => p.topWeightKg)).toEqual([105, 90]);
  });

  it("a wrong ?last is replaced by the default 10", async () => {
    expect(await progress(alex, "?last=abc")).toHaveLength(3);
    expect(await progress(alex, "?last=-1")).toHaveLength(3);
  });

  it("only the user's own workouts", async () => {
    expect((await progress(tomas)).map((p) => p.topWeightKg)).toEqual([60]);
  });

  it("an exercise without workouts or a malformed id -> no points, no error", async () => {
    const unknown = new mongoose.Types.ObjectId();
    for (const id of [unknown, "not-an-id"]) {
      const { body } = await alex.get(`/analytics/exercises/${id}`).expect(200);
      expect(body).toEqual({ points: [] });
    }
  });
});

describe("Records overview (US3)", () => {
  const records = async (user) =>
    (await user.get("/progress/prs").expect(200)).body.map((r) => [r.exerciseName, r.maxWeightKg]);

  it("one record per trained exercise, from finished workouts only, sorted by name", async () => {
    // the running workout (200 kg) and the discarded one (300 kg) do not count
    expect(await records(alex)).toEqual([
      ["Barbell Bench Press", 105],
      ["Overhead Press", 60],
    ]);
    expect(await records(tomas)).toEqual([["Barbell Bench Press", 60]]);
  });

  it("the date is the day the weight was lifted for the first time", async () => {
    await WorkoutSession.insertMany([
      workout("eva", "completed", 5, [{ ...set(bench, 70, 8), loggedAt: day(5) }]),
      workout("eva", "completed", 12, [{ ...set(bench, 70, 8), loggedAt: day(12) }]),
    ]);
    const { body } = await asUser(app, "eva").get("/progress/prs").expect(200);
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({
      exerciseId: bench.exerciseId,
      maxWeightAt: day(5).toISOString(),
    });
  });

  it("no finished workout -> an empty list", async () => {
    expect(await records(asUser(app, "new-user"))).toEqual([]);
  });
});

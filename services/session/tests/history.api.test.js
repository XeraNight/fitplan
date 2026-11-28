import "./setup.js";
import { beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { WorkoutSession } from "../src/models/WorkoutSession.js";
import { INTERNAL_KEY, asUser, bench } from "./helpers.js";

const app = createApp({ internalKey: INTERNAL_KEY });
const alex = asUser(app, "alex");
const tomas = asUser(app, "tomas");

const day = (n) => new Date(Date.UTC(2026, 10, n, 7, 0));
const set = (weightKg, isPR = false) => ({
  exerciseId: bench.exerciseId,
  exerciseName: bench.exerciseName,
  setNumber: 1,
  weightKg,
  reps: 8,
  isPR,
});
const workout = (userId, status, startDay, sets = []) => ({
  userId,
  routineId: new mongoose.Types.ObjectId(),
  routineName: `Workout ${startDay}`,
  status,
  startTime: day(startDay),
  endTime: status === "active" ? null : day(startDay),
  sets,
  totalVolumeKg: sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0),
  durationSec: 3600,
});

let ids;
beforeEach(async () => {
  const docs = await WorkoutSession.insertMany([
    workout("alex", "completed", 2, [set(100), set(110, true)]),
    workout("alex", "completed", 9, [set(100)]),
    workout("alex", "completed", 16),
    workout("alex", "discarded", 20),
    workout("alex", "active", 23),
    workout("tomas", "completed", 10),
  ]);
  ids = docs.map((d) => String(d._id));
});

describe("History API (US4)", () => {
  it("only completed workouts of the user, newest first, with a summary", async () => {
    const { body } = await alex.get("/sessions").expect(200);
    expect(body.total).toBe(3);
    expect(body.items.map((i) => i.routineName)).toEqual(["Workout 16", "Workout 9", "Workout 2"]);
    expect(body.items[2]).toMatchObject({ prCount: 1, totalVolumeKg: 1680, durationSec: 3600 });
  });

  it("pages: limit and page", async () => {
    const first = await alex.get("/sessions?limit=2").expect(200);
    expect(first.body.items).toHaveLength(2);
    const second = await alex.get("/sessions?limit=2&page=2").expect(200);
    expect(second.body.items.map((i) => i.routineName)).toEqual(["Workout 2"]);
    expect(second.body.page).toBe(2);
  });

  it("detail shows every set; a discarded or active workout is not in the history", async () => {
    const { body } = await alex.get(`/sessions/${ids[0]}`).expect(200);
    expect(body.sets).toHaveLength(2);
    await alex.get(`/sessions/${ids[3]}`).expect(404);
    await alex.get(`/sessions/${ids[4]}`).expect(404);
  });

  it("another user's workout -> 404, and it never appears in the list", async () => {
    await tomas.get(`/sessions/${ids[0]}`).expect(404);
    const { body } = await tomas.get("/sessions").expect(200);
    expect(body.items.map((i) => i.routineName)).toEqual(["Workout 10"]);
  });

  it("a malformed id -> 404", async () => {
    await alex.get("/sessions/not-an-id").expect(404);
  });
});

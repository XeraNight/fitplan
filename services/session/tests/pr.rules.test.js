import "./setup.js";
import { describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { evaluateSet } from "../src/abl/prAbl.js";
import { ProgressLog } from "../src/models/ProgressLog.js";

const exerciseId = new mongoose.Types.ObjectId();
const sessionId = new mongoose.Types.ObjectId();
const set = (weightKg, extra = {}) =>
  evaluateSet({
    userId: "alex",
    exerciseId,
    exerciseName: "Barbell Squat",
    sessionId,
    weightKg,
    at: new Date(),
    ...extra,
  });

describe("R-4: personal record = heaviest weight so far", () => {
  it("the first set of an exercise is the baseline, not a PR", async () => {
    expect(await set(100)).toEqual({ isPR: false });
    expect((await ProgressLog.findOne({ userId: "alex", exerciseId })).maxWeightKg).toBe(100);
  });

  it("a heavier weight is a PR and raises the record (Alex: best 115 kg, logs 120 kg)", async () => {
    await set(115);
    expect(await set(120)).toEqual({ isPR: true });
    expect((await ProgressLog.findOne({ userId: "alex", exerciseId })).maxWeightKg).toBe(120);
  });

  it("an equal weight is not a PR", async () => {
    await set(120);
    expect(await set(120)).toEqual({ isPR: false });
  });

  it("a lighter weight is not a PR and keeps the record", async () => {
    await set(120);
    expect(await set(110)).toEqual({ isPR: false });
    expect((await ProgressLog.findOne({ userId: "alex", exerciseId })).maxWeightKg).toBe(120);
  });

  it("two heavier sets at the same moment: exactly one PR", async () => {
    await set(100);
    const results = await Promise.all([set(110), set(110)]);
    expect(results.filter((r) => r.isPR)).toHaveLength(1);
  });

  it("two first sets at the same moment: one baseline, no error", async () => {
    const results = await Promise.all([set(100), set(100)]);
    expect(results.every((r) => r.isPR === false)).toBe(true);
    expect(await ProgressLog.countDocuments({ userId: "alex", exerciseId })).toBe(1);
  });

  it("records are separate per user and per exercise", async () => {
    await set(100);
    expect(await set(50, { userId: "tomas" })).toEqual({ isPR: false });
    expect(await set(50, { exerciseId: new mongoose.Types.ObjectId() })).toEqual({ isPR: false });
  });
});

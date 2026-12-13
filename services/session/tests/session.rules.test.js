import "./setup.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import * as sessionAbl from "../src/abl/sessionAbl.js";
import { getRoutine } from "../src/clients/routineClient.js";
import { bench, press, pushDay } from "./helpers.js";

vi.mock("../src/clients/routineClient.js", () => ({ getRoutine: vi.fn() }));

const log = (session, weightKg, reps = 8, exercise = bench) =>
  sessionAbl.logSet("alex", String(session._id), {
    exerciseId: exercise.exerciseId,
    weightKg,
    reps,
  });

beforeEach(() => {
  getRoutine.mockReset();
  getRoutine.mockResolvedValue(pushDay);
});

describe("start (R-3: one active workout per user)", () => {
  it("copies the routine into the workout as its plan", async () => {
    const session = await sessionAbl.start("alex", pushDay._id);
    expect(session.status).toBe("active");
    expect(session.routineName).toBe("Push Day");
    expect(session.plan.map((p) => p.exerciseName)).toEqual([
      "Barbell Bench Press",
      "Overhead Press",
    ]);
    expect(getRoutine).toHaveBeenCalledWith("alex", pushDay._id);
  });

  it("a second start -> 409 ACTIVE_SESSION_EXISTS with the id of the open workout", async () => {
    const first = await sessionAbl.start("alex", pushDay._id);
    await expect(sessionAbl.start("alex", pushDay._id)).rejects.toMatchObject({
      status: 409,
      code: "ACTIVE_SESSION_EXISTS",
      details: { sessionId: String(first._id) },
    });
  });

  it("two starts at the same moment: one workout, the other gets 409", async () => {
    const results = await Promise.allSettled([
      sessionAbl.start("alex", pushDay._id),
      sessionAbl.start("alex", pushDay._id),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected").reason.code).toBe("ACTIVE_SESSION_EXISTS");
  });

  it("discard frees R-3: a new workout can start", async () => {
    const first = await sessionAbl.start("alex", pushDay._id);
    await sessionAbl.discard("alex", String(first._id));
    await expect(sessionAbl.start("alex", pushDay._id)).resolves.toMatchObject({
      status: "active",
    });
  });

  it("a malformed routine id -> 404 without calling the Routine Service", async () => {
    await expect(sessionAbl.start("alex", "not-an-id")).rejects.toMatchObject({
      code: "ROUTINE_NOT_FOUND",
    });
    expect(getRoutine).not.toHaveBeenCalled();
  });
});

describe("logSet (R-2: 0 < weight < 500 kg, whole kg)", () => {
  let session;
  beforeEach(async () => {
    session = await sessionAbl.start("alex", pushDay._id);
  });

  it.each([1, 499])("%i kg is accepted", async (weightKg) => {
    await expect(log(session, weightKg)).resolves.toMatchObject({ set: { weightKg } });
  });

  it.each([0, 500, 999, -5])("%i kg -> 400 SET_WEIGHT_OUT_OF_RANGE", async (weightKg) => {
    await expect(log(session, weightKg)).rejects.toMatchObject({
      status: 400,
      code: "SET_WEIGHT_OUT_OF_RANGE",
    });
  });

  it("82.5 kg -> 400 SET_WEIGHT_NOT_WHOLE_KG", async () => {
    await expect(log(session, 82.5)).rejects.toMatchObject({ code: "SET_WEIGHT_NOT_WHOLE_KG" });
  });

  it.each([0, 101, 7.5])("%s reps -> 400 SET_REPS_INVALID", async (reps) => {
    await expect(log(session, 80, reps)).rejects.toMatchObject({ code: "SET_REPS_INVALID" });
  });

  it("an exercise that is not in the plan -> 400 SET_EXERCISE_NOT_IN_PLAN", async () => {
    const other = { exerciseId: String(new mongoose.Types.ObjectId()) };
    await expect(log(session, 80, 8, other)).rejects.toMatchObject({
      code: "SET_EXERCISE_NOT_IN_PLAN",
    });
  });

  it("set numbers count per exercise", async () => {
    await log(session, 80);
    await log(session, 40, 8, press);
    const { set } = await log(session, 82);
    expect(set.setNumber).toBe(2);
  });

  it("the plan is the limit: a 4th set of a 3-set exercise -> 400 SET_LIMIT_REACHED", async () => {
    for (const weightKg of [40, 42, 44]) await log(session, weightKg, 8, press);
    await expect(log(session, 46, 8, press)).rejects.toMatchObject({
      status: 400,
      code: "SET_LIMIT_REACHED",
      details: { targetSets: 3 },
    });
    await expect(log(session, 80)).resolves.toMatchObject({ set: { setNumber: 1 } }); // other exercise
  });

  it("two sets for the last free slot at the same moment: only one is saved", async () => {
    await log(session, 40, 8, press);
    await log(session, 42, 8, press);
    const results = await Promise.allSettled([
      log(session, 44, 8, press),
      log(session, 45, 8, press),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected").reason.code).toBe("SET_LIMIT_REACHED");
    const saved = await sessionAbl.getActive("alex");
    expect(saved.sets.filter((s) => String(s.exerciseId) === press.exerciseId)).toHaveLength(3);
  });

  it("a finished workout accepts no more sets -> 409 SESSION_NOT_ACTIVE", async () => {
    await log(session, 80);
    await sessionAbl.finish("alex", String(session._id));
    await expect(log(session, 85)).rejects.toMatchObject({
      status: 409,
      code: "SESSION_NOT_ACTIVE",
    });
  });

  it("another user's workout -> 404 SESSION_NOT_FOUND", async () => {
    await expect(
      sessionAbl.logSet("tomas", String(session._id), {
        exerciseId: bench.exerciseId,
        weightKg: 80,
        reps: 8,
      }),
    ).rejects.toMatchObject({ status: 404, code: "SESSION_NOT_FOUND" });
  });
});

describe("finish", () => {
  it("saves end time, duration and volume (Σ weight × reps)", async () => {
    const session = await sessionAbl.start("alex", pushDay._id);
    await log(session, 100, 8); // 800
    await log(session, 100, 6); // 600
    await log(session, 50, 10, press); // 500
    const done = await sessionAbl.finish("alex", String(session._id));
    expect(done.status).toBe("completed");
    expect(done.totalVolumeKg).toBe(1900);
    expect(done.durationSec).toBeGreaterThanOrEqual(0);
    expect(done.endTime).toBeTruthy();
  });

  it("a workout without sets -> 409 SESSION_EMPTY, the workout stays active (§8.6)", async () => {
    const session = await sessionAbl.start("alex", pushDay._id);
    await expect(sessionAbl.finish("alex", String(session._id))).rejects.toMatchObject({
      status: 409,
      code: "SESSION_EMPTY",
    });
    expect((await sessionAbl.getActive("alex")).status).toBe("active");
  });
});

import "./setup.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { serviceUnavailable } from "@fitplan/shared";
import { createApp } from "../src/app.js";
import { getRoutine } from "../src/clients/routineClient.js";
import { INTERNAL_KEY, asUser, bench, pushDay } from "./helpers.js";

vi.mock("../src/clients/routineClient.js", () => ({ getRoutine: vi.fn() }));

const app = createApp({ internalKey: INTERNAL_KEY });
const alex = asUser(app, "alex");
const tomas = asUser(app, "tomas");
const logSet = (id, weightKg, reps = 8) =>
  alex.post(`/sessions/${id}/sets`).send({ exerciseId: bench.exerciseId, weightKg, reps });

beforeEach(() => {
  getRoutine.mockReset();
  getRoutine.mockResolvedValue(pushDay);
});

describe("Session API (US2)", () => {
  it("full flow: start -> 3 sets (2nd is a PR) -> finish", async () => {
    await alex.get("/sessions/active").expect(204);
    const { body: session } = await alex
      .post("/sessions")
      .send({ routineId: pushDay._id })
      .expect(201);
    expect((await alex.get("/sessions/active").expect(200)).body._id).toBe(session._id);

    expect((await logSet(session._id, 100).expect(201)).body.isPR).toBe(false); // baseline
    const pr = await logSet(session._id, 105, 6).expect(201);
    expect(pr.body).toMatchObject({
      isPR: true,
      set: { setNumber: 2, weightKg: 105, reps: 6, isPR: true },
    });
    await logSet(session._id, 100, 7).expect(201);

    const { body: done } = await alex.post(`/sessions/${session._id}/finish`).expect(200);
    expect(done.status).toBe("completed");
    expect(done.totalVolumeKg).toBe(100 * 8 + 105 * 6 + 100 * 7);
    await alex.get("/sessions/active").expect(204);
    await alex.post(`/sessions/${session._id}/finish`).expect(409);

    const prs = await alex.get("/progress/prs").expect(200);
    expect(prs.body).toMatchObject([{ exerciseName: "Barbell Bench Press", maxWeightKg: 105 }]);
  });

  it("R-2 over HTTP: 600 kg -> 400 with the error code (Tomáš case)", async () => {
    const { body: session } = await alex
      .post("/sessions")
      .send({ routineId: pushDay._id })
      .expect(201);
    const res = await logSet(session._id, 600).expect(400);
    expect(res.body.error.code).toBe("SET_WEIGHT_OUT_OF_RANGE");
  });

  it("R-3 over HTTP: a second start -> 409 ACTIVE_SESSION_EXISTS", async () => {
    await alex.post("/sessions").send({ routineId: pushDay._id }).expect(201);
    const res = await alex.post("/sessions").send({ routineId: pushDay._id }).expect(409);
    expect(res.body.error.code).toBe("ACTIVE_SESSION_EXISTS");
  });

  it("discard -> status discarded, R-3 is free again", async () => {
    const { body: session } = await alex
      .post("/sessions")
      .send({ routineId: pushDay._id })
      .expect(201);
    expect((await alex.post(`/sessions/${session._id}/discard`).expect(200)).body.status).toBe(
      "discarded",
    );
    await alex.post("/sessions").send({ routineId: pushDay._id }).expect(201);
  });

  it("routine service unavailable -> 503 ROUTINE_SERVICE_UNAVAILABLE, no workout is created", async () => {
    getRoutine.mockRejectedValue(serviceUnavailable("ROUTINE_SERVICE_UNAVAILABLE", "down"));
    const res = await alex.post("/sessions").send({ routineId: pushDay._id }).expect(503);
    expect(res.body.error.code).toBe("ROUTINE_SERVICE_UNAVAILABLE");
    await alex.get("/sessions/active").expect(204);
  });

  it("another user's workout -> 404 for logging, finishing and discarding", async () => {
    const { body: session } = await alex
      .post("/sessions")
      .send({ routineId: pushDay._id })
      .expect(201);
    await tomas
      .post(`/sessions/${session._id}/sets`)
      .send({ exerciseId: bench.exerciseId, weightKg: 80, reps: 8 })
      .expect(404);
    await tomas.post(`/sessions/${session._id}/finish`).expect(404);
    await tomas.post(`/sessions/${session._id}/discard`).expect(404);
    await tomas.get("/sessions/active").expect(204);
  });

  it("without the internal key -> 401", async () => {
    await request(app).get("/sessions/active").set("x-user-id", "alex").expect(401);
  });
});

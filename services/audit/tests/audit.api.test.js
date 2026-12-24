import "./setup.js";
import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { AuditEvent } from "../src/models/AuditEvent.js";

const INTERNAL_KEY = "test-internal-key";
const app = createApp({ internalKey: INTERNAL_KEY });

const as = (userId) => {
  const withHeaders = (req) => req.set("x-internal-key", INTERNAL_KEY).set("x-user-id", userId);
  return {
    get: (url) => withHeaders(request(app).get(url)),
    post: (url) => withHeaders(request(app).post(url)),
    put: (url) => withHeaders(request(app).put(url)),
    del: (url) => withHeaders(request(app).delete(url)),
  };
};
const alex = as("alex");
const tomas = as("tomas");

const event = (extra = {}) => ({
  eventType: "SET_LOGGED",
  service: "session",
  entityType: "WorkoutSession",
  entityId: "665f1c2e9b1e8a0012345678",
  payload: { exerciseName: "Barbell Squat", weightKg: 120, reps: 5 },
  ...extra,
});

describe("Audit API", () => {
  it("POST /events saves the event of the signed-in user", async () => {
    await alex.post("/events").send(event()).expect(201);
    const [saved] = await AuditEvent.find().lean();
    expect(saved).toMatchObject({ ...event(), userId: "alex" });
    expect(saved.occurredAt).toBeInstanceOf(Date);
  });

  it("the user and the time in the body are ignored", async () => {
    const fake = { userId: "tomas", occurredAt: "2020-01-01T00:00:00Z" };
    await alex.post("/events").send(event(fake)).expect(201);
    const [saved] = await AuditEvent.find().lean();
    expect(saved.userId).toBe("alex");
    expect(saved.occurredAt.getFullYear()).toBeGreaterThan(2020);
  });

  it("an unknown event type -> 400 AUDIT_EVENT_TYPE_UNKNOWN", async () => {
    const res = await alex
      .post("/events")
      .send(event({ eventType: "COFFEE_BREAK" }))
      .expect(400);
    expect(res.body.error.code).toBe("AUDIT_EVENT_TYPE_UNKNOWN");
    await alex.post("/events").expect(400); // no body at all
  });

  it("a missing field -> 400 VALIDATION_FAILED, nothing is saved", async () => {
    const res = await alex
      .post("/events")
      .send(event({ entityId: undefined }))
      .expect(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
    expect(await AuditEvent.countDocuments()).toBe(0);
  });

  it("without the internal key -> 401, nothing is saved", async () => {
    await request(app).post("/events").set("x-user-id", "alex").send(event()).expect(401);
    await request(app).get("/audit").set("x-user-id", "alex").expect(401);
    expect(await AuditEvent.countDocuments()).toBe(0);
  });

  it("GET /audit returns only the user's own events, newest first, at most `limit`", async () => {
    const at = (minute) => new Date(Date.UTC(2026, 11, 28, 7, minute));
    await AuditEvent.insertMany([
      { ...event({ eventType: "SESSION_STARTED" }), userId: "alex", occurredAt: at(0) },
      { ...event({ eventType: "SESSION_FINISHED" }), userId: "alex", occurredAt: at(50) },
      { ...event(), userId: "alex", occurredAt: at(10) },
      { ...event(), userId: "tomas", occurredAt: at(20) },
    ]);
    const types = async (user, url) =>
      (await user.get(url).expect(200)).body.map((e) => e.eventType);
    expect(await types(alex, "/audit")).toEqual([
      "SESSION_FINISHED",
      "SET_LOGGED",
      "SESSION_STARTED",
    ]);
    expect(await types(alex, "/audit?limit=1")).toEqual(["SESSION_FINISHED"]);
    expect(await types(tomas, "/audit")).toEqual(["SET_LOGGED"]);
  });

  it("an event cannot be changed or deleted: no such address exists", async () => {
    const { body } = await alex.post("/events").send(event()).expect(201);
    await alex.put(`/events/${body._id}`).send(event()).expect(404);
    await alex.del(`/events/${body._id}`).expect(404);
    expect(await AuditEvent.countDocuments()).toBe(1);
  });
});

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import express from "express";
import request from "supertest";
import { createApp } from "../src/app.js";
import { signToken } from "../src/auth/jwt.js";
import { testConfig } from "./testConfig.js";

// A tiny fake routine service that records what it received.
let received;
let fakeService;
let app;
let token;

beforeAll(async () => {
  const fake = express();
  fake.use(express.json());
  fake.all("/{*path}", (req, res) => {
    received = { path: req.path, headers: req.headers, body: req.body };
    res.status(201).json({ ok: true });
  });
  fake.get("/health", (req, res) => res.json({ status: "ok" }));
  await new Promise((resolve) => (fakeService = fake.listen(0, resolve)));
  const config = testConfig({ routine: `http://127.0.0.1:${fakeService.address().port}` });
  app = createApp(config);
  token = signToken({ id: "google-123", name: "Alex" }, config.jwtSecret);
});

afterAll(() => fakeService.close());

describe("Proxy to the routine service", () => {
  it("strips /api, forwards body, adds identity headers, removes Authorization", async () => {
    await request(app)
      .post("/api/routines")
      .set("authorization", `Bearer ${token}`)
      .set("x-user-id", "attacker") // a client cannot pretend to be someone else
      .send({ name: "Push Day" })
      .expect(201);

    expect(received.path).toBe("/routines");
    expect(received.body).toEqual({ name: "Push Day" });
    expect(received.headers["x-user-id"]).toBe("google-123");
    expect(received.headers["x-internal-key"]).toBe("test-internal-key");
    expect(received.headers.authorization).toBeUndefined();
  });

  it("no token -> 401, nothing reaches the service", async () => {
    received = undefined;
    await request(app).get("/api/routines").expect(401);
    expect(received).toBeUndefined();
  });

  it("paths that are not in the routing table -> 404", async () => {
    await request(app).get("/api/routinesX").set("authorization", `Bearer ${token}`).expect(404);
    await request(app).get("/api/unknown").set("authorization", `Bearer ${token}`).expect(404);
  });

  it("/api/audit goes to the audit service; an event cannot be written from a browser", async () => {
    const withAudit = createApp(
      testConfig({ audit: `http://127.0.0.1:${fakeService.address().port}` }),
    );
    const call = (method, url) =>
      request(withAudit)[method](url).set("authorization", `Bearer ${token}`);

    received = undefined;
    await call("get", "/api/audit?limit=5").expect(201);
    expect(received.path).toBe("/audit");
    expect(received.headers["x-user-id"]).toBe("google-123");

    received = undefined;
    await call("post", "/api/events").send({ eventType: "SET_LOGGED" }).expect(404);
    expect(received).toBeUndefined();
  });

  it("session paths go to the session service once SESSION_URL is set, not before", async () => {
    await request(app)
      .get("/api/sessions/active")
      .set("authorization", `Bearer ${token}`)
      .expect(404);
    const withSession = createApp(
      testConfig({
        routine: `http://127.0.0.1:${fakeService.address().port}`,
        session: `http://127.0.0.1:${fakeService.address().port}`,
      }),
    );
    received = undefined;
    await request(withSession)
      .post("/api/sessions/s1/sets")
      .set("authorization", `Bearer ${token}`)
      .send({ weightKg: 120, reps: 8 })
      .expect(201);
    expect(received.path).toBe("/sessions/s1/sets");
    expect(received.body).toEqual({ weightKg: 120, reps: 8 });
    expect(received.headers["x-user-id"]).toBe("google-123");
    for (const path of ["/api/progress/prs", "/api/analytics/exercises/e1"]) {
      await request(withSession).get(path).set("authorization", `Bearer ${token}`).expect(201);
      expect(received.path).toBe(path.replace("/api", ""));
    }
  });

  it("service down -> 503 SERVICE_UNAVAILABLE", async () => {
    const original = console.error;
    console.error = () => {};
    const down = createApp(testConfig({ routine: "http://127.0.0.1:9" }));
    const res = await request(down).get("/api/routines").set("authorization", `Bearer ${token}`);
    console.error = original;
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
  });

  it("/api/health/services reports each service", async () => {
    const res = await request(app).get("/api/health/services").expect(200);
    expect(res.body).toEqual({ gateway: "ok", routine: "ok" });
  });
});

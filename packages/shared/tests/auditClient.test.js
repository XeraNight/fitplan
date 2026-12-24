import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import { waitUntil } from "@vercel/functions";
import { createAuditClient } from "../src/index.js";

// waitUntil works only on Vercel; here it is a fake, so a test can wait for the event itself.
vi.mock("@vercel/functions", () => ({ waitUntil: vi.fn() }));
const sent = () => waitUntil.mock.lastCall[0];

const event = {
  userId: "alex",
  entityType: "WorkoutRoutine",
  entityId: "r1",
  payload: { name: "Push Day" },
};

let received;
let answer;
let auditService;
let url;

beforeEach(async () => {
  received = [];
  answer = 201;
  waitUntil.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const app = express();
  app.use(express.json());
  app.post("/events", (req, res) => {
    received.push({ headers: req.headers, body: req.body });
    res.status(answer).end();
  });
  await new Promise((resolve) => (auditService = app.listen(0, resolve)));
  url = `http://127.0.0.1:${auditService.address().port}`;
});

afterEach(() => {
  vi.restoreAllMocks();
  auditService.close();
});

describe("audit client", () => {
  it("sends the event with the internal key and the user", async () => {
    createAuditClient({ url, key: "k", service: "routine" }).send("ROUTINE_CREATED", event);
    await sent();
    expect(received).toHaveLength(1);
    expect(received[0].headers).toMatchObject({ "x-internal-key": "k", "x-user-id": "alex" });
    expect(received[0].body).toEqual({
      eventType: "ROUTINE_CREATED",
      service: "routine",
      entityType: "WorkoutRoutine",
      entityId: "r1",
      payload: { name: "Push Day" },
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("does not wait: send() returns nothing and gives the running request to waitUntil", async () => {
    const audit = createAuditClient({ url, key: "k", service: "routine" });
    expect(audit.send("ROUTINE_CREATED", event)).toBeUndefined();
    expect(sent()).toBeInstanceOf(Promise);
    expect(received).toHaveLength(0); // the caller goes on before the event arrives
    await sent();
  });

  it("without a url nothing is sent", () => {
    createAuditClient({ url: "", key: "k", service: "routine" }).send("ROUTINE_CREATED", event);
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it("audit service down or refusing the event: only a line in the log, never an error", async () => {
    createAuditClient({ url: "http://127.0.0.1:9", key: "k", service: "routine" }).send(
      "ROUTINE_CREATED",
      event,
    );
    await expect(sent()).resolves.toBeUndefined();
    answer = 401;
    createAuditClient({ url, key: "wrong", service: "routine" }).send("ROUTINE_CREATED", event);
    await expect(sent()).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledTimes(2);
  });
});

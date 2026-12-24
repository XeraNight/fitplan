import { mongoUri } from "./setup.js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { signToken, verifyToken } from "../src/auth/jwt.js";
import { RevokedToken } from "../src/models/RevokedToken.js";
import { testConfig } from "./testConfig.js";

const { jwtSecret } = testConfig();
const newToken = () => signToken({ id: "google-123", name: "Alex" }, jwtSecret);

let app;
beforeAll(() => {
  app = createApp(testConfig({}, { mongoUri: mongoUri() }));
});

const call = (method, url, token, on = app) =>
  request(on)[method](url).set("authorization", `Bearer ${token}`);

// Manual test D-3: a token copied before the sign-out kept working for up to 7 days.
describe("Sign-out ends the token", () => {
  it("after sign-out the token is refused everywhere, a token of another device works", async () => {
    const phone = newToken();
    const laptop = newToken();
    await call("get", "/api/auth/me", phone).expect(200);
    await call("post", "/api/auth/logout", phone).expect(204);

    for (const url of ["/api/auth/me", "/api/routines", "/api/sessions/active"]) {
      const res = await call("get", url, phone).expect(401);
      expect(res.body.error.code).toBe("TOKEN_REVOKED");
    }
    await call("get", "/api/auth/me", laptop).expect(200);
  });

  it("only the id and the expiry of the token are stored; MongoDB deletes them by itself", async () => {
    const token = newToken();
    await call("post", "/api/auth/logout", token).expect(204);
    const { id, expiresAt } = verifyToken(token, jwtSecret).token;
    expect(await RevokedToken.findById(id).lean()).toEqual({ _id: id, expiresAt });

    await RevokedToken.init(); // the indexes are ready
    const indexes = await RevokedToken.listIndexes();
    expect(indexes.find((i) => i.key.expiresAt)).toMatchObject({ expireAfterSeconds: 0 });
  });

  it("without a token -> 401 AUTH_REQUIRED", async () => {
    const res = await request(app).post("/api/auth/logout").expect(401);
    expect(res.body.error.code).toBe("AUTH_REQUIRED");
  });

  it("the list cannot be read -> 503, an unchecked token is never let through", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(RevokedToken, "exists").mockRejectedValueOnce(new Error("connection lost"));
    const res = await call("get", "/api/auth/me", newToken()).expect(503);
    expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
    vi.restoreAllMocks();
  });

  it("without MONGODB_URI signing out works only in the browser", async () => {
    const withoutList = createApp(testConfig());
    const token = newToken();
    await call("post", "/api/auth/logout", token, withoutList).expect(204);
    await call("get", "/api/auth/me", token, withoutList).expect(200);
  });

  it("the warm-up opens the database connection of the gateway", async () => {
    const res = await request(app).get("/api/health/services").expect(200);
    expect(res.body.gateway).toBe("ok");
  });
});

import { Router } from "express";
import { connectDb } from "../db.js";

const WAKE_UP_TIMEOUT_MS = 20_000;

export function healthRoutes(config) {
  const router = Router();

  router.get("/", (req, res) => res.json({ status: "ok" }));

  // Warm-up: calls /health of every configured service in parallel, so they are started
  // before the user's first real request. The gateway opens its own database connection too.
  router.get("/services", async (req, res) => {
    const checks = { gateway: config.mongoUri ? connectDb(config.mongoUri) : null };
    for (const [name, url] of Object.entries(config.services)) {
      if (url) checks[name] = ping(url);
    }
    const results = await Promise.allSettled(Object.values(checks));
    const names = Object.keys(checks);
    const states = results.map(({ status }, i) => [
      names[i],
      status === "fulfilled" ? "ok" : "down",
    ]);
    res.json(Object.fromEntries(states));
  });

  return router;
}

async function ping(url) {
  const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(WAKE_UP_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
}

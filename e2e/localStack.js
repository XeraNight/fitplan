// A complete local copy of the app for the end-to-end tests (Technical Design §12.5): in-memory
// MongoDB, the exercise catalog, the gateway, the three services and the web. It needs no .env file
// and never touches Atlas. Its own ports, so `npm run dev` can run at the same time.
import { execFileSync, spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";
import { API_URL, JWT_SECRET, WEB_URL } from "./settings.js";

const INTERNAL_KEY = "test-internal-key";
const url = (port) => `http://localhost:${port}`;
const [GATEWAY, ROUTINE, SESSION, AUDIT] = [3100, 3101, 3102, 3103];

const mongo = await MongoMemoryServer.create();
const database = (name) => mongo.getUri(name);

const folder = (path) => fileURLToPath(new URL(`../${path}/`, import.meta.url));
// only these variables: nothing from the developer's own environment gets in
const options = (path, env) => ({
  cwd: folder(path),
  env: { PATH: process.env.PATH, ...env },
  stdio: "inherit",
});
const children = [];
const start = (path, args, env) => children.push(spawn(process.execPath, args, options(path, env)));

const routineEnv = { MONGODB_URI: database("fitplan_routine"), INTERNAL_KEY };
execFileSync(process.execPath, ["seed/seed.js"], options("services/routine", routineEnv));

const service = (path, port, env) =>
  start(path, ["src/server.js"], { PORT: port, INTERNAL_KEY, AUDIT_URL: url(AUDIT), ...env });
service("services/audit", AUDIT, { MONGODB_URI: database("fitplan_audit") });
service("services/routine", ROUTINE, routineEnv);
service("services/session", SESSION, {
  MONGODB_URI: database("fitplan_session"),
  ROUTINE_URL: url(ROUTINE),
});
service("services/gateway", GATEWAY, {
  JWT_SECRET,
  MONGODB_URI: database("fitplan_gateway"),
  GOOGLE_CLIENT_ID: "not-used-in-the-tests",
  CORS_ORIGIN: WEB_URL,
  ROUTINE_URL: url(ROUTINE),
  SESSION_URL: url(SESSION),
});

function stop() {
  children.forEach((child) => child.kill());
  mongo.stop().then(() => process.exit());
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);

// the web starts last, so when it answers, everything behind it works
const healthy = async () => {
  const res = await fetch(`${API_URL}/health/services`).catch(() => null);
  return res?.ok && Object.values(await res.json()).every((state) => state === "ok");
};
while (!(await healthy())) await sleep(200);

const vite = fileURLToPath(new URL("../node_modules/vite/bin/vite.js", import.meta.url));
start("apps/web", [vite, "--port", new URL(WEB_URL).port, "--strictPort"], {
  VITE_API_URL: API_URL,
  VITE_GOOGLE_CLIENT_ID: "not-used-in-the-tests",
});

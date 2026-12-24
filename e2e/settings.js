// Where the end-to-end tests run (Technical Design §12.5). Without a .env file it is the local copy
// of the app that localStack.js starts; its signing key is only for tests.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const envFile = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const DEPLOYED = Boolean(process.env.E2E_BASE_URL);
export const WEB_URL = process.env.E2E_BASE_URL || "http://localhost:5183";
export const API_URL = process.env.E2E_API_URL || "http://localhost:3100/api";
export const JWT_SECRET = DEPLOYED
  ? process.env.JWT_SECRET
  : "test-secret-only-for-the-local-copy-of-the-app";

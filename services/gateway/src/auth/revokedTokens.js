import { serviceUnavailable } from "@fitplan/shared";
import { connectDb } from "../db.js";
import { RevokedToken } from "../models/RevokedToken.js";

// The list of signed-out tokens (Technical Design §5.3). Without mongoUri there is no list and
// signing out works only in the browser.

export async function revoke(mongoUri, { id, expiresAt }) {
  if (!mongoUri) return;
  await withDatabase(mongoUri, () =>
    RevokedToken.updateOne({ _id: id }, { $set: { expiresAt } }, { upsert: true }),
  );
}

export async function isRevoked(mongoUri, id) {
  if (!mongoUri) return false;
  return withDatabase(mongoUri, async () => Boolean(await RevokedToken.exists({ _id: id })));
}

// If the list cannot be read, the answer is 503: an unchecked token is never let through.
async function withDatabase(mongoUri, operation) {
  try {
    await connectDb(mongoUri);
    return await operation();
  } catch (err) {
    console.error("list of signed-out tokens is not available:", err.message);
    throw serviceUnavailable("SERVICE_UNAVAILABLE", "The sign-in cannot be checked right now");
  }
}

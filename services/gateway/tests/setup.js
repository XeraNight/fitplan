// An in-memory MongoDB for the tests that need the list of signed-out tokens, never Atlas.
import { afterAll, beforeAll } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { disconnectDb } from "../src/db.js";

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
});

afterAll(async () => {
  await disconnectDb();
  await mongo.stop();
});

export const mongoUri = () => mongo.getUri("fitplan_gateway");

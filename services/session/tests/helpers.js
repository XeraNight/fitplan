import mongoose from "mongoose";
import request from "supertest";

export const INTERNAL_KEY = "test-internal-key";

const oid = () => String(new mongoose.Types.ObjectId());

// A routine as the Routine Service returns it (the routine client is a fake in the tests).
export const bench = {
  exerciseId: oid(),
  exerciseName: "Barbell Bench Press",
  order: 1,
  targetSets: 4,
  repMin: 6,
  repMax: 8,
  restSeconds: 150,
};
export const press = {
  exerciseId: oid(),
  exerciseName: "Overhead Press",
  order: 2,
  targetSets: 3,
  repMin: 6,
  repMax: 8,
  restSeconds: 120,
};
export const pushDay = { _id: oid(), userId: "alex", name: "Push Day", exercises: [bench, press] };

// Supertest calls with the headers the gateway adds.
export function asUser(app, userId) {
  const withHeaders = (req) => req.set("x-internal-key", INTERNAL_KEY).set("x-user-id", userId);
  return {
    get: (url) => withHeaders(request(app).get(url)),
    post: (url) => withHeaders(request(app).post(url)),
  };
}

// What the tests have in common: a new signed-in user and prepared data.
import { randomUUID } from "node:crypto";
import { test as base, expect } from "@playwright/test";
import { signToken } from "../../services/gateway/src/auth/jwt.js";
import { API_URL, JWT_SECRET } from "../settings.js";

export { expect };

export const test = base.extend({
  // A robot cannot sign in through the Google window, so the test signs the token itself with the
  // gateway's own function. Every test has a new user: the tests do not depend on each other and
  // never touch the data of a real person.
  // eslint-disable-next-line no-empty-pattern -- Playwright needs the braces
  token: async ({}, use) => {
    const user = { id: `e2e-${randomUUID()}`, name: "E2E Test", email: "e2e@example.com" };
    await use(signToken(user, JWT_SECRET));
  },

  // the browser starts with the token in localStorage, so the app opens signed in
  storageState: async ({ token, baseURL }, use) => {
    const localStorage = [{ name: "fitplan.token", value: token }];
    await use({ cookies: [], origins: [{ origin: baseURL, localStorage }] });
  },

  // the API of the app: for preparing data and for reading the audit log
  api: async ({ token }, use) => {
    await use(async (method, path, body) => {
      const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
      const res = await fetch(API_URL + path, { method, headers, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`${method} ${path} answered ${res.status}`);
      return res.json();
    });
  },
});

// A routine with these exercises and numbers of sets, e.g. { Deadlift: 2 }.
export async function createRoutine(api, name, plan) {
  const catalog = await api("GET", "/exercises");
  const exercises = Object.entries(plan).map(([exerciseName, targetSets]) => ({
    exerciseId: catalog.find((exercise) => exercise.name === exerciseName)._id,
    targetSets,
    repMin: 8,
    repMax: 12,
    restSeconds: 90,
  }));
  return api("POST", "/routines", { name, exercises });
}

// One finished workout of the routine's first exercise: one set of 8 repetitions per weight.
export async function finishWorkout(api, routine, weights) {
  const { _id } = await api("POST", "/sessions", { routineId: routine._id });
  const { exerciseId } = routine.exercises[0];
  for (const weightKg of weights) {
    await api("POST", `/sessions/${_id}/sets`, { exerciseId, weightKg, reps: 8 });
  }
  return api("POST", `/sessions/${_id}/finish`);
}

// Exactly these events are in the audit log of the user. They are sent in the background, so the
// test waits for them and does not check their order.
export async function expectEvents(api, types) {
  const saved = async () => (await api("GET", "/audit")).map((event) => event.eventType).sort();
  await expect.poll(saved).toEqual([...types].sort());
}

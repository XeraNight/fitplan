import { request } from "./client.js";

// Progress (US3): the record of every trained exercise and the chart points of one exercise.
export const listPRs = () => request("GET", "/progress/prs");
export const getExerciseProgress = (exerciseId) =>
  request("GET", `/analytics/exercises/${exerciseId}`); // the last 10 finished workouts

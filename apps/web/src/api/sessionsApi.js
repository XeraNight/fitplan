import { request } from "./client.js";

// Workouts (US2) and their history (US4).
export const startSession = (routineId) => request("POST", "/sessions", { routineId });
export const getActiveSession = () => request("GET", "/sessions/active"); // null = no active workout
export const logSet = (sessionId, set) => request("POST", `/sessions/${sessionId}/sets`, set);
export const finishSession = (id) => request("POST", `/sessions/${id}/finish`);
export const discardSession = (id) => request("POST", `/sessions/${id}/discard`);
export const listHistory = (page = 1) => request("GET", `/sessions?page=${page}`);
export const getSession = (id) => request("GET", `/sessions/${id}`);

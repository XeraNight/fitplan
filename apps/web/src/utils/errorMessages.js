// Error code -> plain-language text. Codes are never shown to the user (UI guide rule).
const MESSAGES = {
  NETWORK_ERROR: "No connection to the server. Check your internet and try again.",
  SERVICE_UNAVAILABLE: "The server is not reachable right now. Please try again in a moment.",
  RATE_LIMITED: "Too many requests. Please wait a moment.",
  AUTH_REQUIRED: "Please sign in again.",
  TOKEN_EXPIRED: "Your sign-in expired. Please sign in again.",
  TOKEN_INVALID: "Please sign in again.",
  TOKEN_REVOKED: "You signed out. Please sign in again.",
  GOOGLE_TOKEN_INVALID: "Google sign-in failed. Please try again.",
  ROUTINE_EXERCISE_COUNT_INVALID: "A routine needs 1–15 exercises.",
  ROUTINE_EXERCISE_UNKNOWN: "One of the exercises no longer exists. Remove it and try again.",
  ROUTINE_NOT_FOUND: "This routine does not exist (or it is not yours).",
  EXERCISE_NOT_FOUND: "This exercise does not exist.",
  VALIDATION_FAILED: "Some values are not valid. Check the routine name and the numbers.",
  ACTIVE_SESSION_EXISTS: "You already have an unfinished workout. Continue or finish it first.",
  SESSION_NOT_ACTIVE: "This workout is already finished.",
  SESSION_EMPTY: "A workout without sets cannot be saved. Discard it instead.",
  SESSION_NOT_FOUND: "This workout does not exist (or it is not yours).",
  SET_WEIGHT_OUT_OF_RANGE: "Weight must be more than 0 and less than 500 kg.",
  SET_WEIGHT_NOT_WHOLE_KG: "Use whole kilograms.",
  SET_REPS_INVALID: "Reps must be a whole number from 1 to 100.",
  SET_EXERCISE_NOT_IN_PLAN: "This exercise is not part of the workout.",
  SET_LIMIT_REACHED: "All planned sets of this exercise are logged.",
  ROUTINE_SERVICE_UNAVAILABLE: "The routine could not be loaded right now. Please try again.",
};

export function errorMessage(error) {
  return MESSAGES[error?.code] ?? "Something went wrong. Please try again.";
}

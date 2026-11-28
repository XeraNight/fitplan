import { notFound, serviceUnavailable } from "@fitplan/shared";

const TIMEOUT_MS = 10_000;

// The only call from this service to another one: read the routine a workout starts from.
// It goes straight to the Routine Service with the internal key and the user's id, so the
// Routine Service returns the routine only if it belongs to this user (otherwise 404).
export async function getRoutine(userId, routineId) {
  let response;
  try {
    response = await fetch(`${process.env.ROUTINE_URL}/routines/${routineId}`, {
      headers: { "x-internal-key": process.env.INTERNAL_KEY, "x-user-id": userId },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw serviceUnavailable("ROUTINE_SERVICE_UNAVAILABLE", "Routine service is not reachable");
  }
  if (response.status === 404) throw notFound("ROUTINE_NOT_FOUND", "Routine not found");
  if (!response.ok) {
    throw serviceUnavailable(
      "ROUTINE_SERVICE_UNAVAILABLE",
      "Routine service answered with an error",
    );
  }
  return response.json();
}

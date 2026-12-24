// Reads a number from the query string (?page, ?limit, ?last): at least 1 and at most max.
// A missing value, a text or a number below 1 becomes the fallback.
export function toInt(value, fallback, max = Infinity) {
  const n = Number.parseInt(value, 10);
  return n > 0 ? Math.min(n, max) : fallback;
}

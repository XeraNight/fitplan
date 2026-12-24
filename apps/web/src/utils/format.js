const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

// "Mon 2 Nov"
export function formatDate(value) {
  return dateFormat.format(new Date(value)).replace(",", "");
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

// "2 Nov" (chart and record cards)
export function formatDay(value) {
  return dayFormat.format(new Date(value));
}

// workout length: "58 min", "1 h 04 min"
export function formatDuration(seconds) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

// rest between sets: "1:30"
export function formatRest(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// "6 240" (grouped by thousands, whole number)
export function formatNumber(n) {
  return Math.round(n).toLocaleString("en-US").replace(/,/g, " ");
}

// "6 240 kg"
export function formatKg(kg) {
  return `${formatNumber(kg)} kg`;
}

// time of day: "07:12"
export function formatTime(value) {
  return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// running workout timer: "00:23:41"
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

// history groups: "This week", "Last week", "Week of 26 Oct" (weeks start on Monday)
export function formatWeek(value, now = new Date()) {
  const monday = (d) => {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
    return day;
  };
  const start = monday(new Date(value));
  const weeks = Math.round((monday(now) - start) / (7 * 24 * 3600 * 1000));
  if (weeks === 0) return "This week";
  if (weeks === 1) return "Last week";
  return `Week of ${start.getDate()} ${start.toLocaleString("en-GB", { month: "short" })}`;
}

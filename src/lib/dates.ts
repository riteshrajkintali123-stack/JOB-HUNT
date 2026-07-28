/** Date helpers. All stored dates are ISO strings; date-only fields use YYYY-MM-DD. */

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Start of the local day for a date. */
export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Start of the current week (Monday, local time). */
export function startOfWeek(reference: Date = new Date()): Date {
  const d = startOfDay(reference);
  const day = d.getDay(); // 0 = Sunday
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d;
}

/** "Aug 10" style short date; returns "—" for missing/invalid dates. */
export function formatShortDate(value: string | null | undefined): string {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** "Aug 10, 2026" style date. */
export function formatMediumDate(value: string | null | undefined): string {
  const date = parseDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Whole days from today until the given date. Negative = past. */
export function daysUntil(value: string | null | undefined): number | null {
  const date = parseDate(value);
  if (!date) return null;
  const today = startOfDay(new Date()).getTime();
  const target = startOfDay(date).getTime();
  return Math.round((target - today) / DAY_MS);
}

export type DeadlineInfo = {
  label: string;
  tone: "danger" | "warning" | "neutral" | "expired";
};

/** Human-friendly deadline countdown. Returns null when no deadline is set. */
export function getDeadlineInfo(
  deadline: string | null | undefined
): DeadlineInfo | null {
  const days = daysUntil(deadline);
  if (days === null) return null;
  if (days < 0) return { label: "Expired", tone: "expired" };
  if (days === 0) return { label: "Deadline Today", tone: "danger" };
  if (days === 1) return { label: "1 Day Left", tone: "danger" };
  if (days <= 5) return { label: `${days} Days Left`, tone: "warning" };
  return { label: `${days} Days Left`, tone: "neutral" };
}

/** Relative time for activity entries: "2 hours ago", "Yesterday", "Jul 28". */
export function formatRelativeTime(value: string | null | undefined): string {
  const date = parseDate(value);
  if (!date) return "—";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  if (diffMs < 60 * 1000) return "Just now";
  const minutes = Math.floor(diffMs / (60 * 1000));
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24 && startOfDay(now).getTime() === startOfDay(date).getTime()) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }
  const yesterday = startOfDay(new Date(now.getTime() - DAY_MS)).getTime();
  if (startOfDay(date).getTime() === yesterday) return "Yesterday";
  return formatShortDate(value);
}

/** Local YYYY-MM-DD for a date (used as chart bucket keys). */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Today's date as YYYY-MM-DD for date inputs. */
export function todayKey(): string {
  return toDateKey(new Date());
}

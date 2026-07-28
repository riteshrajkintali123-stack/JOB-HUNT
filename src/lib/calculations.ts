import {
  APPLIED_STATUSES,
  STATUS_POINTS,
  type ApplicationStatus,
  type Job,
  type PlayerId,
} from "@/types/job";
import { parseDate, startOfDay, startOfWeek, toDateKey } from "./dates";

export const PLAYER_IDS: PlayerId[] = ["player1", "player2"];

/** Whether a status counts toward "Total Applications". */
export function isAppliedStatus(status: ApplicationStatus): boolean {
  return APPLIED_STATUSES.includes(status);
}

export function getTotalJobs(jobs: Job[]): number {
  return jobs.length;
}

/** Count of a player's jobs with the given status. */
export function getStatusCount(
  jobs: Job[],
  player: PlayerId,
  status: ApplicationStatus
): number {
  return jobs.filter((job) => job.applications[player].status === status)
    .length;
}

/** Submitted applications for a player (Applied/Assessment/Interview/Offer/Rejected). */
export function getApplicationCount(jobs: Job[], player: PlayerId): number {
  return jobs.filter((job) =>
    isAppliedStatus(job.applications[player].status)
  ).length;
}

/** Competition score for a player based on current statuses. */
export function getPlayerScore(jobs: Job[], player: PlayerId): number {
  return jobs.reduce(
    (sum, job) => sum + STATUS_POINTS[job.applications[player].status],
    0
  );
}

export interface LeaderInfo {
  leader: PlayerId | null; // null = tie
  margin: number;
}

export function getLeader(jobs: Job[]): LeaderInfo {
  const p1 = getPlayerScore(jobs, "player1");
  const p2 = getPlayerScore(jobs, "player2");
  if (p1 === p2) return { leader: null, margin: 0 };
  return p1 > p2
    ? { leader: "player1", margin: p1 - p2 }
    : { leader: "player2", margin: p2 - p1 };
}

/** Applications submitted by a player during the current week (Mon–Sun). */
export function getWeeklyApplications(jobs: Job[], player: PlayerId): number {
  const weekStart = startOfWeek().getTime();
  return jobs.filter((job) => {
    const app = job.applications[player];
    if (!isAppliedStatus(app.status)) return false;
    const applied = parseDate(app.appliedDate);
    return applied !== null && startOfDay(applied).getTime() >= weekStart;
  }).length;
}

export function getWeeklyProgress(
  jobs: Job[],
  player: PlayerId,
  target: number
): { count: number; target: number; percent: number } {
  const count = getWeeklyApplications(jobs, player);
  const safeTarget = Math.max(1, target);
  return {
    count,
    target: safeTarget,
    percent: Math.min(100, Math.round((count / safeTarget) * 100)),
  };
}

/** Per-status counts for both players (for the status distribution chart). */
export function getStatusDistribution(
  jobs: Job[],
  statuses: ApplicationStatus[]
): { status: ApplicationStatus; player1: number; player2: number }[] {
  return statuses.map((status) => ({
    status,
    player1: getStatusCount(jobs, "player1", status),
    player2: getStatusCount(jobs, "player2", status),
  }));
}

export type TimeRange = "7d" | "30d" | "all";

/** Applications per day for the over-time chart, oldest day first. */
export function getApplicationsOverTime(
  jobs: Job[],
  range: TimeRange
): { date: string; label: string; player1: number; player2: number }[] {
  const buckets = new Map<string, { player1: number; player2: number }>();

  for (const player of PLAYER_IDS) {
    for (const job of jobs) {
      const app = job.applications[player];
      if (!isAppliedStatus(app.status)) continue;
      const applied = parseDate(app.appliedDate);
      if (!applied) continue;
      const key = toDateKey(applied);
      const bucket = buckets.get(key) ?? { player1: 0, player2: 0 };
      bucket[player] += 1;
      buckets.set(key, bucket);
    }
  }

  const today = startOfDay(new Date());

  if (range === "all") {
    // Show every day that has activity, sorted chronologically.
    return [...buckets.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, counts]) => ({
        date: key,
        label: new Date(`${key}T00:00:00`).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        ...counts,
      }));
  }

  const days = range === "7d" ? 7 : 30;
  const result: { date: string; label: string; player1: number; player2: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const key = toDateKey(day);
    const counts = buckets.get(key) ?? { player1: 0, player2: 0 };
    result.push({
      date: key,
      label: day.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      ...counts,
    });
  }
  return result;
}

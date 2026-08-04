import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  WORK_MODES,
  type ApplicationStatus,
  type Job,
  type JobType,
  type PlayerApplication,
  type PlayerId,
  type WorkMode,
} from "@/types/job";
import { DEFAULT_SETTINGS, type Settings, type ThemePreference } from "@/types/settings";
import type { Activity, ActivityType } from "@/types/activity";

const JOBS_KEY = "jobduel_jobs";
const ACTIVITY_KEY = "jobduel_activity";
const SETTINGS_KEY = "jobduel_settings";

export const BACKUP_VERSION = 1;

export interface BackupFile {
  jobs: Job[];
  activity: Activity[];
  settings: Settings;
  exportDate: string;
  version: number;
}

/* ------------------------------------------------------------------ */
/* Low-level helpers                                                   */
/* ------------------------------------------------------------------ */

function readJSON(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full or unavailable; never crash the app.
  }
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/* ------------------------------------------------------------------ */
/* Sanitizers — tolerate missing / corrupted data                      */
/* ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asStatus(value: unknown): ApplicationStatus {
  return APPLICATION_STATUSES.includes(value as ApplicationStatus)
    ? (value as ApplicationStatus)
    : "Not Applied";
}

function asJobType(value: unknown): JobType {
  return JOB_TYPES.includes(value as JobType) ? (value as JobType) : "Full Time";
}

function asWorkMode(value: unknown): WorkMode {
  return WORK_MODES.includes(value as WorkMode) ? (value as WorkMode) : "On-site";
}

function asPlayerId(value: unknown): PlayerId {
  return value === "player2" ? "player2" : "player1";
}

function sanitizeApplication(value: unknown): PlayerApplication {
  if (!isRecord(value)) return { status: "Not Applied", appliedDate: null };
  return {
    status: asStatus(value.status),
    appliedDate: asNullableString(value.appliedDate),
  };
}

export function sanitizeJob(value: unknown): Job | null {
  if (!isRecord(value)) return null;
  const companyName = asString(value.companyName).trim();
  // Only companyName is required — jobRole defaults to empty string so old jobs
  // (saved before the jobRole field existed in the form) are not silently dropped.
  if (!companyName) return null;

  const applications = isRecord(value.applications) ? value.applications : {};
  return {
    id: asString(value.id) || generateId(),
    companyName,
    jobRole: asString(value.jobRole).trim(),
    location: asString(value.location),
    jobType: asJobType(value.jobType),
    workMode: asWorkMode(value.workMode),
    applyLink: asString(value.applyLink),
    datePosted: asNullableString(value.datePosted),
    deadline: asNullableString(value.deadline),
    salary: asString(value.salary),
    notes: asString(value.notes),
    addedBy: asPlayerId(value.addedBy),
    dateAdded: asString(value.dateAdded) || new Date().toISOString(),
    applications: {
      player1: sanitizeApplication(applications.player1),
      player2: sanitizeApplication(applications.player2),
    },
  };
}

export function sanitizeJobs(value: unknown): Job[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(sanitizeJob)
    .filter((job): job is Job => job !== null);
}

const ACTIVITY_TYPES: ActivityType[] = [
  "job_added",
  "job_edited",
  "job_deleted",
  "status_changed",
];

export function sanitizeActivity(value: unknown): Activity[] {
  if (!Array.isArray(value)) return [];
  const entries: Activity[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    if (!ACTIVITY_TYPES.includes(item.type as ActivityType)) continue;
    entries.push({
      id: asString(item.id) || generateId(),
      jobId: asString(item.jobId) || undefined,
      type: item.type as ActivityType,
      player: asPlayerId(item.player),
      companyName: asString(item.companyName),
      jobRole: asString(item.jobRole),
      status:
        item.status !== undefined ? asStatus(item.status) : undefined,
      timestamp: asString(item.timestamp) || new Date().toISOString(),
    });
  }
  return entries;
}

export function sanitizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS };
  const names = isRecord(value.playerNames) ? value.playerNames : {};
  const target = Number(value.weeklyTarget);
  const theme = value.theme;
  return {
    playerNames: {
      player1:
        asString(names.player1).trim() || DEFAULT_SETTINGS.playerNames.player1,
      player2:
        asString(names.player2).trim() || DEFAULT_SETTINGS.playerNames.player2,
    },
    weeklyTarget:
      Number.isFinite(target) && target >= 1 && target <= 999
        ? Math.round(target)
        : DEFAULT_SETTINGS.weeklyTarget,
    theme:
      theme === "light" || theme === "dark" || theme === "system"
        ? (theme as ThemePreference)
        : DEFAULT_SETTINGS.theme,
  };
}

/* ------------------------------------------------------------------ */
/* Public storage API                                                  */
/* ------------------------------------------------------------------ */

export function getJobs(): Job[] {
  return sanitizeJobs(readJSON(JOBS_KEY));
}

export function saveJobs(jobs: Job[]): void {
  writeJSON(JOBS_KEY, jobs);
}

export function getActivity(): Activity[] {
  return sanitizeActivity(readJSON(ACTIVITY_KEY));
}

export function saveActivity(activity: Activity[]): void {
  // Cap history so localStorage never grows unbounded.
  writeJSON(ACTIVITY_KEY, activity.slice(0, 300));
}

export function getSettings(): Settings {
  return sanitizeSettings(readJSON(SETTINGS_KEY));
}

export function saveSettings(settings: Settings): void {
  writeJSON(SETTINGS_KEY, settings);
}

export function clearAllData(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(JOBS_KEY);
    window.localStorage.removeItem(ACTIVITY_KEY);
    window.localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // Ignore storage failures.
  }
}

/* ------------------------------------------------------------------ */
/* Backup / restore                                                    */
/* ------------------------------------------------------------------ */

export function buildBackup(
  jobs: Job[],
  activity: Activity[],
  settings: Settings
): BackupFile {
  return {
    jobs,
    activity,
    settings,
    exportDate: new Date().toISOString(),
    version: BACKUP_VERSION,
  };
}

/** Validates a parsed backup file. Returns null when the structure is invalid. */
export function parseBackup(value: unknown): BackupFile | null {
  if (!isRecord(value)) return null;
  if (!Array.isArray(value.jobs) || !Array.isArray(value.activity)) return null;
  if (!isRecord(value.settings)) return null;
  return {
    jobs: sanitizeJobs(value.jobs),
    activity: sanitizeActivity(value.activity),
    settings: sanitizeSettings(value.settings),
    exportDate: asString(value.exportDate) || new Date().toISOString(),
    version: Number(value.version) || BACKUP_VERSION,
  };
}

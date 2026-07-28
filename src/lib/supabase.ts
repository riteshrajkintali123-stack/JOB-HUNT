import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Job } from "@/types/job";
import type { Activity } from "@/types/activity";
import type { Settings } from "@/types/settings";
import { sanitizeJob, sanitizeActivity, sanitizeSettings } from "./storage";

/**
 * Cloud sync via Supabase.
 *
 * Tables (see supabase/schema.sql):
 *   jobs(id text pk, data jsonb)      — one row per job, full Job object in `data`
 *   activity(id text pk, data jsonb)  — one row per activity entry
 *   settings(key text pk, data jsonb) — single "shared" row with playerNames + weeklyTarget
 *
 * Theme is intentionally NOT synced — it's a per-device preference.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// Supports both the new publishable key and the legacy anon key names.
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured =
  SUPABASE_URL.startsWith("http") && SUPABASE_KEY.length > 20;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false },
    });
  }
  return client;
}

/** Shared settings stored in the cloud (theme stays local). */
export type SharedSettings = Pick<Settings, "playerNames" | "weeklyTarget">;

const SETTINGS_ROW_KEY = "shared";

/* ------------------------------------------------------------------ */
/* Fetch                                                               */
/* ------------------------------------------------------------------ */

export interface RemoteData {
  jobs: Job[];
  activity: Activity[];
  /** null when the settings row doesn't exist yet. */
  sharedSettings: SharedSettings | null;
  /** True when the server has no data at all (first-time setup). */
  isEmpty: boolean;
}

export async function fetchRemoteData(): Promise<RemoteData> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured");

  const [jobsRes, activityRes, settingsRes] = await Promise.all([
    supabase.from("jobs").select("data"),
    supabase.from("activity").select("data").limit(300),
    supabase.from("settings").select("data").eq("key", SETTINGS_ROW_KEY),
  ]);

  if (jobsRes.error) throw jobsRes.error;
  if (activityRes.error) throw activityRes.error;
  if (settingsRes.error) throw settingsRes.error;

  const jobs = (jobsRes.data ?? [])
    .map((row) => sanitizeJob(row.data))
    .filter((job): job is Job => job !== null)
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));

  const activity = sanitizeActivity(
    (activityRes.data ?? []).map((row) => row.data)
  ).sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const settingsRow = settingsRes.data?.[0]?.data;
  const sharedSettings = settingsRow
    ? (({ playerNames, weeklyTarget }) => ({ playerNames, weeklyTarget }))(
        sanitizeSettings(settingsRow)
      )
    : null;

  return {
    jobs,
    activity,
    sharedSettings,
    isEmpty: jobs.length === 0 && activity.length === 0 && !sharedSettings,
  };
}

/* ------------------------------------------------------------------ */
/* Writes — fire-and-forget friendly, callers decide error handling    */
/* ------------------------------------------------------------------ */

export async function upsertJobRemote(job: Job): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase
    .from("jobs")
    .upsert({ id: job.id, data: job });
  if (error) throw error;
}

export async function deleteJobRemote(id: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from("jobs").delete().eq("id", id);
  if (error) throw error;
}

export async function insertActivityRemote(entry: Activity): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase
    .from("activity")
    .upsert({ id: entry.id, data: entry });
  if (error) throw error;
}

export async function saveSharedSettingsRemote(
  shared: SharedSettings
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase
    .from("settings")
    .upsert({ key: SETTINGS_ROW_KEY, data: shared });
  if (error) throw error;
}

/**
 * Uploads rows the cloud is missing (used by the hydration merge so data
 * created while offline / before the tables existed is never lost).
 */
export async function uploadMissingRemote(
  jobs: Job[],
  activity: Activity[],
  shared: SharedSettings | null
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  if (jobs.length > 0) {
    const { error } = await supabase
      .from("jobs")
      .upsert(jobs.map((job) => ({ id: job.id, data: job })));
    if (error) throw error;
  }
  if (activity.length > 0) {
    const { error } = await supabase
      .from("activity")
      .upsert(activity.map((entry) => ({ id: entry.id, data: entry })));
    if (error) throw error;
  }
  if (shared) await saveSharedSettingsRemote(shared);
}

/** Replaces everything on the server (used by backup import). */
export async function replaceAllRemote(
  jobs: Job[],
  activity: Activity[],
  shared: SharedSettings
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  await clearRemote();

  if (jobs.length > 0) {
    const { error } = await supabase
      .from("jobs")
      .upsert(jobs.map((job) => ({ id: job.id, data: job })));
    if (error) throw error;
  }
  if (activity.length > 0) {
    const { error } = await supabase
      .from("activity")
      .upsert(activity.slice(0, 300).map((entry) => ({ id: entry.id, data: entry })));
    if (error) throw error;
  }
  await saveSharedSettingsRemote(shared);
}

/** Deletes all rows from every table (used by Reset All Data). */
export async function clearRemote(): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const [jobsRes, activityRes, settingsRes] = await Promise.all([
    supabase.from("jobs").delete().neq("id", ""),
    supabase.from("activity").delete().neq("id", ""),
    supabase.from("settings").delete().neq("key", ""),
  ]);
  if (jobsRes.error) throw jobsRes.error;
  if (activityRes.error) throw activityRes.error;
  if (settingsRes.error) throw settingsRes.error;
}

/* ------------------------------------------------------------------ */
/* Realtime                                                            */
/* ------------------------------------------------------------------ */

export interface RealtimeHandlers {
  onJobUpsert: (job: Job) => void;
  onJobDelete: (id: string) => void;
  onActivityInsert: (entry: Activity) => void;
  onSharedSettings: (shared: SharedSettings) => void;
}

/** Subscribes to live changes from the other player. Returns an unsubscribe fn. */
export function subscribeRealtime(handlers: RealtimeHandlers): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};

  const channel = supabase
    .channel("jobduel-sync")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "jobs" },
      (payload) => {
        if (payload.eventType === "DELETE") {
          const id = (payload.old as { id?: string }).id;
          if (id) handlers.onJobDelete(id);
          return;
        }
        const job = sanitizeJob((payload.new as { data?: unknown }).data);
        if (job) handlers.onJobUpsert(job);
      }
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "activity" },
      (payload) => {
        const [entry] = sanitizeActivity([
          (payload.new as { data?: unknown }).data,
        ]);
        if (entry) handlers.onActivityInsert(entry);
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "settings" },
      (payload) => {
        if (payload.eventType === "DELETE") return;
        const { playerNames, weeklyTarget } = sanitizeSettings(
          (payload.new as { data?: unknown }).data
        );
        handlers.onSharedSettings({ playerNames, weeklyTarget });
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

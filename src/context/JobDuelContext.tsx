"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { ApplicationStatus, Job, PlayerId } from "@/types/job";
import type { Settings, ThemePreference } from "@/types/settings";
import { DEFAULT_SETTINGS } from "@/types/settings";
import type { Activity, ActivityType } from "@/types/activity";
import {
  buildBackup,
  clearAllData,
  generateId,
  getActivity,
  getJobs,
  getSettings,
  saveActivity,
  saveJobs,
  saveSettings,
  type BackupFile,
} from "@/lib/storage";
import {
  clearRemote,
  deleteJobRemote,
  fetchRemoteData,
  insertActivityRemote,
  isSupabaseConfigured,
  replaceAllRemote,
  saveSharedSettingsRemote,
  subscribeRealtime,
  uploadMissingRemote,
  upsertJobRemote,
} from "@/lib/supabase";
import { isAppliedStatus } from "@/lib/calculations";

/** Job form payload — everything except id/dateAdded which the store owns. */
export type JobInput = Omit<Job, "id" | "dateAdded">;

/**
 * local      — Supabase not configured; browser-only storage.
 * connecting — first cloud fetch in flight.
 * online     — cloud is source of truth, realtime sync active.
 * error      — cloud unreachable; still working from the local cache.
 */
export type SyncStatus = "local" | "connecting" | "online" | "error";

interface JobDuelContextValue {
  /** False until localStorage has been read on the client. */
  hydrated: boolean;
  syncStatus: SyncStatus;
  jobs: Job[];
  activity: Activity[];
  settings: Settings;
  playerName: (player: PlayerId) => string;
  addJob: (input: JobInput) => void;
  updateJob: (id: string, input: JobInput) => void;
  deleteJob: (id: string) => void;
  setStatus: (jobId: string, player: PlayerId, status: ApplicationStatus) => void;
  updateSettings: (partial: Partial<Settings>) => void;
  exportBackup: () => BackupFile;
  importBackup: (backup: BackupFile) => void;
  resetAll: () => void;
}

const JobDuelContext = createContext<JobDuelContextValue | null>(null);

function applyTheme(theme: ThemePreference) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
}

export function JobDuelProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? "connecting" : "local"
  );
  const [jobs, setJobs] = useState<Job[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  // Marks a cloud write as failed without interrupting the user.
  const reportSyncError = useCallback((error: unknown) => {
    console.error("JobDuel cloud sync failed:", error);
    setSyncStatus("error");
  }, []);

  /** Runs a cloud write in the background; flips status on success/failure. */
  const pushRemote = useCallback(
    (write: () => Promise<void>) => {
      if (!isSupabaseConfigured) return;
      write()
        .then(() => setSyncStatus("online"))
        .catch(reportSyncError);
    },
    [reportSyncError]
  );

  // Read the localStorage cache once on the client — never during SSR.
  useEffect(() => {
    setJobs(getJobs());
    setActivity(getActivity());
    setSettings(getSettings());
    setHydrated(true);
  }, []);

  // After hydration, merge with Supabase: cloud rows win for shared ids, but
  // anything that only exists in this browser (e.g. added while offline or
  // before the cloud tables existed) is kept and uploaded so it's never lost.
  useEffect(() => {
    if (!hydrated || !isSupabaseConfigured) return;
    let cancelled = false;

    (async () => {
      try {
        const remote = await fetchRemoteData();
        if (cancelled) return;

        const localJobs = getJobs();
        const localActivity = getActivity();
        const localSettings = getSettings();

        const remoteJobIds = new Set(remote.jobs.map((j) => j.id));
        const missingJobs = localJobs.filter((j) => !remoteJobIds.has(j.id));
        const remoteActivityIds = new Set(remote.activity.map((e) => e.id));
        const missingActivity = localActivity.filter(
          (e) => !remoteActivityIds.has(e.id)
        );

        const mergedJobs = [...remote.jobs, ...missingJobs].sort((a, b) =>
          b.dateAdded.localeCompare(a.dateAdded)
        );
        const mergedActivity = [...remote.activity, ...missingActivity]
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
          .slice(0, 300);

        setJobs(mergedJobs);
        setActivity(mergedActivity);
        if (remote.sharedSettings) {
          const shared = remote.sharedSettings;
          setSettings((prev) => ({ ...prev, ...shared }));
        }

        // Push whatever the cloud was missing (also creates the settings row
        // on first-time setup).
        if (
          missingJobs.length > 0 ||
          missingActivity.length > 0 ||
          !remote.sharedSettings
        ) {
          await uploadMissingRemote(
            missingJobs,
            missingActivity,
            remote.sharedSettings
              ? null
              : {
                  playerNames: localSettings.playerNames,
                  weeklyTarget: localSettings.weeklyTarget,
                }
          );
        }
        if (!cancelled) setSyncStatus("online");
      } catch (error) {
        if (!cancelled) reportSyncError(error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, reportSyncError]);

  // Live sync — merge changes made by the other player as they happen.
  // Handlers are idempotent, so echoes of our own writes are harmless.
  useEffect(() => {
    if (!hydrated || !isSupabaseConfigured) return;
    return subscribeRealtime({
      onJobUpsert: (job) =>
        setJobs((prev) =>
          prev.some((j) => j.id === job.id)
            ? prev.map((j) => (j.id === job.id ? job : j))
            : [job, ...prev]
        ),
      onJobDelete: (id) => setJobs((prev) => prev.filter((j) => j.id !== id)),
      onActivityInsert: (entry) =>
        setActivity((prev) =>
          prev.some((e) => e.id === entry.id)
            ? prev
            : [entry, ...prev].slice(0, 300)
        ),
      onSharedSettings: (shared) =>
        setSettings((prev) => ({ ...prev, ...shared })),
    });
  }, [hydrated]);

  // Persist state changes to the localStorage cache after hydration. Keeping
  // persistence out of the state updaters keeps them pure (Strict Mode
  // double-invokes updaters).
  useEffect(() => {
    if (hydrated) saveJobs(jobs);
  }, [hydrated, jobs]);

  useEffect(() => {
    if (hydrated) saveActivity(activity);
  }, [hydrated, activity]);

  useEffect(() => {
    if (hydrated) saveSettings(settings);
  }, [hydrated, settings]);

  // Keep the document theme in sync with the preference and the OS.
  useEffect(() => {
    if (!hydrated) return;
    applyTheme(settings.theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (settings.theme === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [hydrated, settings.theme]);

  const logActivity = useCallback(
    (
      type: ActivityType,
      player: PlayerId,
      job: Pick<Job, "id" | "companyName" | "jobRole">,
      status?: ApplicationStatus
    ) => {
      const entry: Activity = {
        id: generateId(),
        jobId: job.id,
        type,
        player,
        companyName: job.companyName,
        jobRole: job.jobRole,
        status,
        timestamp: new Date().toISOString(),
      };
      setActivity((prev) => [entry, ...prev].slice(0, 300));
      pushRemote(() => insertActivityRemote(entry));
    },
    [pushRemote]
  );

  const updateActivitySnapshots = useCallback(
    (id: string, previous: Pick<Job, "companyName" | "jobRole">, next: Pick<Job, "companyName" | "jobRole">) => {
      const affected = activity
        .filter(
          (entry) =>
            entry.type !== "job_deleted" &&
            (entry.jobId === id ||
              (!entry.jobId &&
                entry.companyName === previous.companyName &&
                entry.jobRole === previous.jobRole))
        )
        .map((entry) => ({
          ...entry,
          jobId: id,
          companyName: next.companyName,
          jobRole: next.jobRole,
        }));

      if (affected.length === 0) return;

      const affectedById = new Map(affected.map((entry) => [entry.id, entry]));
      setActivity((prev) =>
        prev.map((entry) => affectedById.get(entry.id) ?? entry)
      );
      affected.forEach((entry) =>
        pushRemote(() => insertActivityRemote(entry))
      );
    },
    [activity, pushRemote]
  );

  const addJob = useCallback(
    (input: JobInput) => {
      const job: Job = {
        ...input,
        id: generateId(),
        dateAdded: new Date().toISOString(),
      };
      setJobs((prev) => [job, ...prev]);
      pushRemote(() => upsertJobRemote(job));
      logActivity("job_added", input.addedBy, job);
    },
    [logActivity, pushRemote]
  );

  const updateJob = useCallback(
    (id: string, input: JobInput) => {
      const existing = jobs.find((j) => j.id === id);
      if (!existing) return;

      // Stamp appliedDate when a status transitions into a submitted state.
      const applications = { ...input.applications };
      (Object.keys(applications) as PlayerId[]).forEach((player) => {
        const app = applications[player];
        if (isAppliedStatus(app.status) && !app.appliedDate) {
          applications[player] = {
            ...app,
            appliedDate: new Date().toISOString(),
          };
        }
      });

      const updated: Job = { ...existing, ...input, applications, id };
      setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
      pushRemote(() => upsertJobRemote(updated));
      updateActivitySnapshots(id, existing, updated);
      logActivity("job_edited", input.addedBy, updated);
    },
    [jobs, logActivity, pushRemote, updateActivitySnapshots]
  );

  const deleteJob = useCallback(
    (id: string) => {
      const job = jobs.find((j) => j.id === id);
      if (!job) return;
      setJobs((prev) => prev.filter((j) => j.id !== id));
      pushRemote(() => deleteJobRemote(id));
      logActivity("job_deleted", job.addedBy, job);
    },
    [jobs, logActivity, pushRemote]
  );

  const setStatus = useCallback(
    (jobId: string, player: PlayerId, status: ApplicationStatus) => {
      const job = jobs.find((j) => j.id === jobId);
      if (!job || job.applications[player].status === status) return;

      const current = job.applications[player];
      const appliedDate = isAppliedStatus(status)
        ? current.appliedDate ?? new Date().toISOString()
        : status === "Not Applied"
          ? null
          : current.appliedDate;

      const updated: Job = {
        ...job,
        applications: {
          ...job.applications,
          [player]: { status, appliedDate },
        },
      };
      setJobs((prev) => prev.map((j) => (j.id === jobId ? updated : j)));
      pushRemote(() => upsertJobRemote(updated));
      logActivity("status_changed", player, job, status);
    },
    [jobs, logActivity, pushRemote]
  );

  const updateSettings = useCallback(
    (partial: Partial<Settings>) => {
      const next = { ...settings, ...partial };
      setSettings(next);
      // Only player names and the weekly target are shared; theme is per-device.
      if (partial.playerNames || partial.weeklyTarget !== undefined) {
        pushRemote(() =>
          saveSharedSettingsRemote({
            playerNames: next.playerNames,
            weeklyTarget: next.weeklyTarget,
          })
        );
      }
    },
    [settings, pushRemote]
  );

  const exportBackup = useCallback(
    () => buildBackup(jobs, activity, settings),
    [jobs, activity, settings]
  );

  const importBackup = useCallback(
    (backup: BackupFile) => {
      setJobs(backup.jobs);
      setActivity(backup.activity);
      setSettings(backup.settings);
      pushRemote(() =>
        replaceAllRemote(backup.jobs, backup.activity, {
          playerNames: backup.settings.playerNames,
          weeklyTarget: backup.settings.weeklyTarget,
        })
      );
    },
    [pushRemote]
  );

  const resetAll = useCallback(() => {
    clearAllData();
    setJobs([]);
    setActivity([]);
    setSettings(DEFAULT_SETTINGS);
    pushRemote(() => clearRemote());
  }, [pushRemote]);

  const playerName = useCallback(
    (player: PlayerId) => settings.playerNames[player],
    [settings.playerNames]
  );

  return (
    <JobDuelContext.Provider
      value={{
        hydrated,
        syncStatus,
        jobs,
        activity,
        settings,
        playerName,
        addJob,
        updateJob,
        deleteJob,
        setStatus,
        updateSettings,
        exportBackup,
        importBackup,
        resetAll,
      }}
    >
      {children}
    </JobDuelContext.Provider>
  );
}

export function useJobDuel(): JobDuelContextValue {
  const ctx = useContext(JobDuelContext);
  if (!ctx) throw new Error("useJobDuel must be used within JobDuelProvider");
  return ctx;
}

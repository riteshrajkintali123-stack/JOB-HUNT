"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Users,
  Target,
  SunMoon,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  FileSpreadsheet,
  Database,
  AlertTriangle,
  Info,
  Cloud,
  CloudOff,
} from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import type { SyncStatus } from "@/context/JobDuelContext";
import { useToast } from "@/context/ToastContext";
import type { ThemePreference } from "@/types/settings";
import { parseBackup, type BackupFile } from "@/lib/storage";
import { todayKey } from "@/lib/dates";
import { downloadExcelReport } from "@/lib/excelReport";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-2 focus:outline-blue-500/40 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelClass =
  "mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300";

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Users;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="rounded-lg bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </div>
  );
}

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function SettingsSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-hidden="true">
      <div className="h-8 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

const SYNC_BADGES: Record<
  SyncStatus,
  { label: string; className: string; icon: typeof Cloud }
> = {
  local: {
    label: "This browser only",
    className:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    icon: CloudOff,
  },
  connecting: {
    label: "Connecting to cloud…",
    className:
      "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
    icon: Cloud,
  },
  online: {
    label: "Cloud sync on",
    className:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
    icon: Cloud,
  },
  error: {
    label: "Cloud sync error — working offline",
    className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
    icon: CloudOff,
  },
};

function SyncBadge({ status }: { status: SyncStatus }) {
  const { label, className, icon: Icon } = SYNC_BADGES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

export default function SettingsPage() {
  const {
    hydrated,
    syncStatus,
    jobs,
    activity,
    settings,
    updateSettings,
    exportBackup,
    importBackup,
    resetAll,
  } = useJobDuel();
  const { showToast } = useToast();

  const [names, setNames] = useState(settings.playerNames);
  const [target, setTarget] = useState(String(settings.weeklyTarget));
  const [pendingImport, setPendingImport] = useState<BackupFile | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync local form state once settings hydrate (or after import/reset).
  useEffect(() => {
    setNames(settings.playerNames);
    setTarget(String(settings.weeklyTarget));
  }, [settings.playerNames, settings.weeklyTarget]);

  if (!hydrated) return <SettingsSkeleton />;

  const savePlayers = () => {
    const player1 = names.player1.trim();
    const player2 = names.player2.trim();
    if (!player1 || !player2) {
      showToast("Player names cannot be empty", "error");
      return;
    }
    updateSettings({ playerNames: { player1, player2 } });
    showToast("Player names saved");
  };

  const saveTarget = () => {
    const value = Number(target);
    if (!Number.isFinite(value) || value < 1 || value > 999) {
      showToast("Weekly target must be between 1 and 999", "error");
      return;
    }
    updateSettings({ weeklyTarget: Math.round(value) });
    showToast("Weekly target saved");
  };

  const handleExport = () => {
    const backup = exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `jobduel-backup-${todayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Backup exported");
  };

  const handleExcelReport = () => {
    if (jobs.length === 0 && activity.length === 0) {
      showToast("No data to report yet — add a job first", "info");
      return;
    }
    try {
      downloadExcelReport(jobs, activity, settings);
      showToast("Excel report downloaded");
    } catch {
      showToast("Could not generate the Excel report", "error");
    }
  };

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackup(JSON.parse(String(reader.result)));
        if (!parsed) {
          showToast("This file is not a valid JobDuel backup", "error");
          return;
        }
        setPendingImport(parsed);
      } catch {
        showToast("Could not read this file as JSON", "error");
      }
    };
    reader.onerror = () => showToast("Failed to read the selected file", "error");
    reader.readAsText(file);
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    importBackup(pendingImport);
    setPendingImport(null);
    showToast("Backup imported");
  };

  const confirmReset = () => {
    resetAll();
    setResetOpen(false);
    showToast("All JobDuel data has been reset", "info");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Players, challenge target, theme, and your data.
        </p>
      </div>

      {/* Players */}
      <section className={cardClass}>
        <SectionHeader
          icon={Users}
          title="Players"
          description="Names shown across the whole app."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="player1Name" className={labelClass}>
              Player 1 Name
            </label>
            <input
              id="player1Name"
              type="text"
              value={names.player1}
              maxLength={20}
              onChange={(e) => setNames({ ...names, player1: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="player2Name" className={labelClass}>
              Player 2 Name
            </label>
            <input
              id="player2Name"
              type="text"
              value={names.player2}
              maxLength={20}
              onChange={(e) => setNames({ ...names, player2: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={savePlayers}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
        >
          Save Names
        </button>
      </section>

      {/* Weekly target */}
      <section className={cardClass}>
        <SectionHeader
          icon={Target}
          title="Weekly Challenge"
          description="Applications each player should submit per week."
        />
        <div className="flex items-end gap-3">
          <div className="w-36">
            <label htmlFor="weeklyTarget" className={labelClass}>
              Weekly Target
            </label>
            <input
              id="weeklyTarget"
              type="number"
              min={1}
              max={999}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className={inputClass}
            />
          </div>
          <button
            type="button"
            onClick={saveTarget}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
          >
            Save Target
          </button>
        </div>
      </section>

      {/* Theme */}
      <section className={cardClass}>
        <SectionHeader
          icon={SunMoon}
          title="Theme"
          description="Choose how JobDuel looks on this device."
        />
        <div
          role="group"
          aria-label="Theme preference"
          className="grid grid-cols-3 gap-2 sm:max-w-md"
        >
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => updateSettings({ theme: value })}
              aria-pressed={settings.theme === value}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium focus:outline-2 focus:outline-blue-500 ${
                settings.theme === value
                  ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  : "border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Data */}
      <section className={cardClass}>
        <SectionHeader
          icon={Database}
          title="Data"
          description="Backup, restore, or download an Excel report of your JobDuel data."
        />
        <div className="mb-4">
          <SyncBadge status={syncStatus} />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-2 focus:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Data
          </button>
          <button
            type="button"
            onClick={handleExcelReport}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300 px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-50 focus:outline-2 focus:outline-emerald-500 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Excel Report
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-2 focus:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import Data
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="Select a JobDuel backup file"
          />
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {syncStatus === "local"
            ? "Your JobDuel data is stored locally in this browser. Connect Supabase (see .env.local) to sync with your friend, and export backups regularly if the data is important."
            : "Your JobDuel data syncs through your Supabase project and is also cached in this browser. Export backups regularly if the data is important."}
        </p>
      </section>

      {/* Danger zone */}
      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-5 dark:border-red-900 dark:bg-red-950/20">
        <div className="mb-4 flex items-start gap-3">
          <span className="rounded-lg bg-red-100 p-2 text-red-600 dark:bg-red-950 dark:text-red-400">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-red-700 dark:text-red-400">
              Danger Zone
            </h2>
            <p className="text-xs text-red-600/80 dark:text-red-400/80">
              Permanently delete all jobs, activity, and settings from this browser.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-600 hover:text-white focus:outline-2 focus:outline-offset-2 focus:outline-red-500 dark:border-red-800 dark:bg-transparent dark:hover:bg-red-600"
        >
          Reset All Data
        </button>
      </section>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Import backup?"
        message="Importing this backup will replace your current JobDuel data."
        confirmLabel="Import"
        variant="primary"
        onCancel={() => setPendingImport(null)}
        onConfirm={confirmImport}
      />

      <ConfirmDialog
        open={resetOpen}
        title="Reset all data?"
        message="This permanently deletes every job, activity entry, and setting stored in this browser. This action cannot be undone."
        confirmLabel="Reset Everything"
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
    </div>
  );
}

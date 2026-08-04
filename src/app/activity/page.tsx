"use client";

import {
  History,
  PlusCircle,
  Pencil,
  Trash2,
  ArrowRightCircle,
  type LucideIcon,
} from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import type { Activity, ActivityType } from "@/types/activity";
import type { Job } from "@/types/job";
import { formatRelativeTime } from "@/lib/dates";
import EmptyState from "@/components/ui/EmptyState";

const TYPE_META: Record<ActivityType, { icon: LucideIcon; iconClass: string }> = {
  job_added: {
    icon: PlusCircle,
    iconClass: "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400",
  },
  job_edited: {
    icon: Pencil,
    iconClass: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
  job_deleted: {
    icon: Trash2,
    iconClass: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
  },
  status_changed: {
    icon: ArrowRightCircle,
    iconClass: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
  },
};

function describe(entry: Activity, name: string): string {
  switch (entry.type) {
    case "job_added":
      return `${name} added ${entry.companyName}`;
    case "job_edited":
      return `${name} updated ${entry.companyName}`;
    case "job_deleted":
      return `${name} removed ${entry.companyName}`;
    case "status_changed":
      switch (entry.status) {
        case "Applied":
          return `${name} applied to ${entry.companyName}`;
        case "Rejected":
          return `${name} marked ${entry.companyName} as Rejected`;
        case "Not Applied":
          return `${name} reset ${entry.companyName} to Not Applied`;
        default:
          return `${name} moved ${entry.companyName} to ${entry.status}`;
      }
  }
}

function currentEntry(entry: Activity, jobs: Job[]): Activity {
  if (!entry.jobId || entry.type === "job_deleted") return entry;
  const job = jobs.find((item) => item.id === entry.jobId);
  if (!job) return entry;
  return {
    ...entry,
    companyName: job.companyName,
    jobRole: job.jobRole,
  };
}

function ActivitySkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden="true">
      <div className="h-8 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-16 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}

export default function ActivityPage() {
  const { hydrated, activity, jobs, playerName } = useJobDuel();

  if (!hydrated) return <ActivitySkeleton />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Activity
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Everything that happened in the duel, newest first.
        </p>
      </div>

      {activity.length === 0 ? (
        <EmptyState
          icon={History}
          title="No activity yet"
          description="Actions like adding jobs and changing statuses will show up here."
        />
      ) : (
        <ol className="space-y-2">
          {activity.map((entry) => {
            const displayEntry = currentEntry(entry, jobs);
            const meta = TYPE_META[entry.type];
            const Icon = meta.icon;
            return (
              <li
                key={entry.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className={`rounded-full p-2 ${meta.iconClass}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {describe(displayEntry, playerName(displayEntry.player))}
                  </p>
                  {displayEntry.jobRole && (
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {displayEntry.jobRole}
                    </p>
                  )}
                </div>
                <time
                  dateTime={entry.timestamp}
                  className="shrink-0 text-xs text-slate-400 dark:text-slate-500"
                >
                  {formatRelativeTime(entry.timestamp)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

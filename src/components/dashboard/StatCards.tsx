"use client";

import {
  Briefcase,
  Send,
  ClipboardCheck,
  MessagesSquare,
  Trophy,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import {
  getApplicationCount,
  getStatusCount,
  getTotalJobs,
} from "@/lib/calculations";
import type { ApplicationStatus } from "@/types/job";

interface StatDef {
  label: string;
  icon: LucideIcon;
  iconClass: string;
  /** Per-player status; undefined for shared metrics. */
  status?: ApplicationStatus;
  kind: "total" | "applications" | "status";
}

const STATS: StatDef[] = [
  { label: "Total Jobs", icon: Briefcase, iconClass: "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-300", kind: "total" },
  { label: "Total Applications", icon: Send, iconClass: "text-blue-600 bg-blue-50 dark:bg-blue-950 dark:text-blue-400", kind: "applications" },
  { label: "Assessments", icon: ClipboardCheck, iconClass: "text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-400", kind: "status", status: "Assessment" },
  { label: "Interviews", icon: MessagesSquare, iconClass: "text-purple-600 bg-purple-50 dark:bg-purple-950 dark:text-purple-400", kind: "status", status: "Interview" },
  { label: "Offers", icon: Trophy, iconClass: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-400", kind: "status", status: "Offer" },
  { label: "Rejected", icon: XCircle, iconClass: "text-red-600 bg-red-50 dark:bg-red-950 dark:text-red-400", kind: "status", status: "Rejected" },
];

export default function StatCards() {
  const { jobs, playerName } = useJobDuel();

  return (
    <section aria-label="Statistics" className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      {STATS.map((stat) => {
        const Icon = stat.icon;
        const p1 =
          stat.kind === "applications"
            ? getApplicationCount(jobs, "player1")
            : stat.status
              ? getStatusCount(jobs, "player1", stat.status)
              : 0;
        const p2 =
          stat.kind === "applications"
            ? getApplicationCount(jobs, "player2")
            : stat.status
              ? getStatusCount(jobs, "player2", stat.status)
              : 0;

        return (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2">
              <span className={`rounded-lg p-1.5 ${stat.iconClass}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stat.label}
              </p>
            </div>

            {stat.kind === "total" ? (
              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {getTotalJobs(jobs)}
              </p>
            ) : (
              <dl className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <dt className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {playerName("player1")}
                  </dt>
                  <dd className="text-sm font-bold text-slate-900 dark:text-white">
                    {p1}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {playerName("player2")}
                  </dt>
                  <dd className="text-sm font-bold text-slate-900 dark:text-white">
                    {p2}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        );
      })}
    </section>
  );
}

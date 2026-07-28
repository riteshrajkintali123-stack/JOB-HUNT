"use client";

import { Search, X } from "lucide-react";
import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  WORK_MODES,
} from "@/types/job";
import { useJobDuel } from "@/context/JobDuelContext";

export interface JobFiltersState {
  search: string;
  status: string;
  jobType: string;
  workMode: string;
  addedBy: string;
  sort: SortOption;
}

export type SortOption =
  | "newest"
  | "oldest"
  | "deadline"
  | "company-asc"
  | "company-desc";

export const DEFAULT_FILTERS: JobFiltersState = {
  search: "",
  status: "all",
  jobType: "all",
  workMode: "all",
  addedBy: "all",
  sort: "newest",
};

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest Added" },
  { value: "oldest", label: "Oldest Added" },
  { value: "deadline", label: "Deadline Soonest" },
  { value: "company-asc", label: "Company A-Z" },
  { value: "company-desc", label: "Company Z-A" },
];

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-2 focus:outline-blue-500/40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200";

interface JobFiltersProps {
  filters: JobFiltersState;
  onChange: (filters: JobFiltersState) => void;
}

export default function JobFilters({ filters, onChange }: JobFiltersProps) {
  const { playerName } = useJobDuel();
  const set = <K extends keyof JobFiltersState>(key: K, value: JobFiltersState[K]) =>
    onChange({ ...filters, [key]: value });

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "all" ||
    filters.jobType !== "all" ||
    filters.workMode !== "all" ||
    filters.addedBy !== "all";

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search company, role, or location…"
          aria-label="Search jobs"
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-2 focus:outline-blue-500/40 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={filters.status}
          onChange={(e) => set("status", e.target.value)}
          aria-label="Filter by application status"
          className={selectClass}
        >
          <option value="all">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={filters.jobType}
          onChange={(e) => set("jobType", e.target.value)}
          aria-label="Filter by job type"
          className={selectClass}
        >
          <option value="all">All Types</option>
          {JOB_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <select
          value={filters.workMode}
          onChange={(e) => set("workMode", e.target.value)}
          aria-label="Filter by work mode"
          className={selectClass}
        >
          <option value="all">All Modes</option>
          {WORK_MODES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <select
          value={filters.addedBy}
          onChange={(e) => set("addedBy", e.target.value)}
          aria-label="Filter by who added the job"
          className={selectClass}
        >
          <option value="all">Added by Anyone</option>
          <option value="player1">{playerName("player1")}</option>
          <option value="player2">{playerName("player2")}</option>
        </select>

        <select
          value={filters.sort}
          onChange={(e) => set("sort", e.target.value as SortOption)}
          aria-label="Sort jobs"
          className={selectClass}
        >
          {SORT_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_FILTERS, sort: filters.sort })}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus:outline-2 focus:outline-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}

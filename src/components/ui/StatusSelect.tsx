"use client";

import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/job";

/** Border/text tint per status so the select itself hints at the state. */
const SELECT_STYLES: Record<ApplicationStatus, string> = {
  "Not Applied":
    "border-slate-300 text-slate-600 dark:border-slate-600 dark:text-slate-300",
  Applied:
    "border-blue-300 text-blue-700 dark:border-blue-800 dark:text-blue-300",
  Assessment:
    "border-amber-300 text-amber-700 dark:border-amber-800 dark:text-amber-300",
  Interview:
    "border-purple-300 text-purple-700 dark:border-purple-800 dark:text-purple-300",
  Offer:
    "border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300",
  Rejected: "border-red-300 text-red-700 dark:border-red-800 dark:text-red-300",
  Withdrawn:
    "border-slate-300 text-slate-500 dark:border-slate-600 dark:text-slate-400",
};

interface StatusSelectProps {
  value: ApplicationStatus;
  onChange: (status: ApplicationStatus) => void;
  ariaLabel: string;
}

/** Inline status dropdown used for quick updates from the Jobs page. */
export default function StatusSelect({
  value,
  onChange,
  ariaLabel,
}: StatusSelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as ApplicationStatus)}
      aria-label={ariaLabel}
      className={`w-full min-w-28 cursor-pointer rounded-lg border bg-white px-2 py-1.5 text-xs font-medium focus:outline-2 focus:outline-blue-500 dark:bg-slate-900 ${SELECT_STYLES[value]}`}
    >
      {APPLICATION_STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

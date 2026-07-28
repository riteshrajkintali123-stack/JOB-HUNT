import { AlertTriangle, CalendarClock } from "lucide-react";
import { getDeadlineInfo } from "@/lib/dates";

const TONE_STYLES = {
  danger:
    "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900",
  warning:
    "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900",
  neutral:
    "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
  expired:
    "bg-slate-100 text-slate-400 ring-slate-200 line-through dark:bg-slate-800 dark:text-slate-500 dark:ring-slate-700",
};

/** Countdown badge for a job deadline. Renders nothing when no deadline exists. */
export default function DeadlineBadge({
  deadline,
}: {
  deadline: string | null;
}) {
  const info = getDeadlineInfo(deadline);
  if (!info) return <span className="text-xs text-slate-400">—</span>;

  const Icon = info.tone === "danger" || info.tone === "warning" ? AlertTriangle : CalendarClock;

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_STYLES[info.tone]}`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {info.label}
    </span>
  );
}

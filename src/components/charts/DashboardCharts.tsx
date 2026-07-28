"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { useJobDuel } from "@/context/JobDuelContext";
import {
  getApplicationCount,
  getApplicationsOverTime,
  getStatusDistribution,
  type TimeRange,
} from "@/lib/calculations";

const PLAYER1_COLOR = "#2563eb"; // blue-600
const PLAYER2_COLOR = "#f59e0b"; // amber-500

const CHART_STATUSES = [
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
] as const;

function ChartCard({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-56 flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
      <BarChart3 className="h-8 w-8" aria-hidden="true" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid rgb(148 163 184 / 0.3)",
  fontSize: 12,
  backgroundColor: "var(--tooltip-bg, #fff)",
};

/** A. Applications submitted per player. */
export function ApplicationsComparisonChart() {
  const { jobs, playerName } = useJobDuel();
  const hasData = jobs.length > 0;

  const data = useMemo(
    () => [
      {
        name: "Applications",
        [playerName("player1")]: getApplicationCount(jobs, "player1"),
        [playerName("player2")]: getApplicationCount(jobs, "player2"),
      },
    ],
    [jobs, playerName]
  );

  return (
    <ChartCard title="Applications Comparison">
      {hasData ? (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barSize={56}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" width={32} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgb(148 163 184 / 0.1)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey={playerName("player1")} fill={PLAYER1_COLOR} radius={[6, 6, 0, 0]} />
              <Bar dataKey={playerName("player2")} fill={PLAYER2_COLOR} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty message="Add jobs to see the comparison" />
      )}
    </ChartCard>
  );
}

/** B. Status distribution per player. */
export function StatusDistributionChart() {
  const { jobs, playerName } = useJobDuel();
  const hasData = jobs.length > 0;

  const data = useMemo(
    () =>
      getStatusDistribution(jobs, [...CHART_STATUSES]).map((row) => ({
        status: row.status,
        [playerName("player1")]: row.player1,
        [playerName("player2")]: row.player2,
      })),
    [jobs, playerName]
  );

  return (
    <ChartCard title="Application Status">
      {hasData ? (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barSize={16}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} vertical={false} />
              <XAxis dataKey="status" tick={{ fontSize: 11 }} stroke="#94a3b8" interval={0} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" width={32} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgb(148 163 184 / 0.1)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey={playerName("player1")} fill={PLAYER1_COLOR} radius={[4, 4, 0, 0]} />
              <Bar dataKey={playerName("player2")} fill={PLAYER2_COLOR} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty message="No status data yet" />
      )}
    </ChartCard>
  );
}

const RANGES: { value: TimeRange; label: string }[] = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "all", label: "All Time" },
];

/** C. Applications over time with range filter. */
export function ApplicationsOverTimeChart() {
  const { jobs, playerName } = useJobDuel();
  const [range, setRange] = useState<TimeRange>("7d");

  const data = useMemo(
    () =>
      getApplicationsOverTime(jobs, range).map((row) => ({
        label: row.label,
        [playerName("player1")]: row.player1,
        [playerName("player2")]: row.player2,
      })),
    [jobs, range, playerName]
  );

  const hasAny = useMemo(
    () =>
      data.some(
        (row) =>
          Number(row[playerName("player1")]) > 0 ||
          Number(row[playerName("player2")]) > 0
      ),
    [data, playerName]
  );

  return (
    <ChartCard
      title="Applications Over Time"
      action={
        <div
          role="group"
          aria-label="Time range filter"
          className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700"
        >
          {RANGES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setRange(value)}
              aria-pressed={range === value}
              className={`rounded-md px-2.5 py-1 text-xs font-medium focus:outline-2 focus:outline-blue-500 ${
                range === value
                  ? "bg-blue-600 text-white"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {hasAny ? (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" width={32} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey={playerName("player1")}
                stroke={PLAYER1_COLOR}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey={playerName("player2")}
                stroke={PLAYER2_COLOR}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <ChartEmpty message="No applications in this period" />
      )}
    </ChartCard>
  );
}

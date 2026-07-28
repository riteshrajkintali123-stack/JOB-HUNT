"use client";

import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import type { Job } from "@/types/job";
import { useJobDuel } from "@/context/JobDuelContext";
import StatusSelect from "@/components/ui/StatusSelect";
import DeadlineBadge from "./DeadlineBadge";

interface JobListProps {
  jobs: Job[];
  onEdit: (job: Job) => void;
  onDelete: (job: Job) => void;
}

/** Desktop table (md+). */
export function JobTable({ jobs, onEdit, onDelete }: JobListProps) {
  const { setStatus, playerName } = useJobDuel();

  return (
    <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm md:block dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full min-w-[880px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <th scope="col" className="px-4 py-3 font-semibold">Company</th>
            <th scope="col" className="px-4 py-3 font-semibold">Role</th>
            <th scope="col" className="px-4 py-3 font-semibold">Location</th>
            <th scope="col" className="px-4 py-3 font-semibold">Type</th>
            <th scope="col" className="px-4 py-3 font-semibold">Mode</th>
            <th scope="col" className="px-4 py-3 font-semibold">{playerName("player1")}</th>
            <th scope="col" className="px-4 py-3 font-semibold">{playerName("player2")}</th>
            <th scope="col" className="px-4 py-3 font-semibold">Deadline</th>
            <th scope="col" className="px-4 py-3 font-semibold">Apply</th>
            <th scope="col" className="px-4 py-3 font-semibold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {jobs.map((job) => (
            <tr
              key={job.id}
              className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                {job.companyName}
              </td>
              <td className="max-w-44 truncate px-4 py-3 text-slate-600 dark:text-slate-300" title={job.jobRole}>
                {job.jobRole}
              </td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                {job.location || "—"}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                {job.jobType}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                {job.workMode}
              </td>
              <td className="px-4 py-3">
                <StatusSelect
                  value={job.applications.player1.status}
                  onChange={(s) => setStatus(job.id, "player1", s)}
                  ariaLabel={`${playerName("player1")} status for ${job.companyName}`}
                />
              </td>
              <td className="px-4 py-3">
                <StatusSelect
                  value={job.applications.player2.status}
                  onChange={(s) => setStatus(job.id, "player2", s)}
                  ariaLabel={`${playerName("player2")} status for ${job.companyName}`}
                />
              </td>
              <td className="px-4 py-3">
                <DeadlineBadge deadline={job.deadline} />
              </td>
              <td className="px-4 py-3">
                {job.applyLink ? (
                  <a
                    href={job.applyLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    aria-label={`Apply to ${job.companyName} (opens in new tab)`}
                  >
                    Apply <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(job)}
                    aria-label={`Edit ${job.companyName}`}
                    title="Edit job"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-2 focus:outline-blue-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(job)}
                    aria-label={`Delete ${job.companyName}`}
                    title="Delete job"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 focus:outline-2 focus:outline-red-500 dark:hover:bg-red-950"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Mobile cards (below md). */
export function JobCardList({ jobs, onEdit, onDelete }: JobListProps) {
  const { setStatus, playerName } = useJobDuel();

  return (
    <ul className="space-y-3 md:hidden">
      {jobs.map((job) => (
        <li
          key={job.id}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white">
                {job.companyName}
              </h3>
              <p className="truncate text-sm text-slate-600 dark:text-slate-300">
                {job.jobRole}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {[job.location || null, job.jobType, job.workMode]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            </div>
            <DeadlineBadge deadline={job.deadline} />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {playerName("player1")}
              </p>
              <StatusSelect
                value={job.applications.player1.status}
                onChange={(s) => setStatus(job.id, "player1", s)}
                ariaLabel={`${playerName("player1")} status for ${job.companyName}`}
              />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {playerName("player2")}
              </p>
              <StatusSelect
                value={job.applications.player2.status}
                onChange={(s) => setStatus(job.id, "player2", s)}
                ariaLabel={`${playerName("player2")} status for ${job.companyName}`}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            {job.applyLink && (
              <a
                href={job.applyLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
              >
                Apply Now <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onEdit(job)}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-2 focus:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(job)}
              aria-label={`Delete ${job.companyName}`}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus:outline-2 focus:outline-red-500 dark:border-slate-600 dark:hover:bg-red-950"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

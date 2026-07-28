"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, Plus, SearchX } from "lucide-react";
import { useJobDuel, type JobInput } from "@/context/JobDuelContext";
import { useToast } from "@/context/ToastContext";
import type { ApplicationStatus, Job } from "@/types/job";
import JobFilters, {
  DEFAULT_FILTERS,
  type JobFiltersState,
} from "@/components/jobs/JobFilters";
import { JobTable, JobCardList } from "@/components/jobs/JobList";
import JobForm from "@/components/jobs/JobForm";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import { parseDate } from "@/lib/dates";

function applyFilters(jobs: Job[], filters: JobFiltersState): Job[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = jobs.filter((job) => {
    if (query) {
      const haystack =
        `${job.companyName} ${job.jobRole} ${job.location}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.status !== "all") {
      const status = filters.status as ApplicationStatus;
      const matches =
        job.applications.player1.status === status ||
        job.applications.player2.status === status;
      if (!matches) return false;
    }
    if (filters.jobType !== "all" && job.jobType !== filters.jobType) return false;
    if (filters.workMode !== "all" && job.workMode !== filters.workMode) return false;
    if (filters.addedBy !== "all" && job.addedBy !== filters.addedBy) return false;
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sort) {
    case "newest":
      sorted.sort(
        (a, b) =>
          (parseDate(b.dateAdded)?.getTime() ?? 0) -
          (parseDate(a.dateAdded)?.getTime() ?? 0)
      );
      break;
    case "oldest":
      sorted.sort(
        (a, b) =>
          (parseDate(a.dateAdded)?.getTime() ?? 0) -
          (parseDate(b.dateAdded)?.getTime() ?? 0)
      );
      break;
    case "deadline":
      // Jobs without deadlines sink to the bottom.
      sorted.sort((a, b) => {
        const da = parseDate(a.deadline)?.getTime() ?? Number.POSITIVE_INFINITY;
        const db = parseDate(b.deadline)?.getTime() ?? Number.POSITIVE_INFINITY;
        return da - db;
      });
      break;
    case "company-asc":
      sorted.sort((a, b) => a.companyName.localeCompare(b.companyName));
      break;
    case "company-desc":
      sorted.sort((a, b) => b.companyName.localeCompare(a.companyName));
      break;
  }
  return sorted;
}

function JobsSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-hidden="true">
      <div className="h-8 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="h-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

function JobsPageInner() {
  const { hydrated, jobs, addJob, updateJob, deleteJob } = useJobDuel();
  const { showToast } = useToast();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<JobFiltersState>(DEFAULT_FILTERS);
  // Open the Add Job form when arriving via /jobs?add=1 (e.g. dashboard empty state).
  const [formOpen, setFormOpen] = useState(() => searchParams.get("add") === "1");
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [deletingJob, setDeletingJob] = useState<Job | null>(null);

  const visibleJobs = useMemo(() => applyFilters(jobs, filters), [jobs, filters]);

  if (!hydrated) return <JobsSkeleton />;

  const openAdd = () => {
    setEditingJob(null);
    setFormOpen(true);
  };

  const openEdit = (job: Job) => {
    setEditingJob(job);
    setFormOpen(true);
  };

  const handleSubmit = (input: JobInput) => {
    if (editingJob) {
      updateJob(editingJob.id, input);
      showToast(`${input.companyName} updated`);
    } else {
      addJob(input);
      showToast(`${input.companyName} added to the tracker`);
    }
    setFormOpen(false);
    setEditingJob(null);
  };

  const confirmDelete = () => {
    if (!deletingJob) return;
    deleteJob(deletingJob.id);
    showToast(`${deletingJob.companyName} deleted`, "info");
    setDeletingJob(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Job Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {jobs.length} job{jobs.length === 1 ? "" : "s"} tracked
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Job
        </button>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs yet"
          description="Add your first opportunity and start the competition."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add First Job
            </button>
          }
        />
      ) : (
        <>
          <JobFilters filters={filters} onChange={setFilters} />

          {visibleJobs.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No matching jobs"
              description="Try adjusting your search or clearing the filters."
            />
          ) : (
            <>
              <JobTable
                jobs={visibleJobs}
                onEdit={openEdit}
                onDelete={setDeletingJob}
              />
              <JobCardList
                jobs={visibleJobs}
                onEdit={openEdit}
                onDelete={setDeletingJob}
              />
            </>
          )}
        </>
      )}

      <JobForm
        open={formOpen}
        job={editingJob}
        onClose={() => {
          setFormOpen(false);
          setEditingJob(null);
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={deletingJob !== null}
        title="Delete this job?"
        message="This action cannot be undone."
        confirmLabel="Delete Job"
        onCancel={() => setDeletingJob(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<JobsSkeleton />}>
      <JobsPageInner />
    </Suspense>
  );
}

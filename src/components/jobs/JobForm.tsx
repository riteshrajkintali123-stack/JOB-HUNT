"use client";

import { useEffect, useState, type FormEvent } from "react";
import Modal from "@/components/ui/Modal";
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type Job,
  type PlayerId,
} from "@/types/job";
import type { JobInput } from "@/context/JobDuelContext";
import { useJobDuel } from "@/context/JobDuelContext";
import { isAppliedStatus } from "@/lib/calculations";

interface JobFormProps {
  open: boolean;
  /** Job being edited; null = create mode. */
  job: Job | null;
  onClose: () => void;
  onSubmit: (input: JobInput) => void;
}

interface FormState {
  companyName: string;
  jobRole: string;
  location: string;
  jobType: Job["jobType"];
  workMode: Job["workMode"];
  applyLink: string;
  datePosted: string;
  deadline: string;
  salary: string;
  notes: string;
  addedBy: PlayerId;
  player1Status: ApplicationStatus;
  player2Status: ApplicationStatus;
}

const EMPTY_FORM: FormState = {
  companyName: "",
  jobRole: "",
  location: "",
  jobType: "Full Time",
  workMode: "On-site",
  applyLink: "",
  datePosted: "",
  deadline: "",
  salary: "",
  notes: "",
  addedBy: "player1",
  player1Status: "Not Applied",
  player2Status: "Not Applied",
};

function jobToForm(job: Job): FormState {
  return {
    companyName: job.companyName,
    jobRole: job.jobRole,
    location: job.location,
    jobType: job.jobType,
    workMode: job.workMode,
    applyLink: job.applyLink,
    datePosted: job.datePosted ? job.datePosted.slice(0, 10) : "",
    deadline: job.deadline ? job.deadline.slice(0, 10) : "",
    salary: job.salary,
    notes: job.notes,
    addedBy: job.addedBy,
    player1Status: job.applications.player1.status,
    player2Status: job.applications.player2.status,
  };
}

/** Returns a normalized URL or null when invalid. Empty input is valid (no link). */
function normalizeUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-2 focus:outline-blue-500/40 dark:border-slate-600 dark:bg-slate-800 dark:text-white";
const labelClass =
  "mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300";

export default function JobForm({ open, job, onClose, onSubmit }: JobFormProps) {
  const { playerName } = useJobDuel();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Re-seed the form each time the modal opens.
  useEffect(() => {
    if (open) {
      setForm(job ? jobToForm(job) : EMPTY_FORM);
      setErrors({});
    }
  }, [open, job]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function buildApplication(
    player: PlayerId,
    status: ApplicationStatus
  ): { status: ApplicationStatus; appliedDate: string | null } {
    const existing = job?.applications[player];
    if (status === "Not Applied") return { status, appliedDate: null };
    if (isAppliedStatus(status) || status === "Withdrawn") {
      return {
        status,
        appliedDate: existing?.appliedDate ?? new Date().toISOString(),
      };
    }
    return { status, appliedDate: existing?.appliedDate ?? null };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!form.companyName.trim()) nextErrors.companyName = "Company name is required.";
    if (!form.jobRole.trim()) nextErrors.jobRole = "Job role is required.";

    const normalizedLink = normalizeUrl(form.applyLink);
    if (normalizedLink === null) nextErrors.applyLink = "Enter a valid URL (e.g. https://example.com/job).";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      companyName: form.companyName.trim(),
      jobRole: form.jobRole.trim(),
      location: form.location.trim(),
      jobType: form.jobType,
      workMode: form.workMode,
      applyLink: normalizedLink ?? "",
      datePosted: form.datePosted || null,
      deadline: form.deadline || null,
      salary: form.salary.trim(),
      notes: form.notes.trim(),
      addedBy: form.addedBy,
      applications: {
        player1: buildApplication("player1", form.player1Status),
        player2: buildApplication("player2", form.player2Status),
      },
    });
  }

  return (
    <Modal
      open={open}
      title={job ? "Edit Job" : "Add Job"}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Company Name */}
          <div>
            <label htmlFor="companyName" className={labelClass}>
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              id="companyName"
              type="text"
              value={form.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              className={inputClass}
              placeholder="e.g. Accenture"
              aria-invalid={!!errors.companyName}
              required
            />
            {errors.companyName && (
              <p role="alert" className="mt-1 text-xs text-red-600">{errors.companyName}</p>
            )}
          </div>

          {/* Job Role */}
          <div>
            <label htmlFor="jobRole" className={labelClass}>
              Job Role <span className="text-red-500">*</span>
            </label>
            <input
              id="jobRole"
              type="text"
              value={form.jobRole}
              onChange={(e) => set("jobRole", e.target.value)}
              className={inputClass}
              placeholder="e.g. Software Engineer"
              aria-invalid={!!errors.jobRole}
              required
            />
            {errors.jobRole && (
              <p role="alert" className="mt-1 text-xs text-red-600">{errors.jobRole}</p>
            )}
          </div>

          {/* Location */}
          <div>
            <label htmlFor="location" className={labelClass}>Location</label>
            <input
              id="location"
              type="text"
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              className={inputClass}
              placeholder="e.g. Bangalore, Remote"
            />
          </div>

          {/* Salary */}
          <div>
            <label htmlFor="salary" className={labelClass}>Salary / Package</label>
            <input
              id="salary"
              type="text"
              value={form.salary}
              onChange={(e) => set("salary", e.target.value)}
              className={inputClass}
              placeholder="e.g. 12 LPA"
            />
          </div>

          {/* Job Type */}
          <div>
            <label htmlFor="jobType" className={labelClass}>Job Type</label>
            <select
              id="jobType"
              value={form.jobType}
              onChange={(e) => set("jobType", e.target.value as Job["jobType"])}
              className={inputClass}
            >
              <option>Full Time</option>
              <option>Part Time</option>
              <option>Internship</option>
              <option>Contract</option>
              <option>Freelance</option>
            </select>
          </div>

          {/* Work Mode */}
          <div>
            <label htmlFor="workMode" className={labelClass}>Work Mode</label>
            <select
              id="workMode"
              value={form.workMode}
              onChange={(e) => set("workMode", e.target.value as Job["workMode"])}
              className={inputClass}
            >
              <option>On-site</option>
              <option>Remote</option>
              <option>Hybrid</option>
            </select>
          </div>

          {/* Date Posted */}
          <div>
            <label htmlFor="datePosted" className={labelClass}>Date Posted</label>
            <input
              id="datePosted"
              type="date"
              value={form.datePosted}
              onChange={(e) => set("datePosted", e.target.value)}
              className={inputClass}
            />
          </div>

          {/* Deadline */}
          <div>
            <label htmlFor="deadline" className={labelClass}>Application Deadline</label>
            <input
              id="deadline"
              type="date"
              value={form.deadline}
              onChange={(e) => set("deadline", e.target.value)}
              className={inputClass}
            />
          </div>

          {/* Apply Link */}
          <div className="sm:col-span-2">
            <label htmlFor="applyLink" className={labelClass}>Apply Link</label>
            <input
              id="applyLink"
              type="url"
              value={form.applyLink}
              onChange={(e) => set("applyLink", e.target.value)}
              className={inputClass}
              placeholder="https://careers.example.com/job/123"
              aria-invalid={!!errors.applyLink}
            />
            {errors.applyLink && (
              <p role="alert" className="mt-1 text-xs text-red-600">{errors.applyLink}</p>
            )}
          </div>

          {/* Notes */}
          <div className="sm:col-span-2">
            <label htmlFor="notes" className={labelClass}>Notes</label>
            <textarea
              id="notes"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              className={inputClass}
              placeholder="Any additional notes..."
              rows={2}
            />
          </div>

          {/* Added By */}
          <div className="sm:col-span-2">
            <label htmlFor="addedBy" className={labelClass}>Added By</label>
            <select
              id="addedBy"
              value={form.addedBy}
              onChange={(e) => set("addedBy", e.target.value as PlayerId)}
              className={inputClass}
            >
              <option value="player1">{playerName("player1")}</option>
              <option value="player2">{playerName("player2")}</option>
            </select>
          </div>

          {/* Player statuses */}
          <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="player1Status" className={labelClass}>
                {playerName("player1")} Status
              </label>
              <select
                id="player1Status"
                value={form.player1Status}
                onChange={(e) => set("player1Status", e.target.value as ApplicationStatus)}
                className={inputClass}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="player2Status" className={labelClass}>
                {playerName("player2")} Status
              </label>
              <select
                id="player2Status"
                value={form.player2Status}
                onChange={(e) => set("player2Status", e.target.value as ApplicationStatus)}
                className={inputClass}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-2 focus:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-2 focus:outline-offset-2 focus:outline-blue-500"
          >
            {job ? "Save Changes" : "Add Job"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

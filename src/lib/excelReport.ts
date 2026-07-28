import * as XLSX from "xlsx";
import type { Job, PlayerId } from "@/types/job";
import { APPLICATION_STATUSES } from "@/types/job";
import type { Activity } from "@/types/activity";
import type { Settings } from "@/types/settings";
import {
  PLAYER_IDS,
  getApplicationCount,
  getLeader,
  getPlayerScore,
  getStatusCount,
  getTotalJobs,
  getWeeklyApplications,
} from "./calculations";
import { parseDate, todayKey } from "./dates";

/** Human-readable date (e.g. "28 Jul 2026") or empty string. */
function fmtDate(value: string | null | undefined): string {
  const date = parseDate(value ?? null);
  if (!date) return "";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Human-readable date + time for activity entries. */
function fmtDateTime(value: string): string {
  const date = parseDate(value);
  if (!date) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const ACTIVITY_LABELS: Record<Activity["type"], string> = {
  job_added: "Job Added",
  job_edited: "Job Edited",
  job_deleted: "Job Deleted",
  status_changed: "Status Changed",
};

function buildSummarySheet(jobs: Job[], settings: Settings): XLSX.WorkSheet {
  const name = (p: PlayerId) => settings.playerNames[p];
  const { leader, margin } = getLeader(jobs);
  const leaderLine = leader
    ? `${name(leader)} leads by ${margin} point${margin === 1 ? "" : "s"}`
    : "It's a tie";

  const rows: (string | number)[][] = [
    ["JobDuel Report"],
    ["Generated", fmtDateTime(new Date().toISOString())],
    [],
    ["Total Jobs Tracked", getTotalJobs(jobs)],
    ["Current Standing", leaderLine],
    [],
    ["Metric", name("player1"), name("player2")],
    ["Score", getPlayerScore(jobs, "player1"), getPlayerScore(jobs, "player2")],
    [
      "Total Applications",
      getApplicationCount(jobs, "player1"),
      getApplicationCount(jobs, "player2"),
    ],
    [
      "Applications This Week",
      getWeeklyApplications(jobs, "player1"),
      getWeeklyApplications(jobs, "player2"),
    ],
    ...APPLICATION_STATUSES.map((status) => [
      status,
      getStatusCount(jobs, "player1", status),
      getStatusCount(jobs, "player2", status),
    ]),
    [],
    ["Weekly Target (per player)", settings.weeklyTarget],
  ];

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!cols"] = [{ wch: 26 }, { wch: 16 }, { wch: 16 }];
  return sheet;
}

function buildJobsSheet(jobs: Job[], settings: Settings): XLSX.WorkSheet {
  const name = (p: PlayerId) => settings.playerNames[p];
  const rows = jobs.map((job) => {
    const row: Record<string, string> = {
      Company: job.companyName,
      "Job Role": job.jobRole,
      Location: job.location,
      "Job Type": job.jobType,
      "Work Mode": job.workMode,
      Salary: job.salary,
      "Date Posted": fmtDate(job.datePosted),
      Deadline: fmtDate(job.deadline),
      "Added By": name(job.addedBy),
      "Date Added": fmtDate(job.dateAdded),
    };
    for (const player of PLAYER_IDS) {
      const app = job.applications[player];
      row[`${name(player)} Status`] = app.status;
      row[`${name(player)} Applied On`] = fmtDate(app.appliedDate);
    }
    row["Apply Link"] = job.applyLink;
    row.Notes = job.notes;
    return row;
  });

  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet["!cols"] = [
    { wch: 22 }, // Company
    { wch: 26 }, // Job Role
    { wch: 18 }, // Location
    { wch: 12 }, // Job Type
    { wch: 10 }, // Work Mode
    { wch: 14 }, // Salary
    { wch: 12 }, // Date Posted
    { wch: 12 }, // Deadline
    { wch: 12 }, // Added By
    { wch: 12 }, // Date Added
    { wch: 16 }, // P1 Status
    { wch: 16 }, // P1 Applied On
    { wch: 16 }, // P2 Status
    { wch: 16 }, // P2 Applied On
    { wch: 40 }, // Apply Link
    { wch: 40 }, // Notes
  ];
  return sheet;
}

function buildActivitySheet(
  activity: Activity[],
  settings: Settings
): XLSX.WorkSheet {
  const rows = activity.map((entry) => ({
    When: fmtDateTime(entry.timestamp),
    Player: settings.playerNames[entry.player],
    Action: ACTIVITY_LABELS[entry.type],
    Company: entry.companyName,
    "Job Role": entry.jobRole,
    "New Status": entry.status ?? "",
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet["!cols"] = [
    { wch: 20 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 26 },
    { wch: 14 },
  ];
  return sheet;
}

/** Builds and downloads `jobduel-report-YYYY-MM-DD.xlsx` with Summary, Jobs, and Activity sheets. */
export function downloadExcelReport(
  jobs: Job[],
  activity: Activity[],
  settings: Settings
): void {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, buildSummarySheet(jobs, settings), "Summary");
  XLSX.utils.book_append_sheet(workbook, buildJobsSheet(jobs, settings), "Jobs");
  XLSX.utils.book_append_sheet(
    workbook,
    buildActivitySheet(activity, settings),
    "Activity"
  );
  XLSX.writeFile(workbook, `jobduel-report-${todayKey()}.xlsx`);
}

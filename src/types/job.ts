export const APPLICATION_STATUSES = [
  "Not Applied",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const JOB_TYPES = [
  "Full Time",
  "Internship",
  "Contract",
  "Part Time",
] as const;

export type JobType = (typeof JOB_TYPES)[number];

export const WORK_MODES = ["On-site", "Hybrid", "Remote"] as const;

export type WorkMode = (typeof WORK_MODES)[number];

/** Which player a job was added by. */
export type PlayerId = "player1" | "player2";

export interface PlayerApplication {
  status: ApplicationStatus;
  /** ISO date string of when the player applied (set when status leaves "Not Applied"). */
  appliedDate: string | null;
}

export interface Job {
  id: string;
  companyName: string;
  jobRole: string;
  location: string;
  jobType: JobType;
  workMode: WorkMode;
  applyLink: string;
  datePosted: string | null;
  deadline: string | null;
  salary: string;
  notes: string;
  addedBy: PlayerId;
  dateAdded: string;
  applications: Record<PlayerId, PlayerApplication>;
}

/** Statuses that count as a submitted application. */
export const APPLIED_STATUSES: ApplicationStatus[] = [
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];

/** Points awarded per status for the competition score. */
export const STATUS_POINTS: Record<ApplicationStatus, number> = {
  "Not Applied": 0,
  Applied: 1,
  Assessment: 3,
  Interview: 5,
  Offer: 10,
  Rejected: 1,
  Withdrawn: 0,
};

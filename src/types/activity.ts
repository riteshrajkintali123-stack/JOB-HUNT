import type { ApplicationStatus, PlayerId } from "./job";

export type ActivityType =
  | "job_added"
  | "job_edited"
  | "job_deleted"
  | "status_changed";

export interface Activity {
  id: string;
  /** Job this activity belongs to. Older saved entries may not have this. */
  jobId?: string;
  type: ActivityType;
  /** Player who performed the action (for status changes, whose status changed). */
  player: PlayerId;
  companyName: string;
  jobRole: string;
  /** New status for status_changed entries. */
  status?: ApplicationStatus;
  timestamp: string;
}

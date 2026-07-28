import type { ApplicationStatus, PlayerId } from "./job";

export type ActivityType =
  | "job_added"
  | "job_edited"
  | "job_deleted"
  | "status_changed";

export interface Activity {
  id: string;
  type: ActivityType;
  /** Player who performed the action (for status changes, whose status changed). */
  player: PlayerId;
  companyName: string;
  jobRole: string;
  /** New status for status_changed entries. */
  status?: ApplicationStatus;
  timestamp: string;
}

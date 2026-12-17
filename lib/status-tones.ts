import type { ApplicationStatus } from "@/lib/constants";

export const STATUS_TONE: Record<ApplicationStatus, "neutral" | "green" | "lavender" | "amber" | "blue" | "red" | "lime"> = {
  draft: "neutral",
  submitted: "blue",
  under_review: "lavender",
  revision_requested: "amber",
  expert_evaluation: "lavender",
  approved: "green",
  rejected: "red",
  withdrawn: "neutral",
};

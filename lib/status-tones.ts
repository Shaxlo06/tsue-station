import type { ApplicationStatus } from "@/lib/constants";

export const STATUS_TONE: Record<ApplicationStatus, "neutral" | "brand" | "lavender" | "amber" | "blue" | "red" | "accent"> = {
  draft: "neutral",
  submitted: "blue",
  under_review: "lavender",
  revision_requested: "amber",
  expert_evaluation: "lavender",
  approved: "brand",
  rejected: "red",
  withdrawn: "neutral",
};

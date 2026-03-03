// Local type definitions replacing @prisma/client enums
// These match the database enum values used across the campus-partner module

export type CampusPlan = "SPARK" | "RISE" | "EXCEL" | "GLOBAL"

export type BenefitType =
  | "PRIME_MEMBERSHIPS"
  | "ACADEMIC_EVENTS"
  | "CONFERENCE_DISCOUNTS"
  | "IFDP_SEATS"
  | "PLAGIARISM_CHECKS"
  | "RESUME_BUILDER_ACCOUNTS"
  | "OBE_WORKSHOPS"
  | "SCHOLARSHIPS"
  | "CO_HOST_OPPORTUNITIES"
  | "PAPER_SUBMISSIONS"

export type PricingZone = "INDIA" | "SAARC" | "INTERNATIONAL"

export type InvitationRole = "ADMIN" | "COORDINATOR" | "VIEWER"

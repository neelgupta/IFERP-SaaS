// Local type definitions replacing @prisma/client enums

export type CampusPlan = "SPARK" | "RISE" | "EXCEL" | "GLOBAL"
export type BenefitType = "PRIME_MEMBERSHIPS" | "ACADEMIC_EVENTS" | "CONFERENCE_DISCOUNTS" | "IFDP_SEATS" | "PLAGIARISM_CHECKS" | "RESUME_BUILDER_ACCOUNTS" | "OBE_WORKSHOPS" | "SCHOLARSHIPS" | "CO_HOST_OPPORTUNITIES"
export type PricingZone = "ZONE_1" | "ZONE_2" | "ZONE_3"
export type SubscriptionPlan = "free" | "starter" | "professional" | "enterprise"
export type UserRole = "student" | "faculty" | "admin" | "super_admin"
export type InvitationRole = "member" | "moderator" | "admin"
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded"
export type SubmissionStatus = "draft" | "submitted" | "reviewed" | "accepted" | "rejected"
export type ReviewStatus = "pending" | "assigned" | "in_progress" | "completed"
export type ConferenceStatus = "draft" | "published" | "active" | "archived"
export type CertificateStatus = "pending" | "issued" | "revoked"
export type OrganizationPlan = "free" | "starter" | "professional" | "enterprise"

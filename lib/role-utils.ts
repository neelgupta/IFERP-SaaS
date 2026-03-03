/**
 * Centralized role mapping utilities
 *
 * Database stores: EVENT_MANAGER
 * UI displays: Event Ops
 */

// Map database role to display label
export const ROLE_DISPLAY_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  EVENT_MANAGER: "Event Ops",
  EVENT_OPS: "Event Ops", // Alias for consistency
  EDITORIAL: "Editorial",
  AUTHOR: "Author",
  REVIEWER: "Reviewer",
  SALES_TEAM: "Sales",
  SUPER_ADMIN: "Super Admin",
}

// Get display label for a role
export function getRoleDisplayLabel(role: string | null | undefined): string {
  if (!role) return "User"
  const upperRole = role.toUpperCase()
  return ROLE_DISPLAY_LABELS[upperRole] || role
}

// Check if role is Event Ops (handles both DB and UI values)
export function isEventOpsRole(role: string | null | undefined): boolean {
  if (!role) return false
  const upperRole = role.toUpperCase()
  return upperRole === "EVENT_MANAGER" || upperRole === "EVENT_OPS"
}

// Normalize role for database operations (convert UI value to DB value)
export function normalizeRoleForDB(role: string): string {
  if (role.toUpperCase() === "EVENT_OPS") {
    return "EVENT_MANAGER"
  }
  return role
}

// Get role access description for emails
export function getRoleAccessInfo(role: string): { title: string; items: string[] } {
  const upperRole = role?.toUpperCase() || "AUTHOR"

  switch (upperRole) {
    case "ADMIN":
      return {
        title: "Administrator Access",
        items: [
          "Full conference management",
          "User and role management",
          "System configuration",
          "Analytics and reporting",
        ],
      }
    case "REVIEWER":
      return {
        title: "Reviewer Access",
        items: ["Review assigned papers", "Submit review feedback", "Track review deadlines", "Reviewer dashboard"],
      }
    case "EDITORIAL":
      return {
        title: "Editorial Team Access",
        items: [
          "Manage submissions workflow",
          "Assign reviewers to papers",
          "Editorial decisions",
          "Publication management",
        ],
      }
    case "EVENT_MANAGER":
    case "EVENT_OPS":
      return {
        title: "Event Operations Access",
        items: ["Conference management", "Session scheduling", "Attendee check-in (QR Scanner)", "Event analytics"],
      }
    case "SALES_TEAM":
      return {
        title: "Sales Team Access",
        items: [
          "Messaging App - Send and manage messages",
          "Newsletter campaigns",
          "Contact management",
          "Sales dashboard",
        ],
      }
    case "AUTHOR":
    default:
      return {
        title: "Author Access",
        items: ["Submit research papers", "Track submission status", "Conference registration", "Author dashboard"],
      }
  }
}

// Get full role display name for emails
export function getRoleFullDisplayName(role: string): string {
  const upperRole = role?.toUpperCase() || "AUTHOR"

  switch (upperRole) {
    case "ADMIN":
      return "Administrator"
    case "REVIEWER":
      return "Reviewer"
    case "EDITORIAL":
      return "Editorial Team"
    case "EVENT_MANAGER":
    case "EVENT_OPS":
      return "Event Ops"
    case "SALES_TEAM":
      return "Sales Team"
    case "AUTHOR":
      return "Author"
    default:
      return role || "User"
  }
}

export function getProfileSectionsForRole(role: string): string[] {
  const upperRole = role?.toUpperCase() || "AUTHOR"

  // Common sections for all roles
  const commonSections = ["personal"]

  switch (upperRole) {
    case "SUPER_ADMIN":
    case "SUPERADMIN":
      return [...commonSections, "organization", "admin-access", "security"]
    case "ADMIN":
      return [...commonSections, "organization", "admin-access", "security"]
    case "EVENT_MANAGER":
    case "EVENT_OPS":
      return [...commonSections, "work", "event-ops", "security"]
    case "EDITORIAL":
      return [...commonSections, "professional", "academic", "editorial", "security"]
    case "REVIEWER":
      return [...commonSections, "professional", "academic", "reviewer", "security"]
    case "SALES_TEAM":
    case "SALES":
      return [...commonSections, "work", "sales", "security"]
    case "AUTHOR":
    default:
      // Authors only need 2 tabs: Personal Info (contains all profile data) and Security
      // Professional, Academic, Research tabs removed - content consolidated in AuthorProfileSection
      return [...commonSections, "security"]
  }
}

export function hasAcademicProfile(role: string): boolean {
  const upperRole = role?.toUpperCase() || "AUTHOR"
  return ["AUTHOR", "REVIEWER", "EDITORIAL"].includes(upperRole)
}

export function hasWorkProfile(role: string): boolean {
  const upperRole = role?.toUpperCase() || "AUTHOR"
  return ["EVENT_MANAGER", "EVENT_OPS", "SALES_TEAM", "SALES", "ADMIN", "SUPER_ADMIN", "SUPERADMIN"].includes(upperRole)
}

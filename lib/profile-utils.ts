// Define UserRole locally to avoid Prisma import
export type UserRole = "AUTHOR" | "REVIEWER" | "EDITORIAL" | "ADMIN" | "EVENT_OPS"

export type ProfileField = {
  key: string
  label: string
  weight: number
  required: boolean
  roles: UserRole[] // Which roles require this field
}

// Define fields with role requirements
export const PROFILE_FIELDS: ProfileField[] = [
  // Shared fields (required for all roles)
  { key: "firstName", label: "First Name", weight: 15, required: true, roles: [] },
  { key: "lastName", label: "Last Name", weight: 15, required: true, roles: [] },
  { key: "email", label: "Email", weight: 0, required: true, roles: [] }, // Auto-filled, no weight

  // Shared but role-specific requirements
  { key: "phone", label: "Phone Number", weight: 10, required: true, roles: ["EVENT_OPS"] },
  { key: "country", label: "Country", weight: 10, required: true, roles: ["AUTHOR"] },

  // Author-specific fields
  { key: "affiliation", label: "Affiliation", weight: 15, required: true, roles: ["AUTHOR"] },
  { key: "department", label: "Department", weight: 5, required: false, roles: ["AUTHOR"] },
  { key: "position", label: "Position", weight: 5, required: false, roles: ["AUTHOR"] },
  { key: "researchInterests", label: "Research Interests", weight: 5, required: true, roles: ["AUTHOR"] },
  { key: "orcidId", label: "ORCID", weight: 5, required: false, roles: ["AUTHOR"] },
  { key: "bio", label: "Bio", weight: 5, required: false, roles: ["AUTHOR"] },

  // Reviewer-specific fields
  { key: "expertise", label: "Expertise Areas", weight: 20, required: true, roles: ["REVIEWER"] },
  { key: "availability", label: "Availability Status", weight: 10, required: true, roles: ["REVIEWER"] },
  { key: "languages", label: "Review Languages", weight: 5, required: false, roles: ["REVIEWER"] },
  { key: "maxAssignments", label: "Max Concurrent Reviews", weight: 5, required: true, roles: ["REVIEWER"] },
  { key: "isAvailable", label: "Is Available", weight: 5, required: false, roles: ["REVIEWER"] },

  // Event Ops-specific fields
  { key: "organization", label: "Organization", weight: 15, required: true, roles: ["EVENT_OPS"] },
  { key: "emergencyContact", label: "Emergency Contact", weight: 10, required: true, roles: ["EVENT_OPS"] },
  { key: "emExperience", label: "Event Management Experience", weight: 5, required: false, roles: ["EVENT_OPS"] },

  // Editorial-specific fields
  { key: "editorialExpertise", label: "Editorial Expertise", weight: 15, required: true, roles: ["EDITORIAL"] },
  { key: "assignedConferences", label: "Assigned Conferences", weight: 0, required: false, roles: ["EDITORIAL"] }, // Auto-assigned

  // Admin-specific fields
  { key: "twoFactorEnabled", label: "Two-Factor Authentication", weight: 20, required: true, roles: ["ADMIN"] },
]

export type UserProfileData = {
  // Shared
  firstName?: string
  lastName?: string
  email: string
  phone?: string
  country?: string
  avatarUrl?: string
  role: UserRole

  // Author profile
  authorProfile?: {
    affiliation?: string
    department?: string
    position?: string
    researchInterests?: string[]
    orcidId?: string
    googleScholarUrl?: string
    bio?: string
  }

  // Reviewer profile
  reviewerProfile?: {
    expertise?: string[]
    availability?: string
    languages?: string[]
    maxAssignments?: number
    isAvailable?: boolean
  }

  // Event Ops profile
  eventManagerProfile?: {
    organization?: string
    position?: string
    experience?: string
    emergencyContact?: string
  }

  // Editorial profile
  editorialProfile?: {
    editorialRole?: string
    assignedConferences?: string[]
    expertiseAreas?: string[]
  }

  // Admin profile
  adminProfile?: {
    twoFactorEnabled?: boolean
    permissionsLevel?: string
  }
}

export function calculateProfileCompletion(userData: UserProfileData): {
  percentage: number
  missingRequired: string[]
  totalFields: number
  completedFields: number
} {
  let totalWeight = 0
  let completedWeight = 0
  const missingRequired: string[] = []

  PROFILE_FIELDS.forEach((field) => {
    const isRelevant =
      field.roles.length === 0 || // Shared field
      field.roles.includes(userData.role)

    if (!isRelevant) return

    totalWeight += field.weight

    // Get field value based on where it's stored
    let value: any = undefined

    if (["firstName", "lastName", "email", "phone", "country", "avatarUrl"].includes(field.key)) {
      value = userData[field.key as keyof UserProfileData]
    } else if (
      field.key.startsWith("author") ||
      ["affiliation", "department", "position", "researchInterests", "orcidId", "bio"].includes(field.key)
    ) {
      const authorKey = field.key === "affiliation" ? "affiliation" : field.key
      value = userData.authorProfile?.[authorKey as keyof typeof userData.authorProfile]
    } else if (["expertise", "availability", "languages", "maxAssignments", "isAvailable"].includes(field.key)) {
      value = userData.reviewerProfile?.[field.key as keyof typeof userData.reviewerProfile]
    } else if (field.key.startsWith("em") || ["organization", "experience", "emergencyContact"].includes(field.key)) {
      const emKey =
        field.key === "emExperience"
          ? "experience"
          : field.key === "emergencyContact"
            ? "emergencyContact"
            : "organization"
      value = userData.eventManagerProfile?.[emKey as keyof typeof userData.eventManagerProfile]
    } else if (field.key.startsWith("editorial") || ["assignedConferences", "editorialExpertise"].includes(field.key)) {
      const editKey = field.key === "editorialExpertise" ? "expertiseAreas" : field.key
      value = userData.editorialProfile?.[editKey as keyof typeof userData.editorialProfile]
    } else if (field.key === "twoFactorEnabled") {
      value = userData.adminProfile?.twoFactorEnabled
    }

    // Check if field is filled
    const isFilled =
      value !== undefined && value !== null && (Array.isArray(value) ? value.length > 0 : String(value).trim() !== "")

    if (isFilled) {
      completedWeight += field.weight
    } else if (field.required) {
      missingRequired.push(field.label)
    }
  })

  const percentage = totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0

  return {
    percentage,
    missingRequired,
    totalFields: totalWeight,
    completedFields: completedWeight,
  }
}

export function getRequiredFieldsForRole(role: UserRole): ProfileField[] {
  return PROFILE_FIELDS.filter((field) => {
    if (!field.required) return false
    if (field.roles.length === 0) return true // Shared required field
    return field.roles.includes(role)
  })
}

export function canPerformAction(
  userData: UserProfileData,
  action: string,
): {
  allowed: boolean
  reason?: string
  missingFields?: string[]
} {
  const { missingRequired } = calculateProfileCompletion(userData)

  switch (action) {
    case "SUBMIT_PAPER":
      if (userData.role !== "AUTHOR") {
        return { allowed: false, reason: "You need the AUTHOR role to submit papers" }
      }
      const authorRequired = ["First Name", "Last Name", "Affiliation", "Country", "Research Interests"]
      const authorMissing = missingRequired.filter((f) => authorRequired.includes(f))
      if (authorMissing.length > 0) {
        return {
          allowed: false,
          reason: "Complete your author profile to submit papers",
          missingFields: authorMissing,
        }
      }
      return { allowed: true }

    case "ACCEPT_REVIEW":
      if (userData.role !== "REVIEWER") {
        return { allowed: false, reason: "You need the REVIEWER role to accept review invitations" }
      }
      const reviewerRequired = ["Expertise Areas", "Availability Status", "Max Concurrent Reviews"]
      const reviewerMissing = missingRequired.filter((f) => reviewerRequired.includes(f))
      if (reviewerMissing.length > 0) {
        return {
          allowed: false,
          reason: "Complete your reviewer profile to accept reviews",
          missingFields: reviewerMissing,
        }
      }
      return { allowed: true }

    case "CREATE_CONFERENCE":
      if (userData.role !== "EVENT_OPS") {
        return { allowed: false, reason: "You need the EVENT_OPS role to create conferences" }
      }
      const emRequired = ["Organization", "Phone Number", "Emergency Contact"]
      const emMissing = missingRequired.filter((f) => emRequired.includes(f))
      if (emMissing.length > 0) {
        return {
          allowed: false,
          reason: "Complete your event ops profile to create conferences",
          missingFields: emMissing,
        }
      }
      return { allowed: true }

    case "MAKE_DECISION":
      if (userData.role !== "EDITORIAL") {
        return { allowed: false, reason: "You need the EDITORIAL role to make decisions" }
      }
      const editorialRequired = ["Editorial Expertise"]
      const editorialMissing = missingRequired.filter((f) => editorialRequired.includes(f))
      if (editorialMissing.length > 0) {
        return {
          allowed: false,
          reason: "Complete your editorial profile to make decisions",
          missingFields: editorialMissing,
        }
      }
      return { allowed: true }

    case "ACCESS_ADMIN":
      if (userData.role !== "ADMIN") {
        return { allowed: false, reason: "You need the ADMIN role to access admin panel" }
      }
      const adminRequired = ["Two-Factor Authentication"]
      const adminMissing = missingRequired.filter((f) => adminRequired.includes(f))
      if (adminMissing.length > 0) {
        return {
          allowed: false,
          reason: "Enable two-factor authentication to access admin panel",
          missingFields: adminMissing,
        }
      }
      return { allowed: true }

    default:
      return { allowed: true }
  }
}

export function getProfileTabsForRole(role: UserRole): string[] {
  const tabs = ["personal"] // Always show personal info

  switch (role) {
    case "ADMIN":
      tabs.push("security")
      break
    case "EVENT_OPS":
      tabs.push("professional", "event-management")
      break
    case "EDITORIAL":
      tabs.push("professional", "editorial-settings")
      break
    case "AUTHOR":
      tabs.push("professional", "academic", "research")
      break
    case "REVIEWER":
      tabs.push("professional", "reviewer-settings")
      break
  }

  return tabs
}

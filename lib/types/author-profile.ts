// Types for Author Progressive Profile Completion

export type UserType = "STUDENT" | "PROFESSIONAL"
export type CourseStatus = "PURSUING" | "COMPLETED"

export interface AdditionalDegree {
  id: string
  course: string
  university: string
  institution: string
  status: CourseStatus
  year: number
}

export interface WorkExperience {
  id: string
  organization: string
  designation: string
  fromYear: number
  toYear?: number
  isCurrent: boolean
  description?: string
}

export interface AuthorProfileData {
  // Personal Info (from User table)
  salutation: string
  firstName: string
  lastName: string
  email: string
  country: string
  phone: string
  phoneCountryCode: string
  whatsappNumber?: string
  whatsappCountryCode?: string
  sameWhatsappAsPhone: boolean
  userType?: UserType

  // Student fields (from AuthorProfile table)
  course?: string
  department?: string
  university?: string
  institution?: string
  courseStatus?: CourseStatus
  expectedCompletionYear?: number
  completionYear?: number
  additionalDegrees?: AdditionalDegree[]

  // Professional fields (from AuthorProfile table)
  totalYearsExperience?: number
  currentOrganization?: string
  currentDepartment?: string
  designation?: string
  workCountry?: string
  workState?: string
  currentJobExperience?: number
  workHistory?: WorkExperience[]

  // Research (from AuthorProfile table)
  researchAreas?: string[]

  // Academic Profiles
  orcid?: string
  googleScholarUrl?: string
}

// Profile completion field configuration
export interface ProfileField {
  key: keyof AuthorProfileData
  label: string
  weight: number
  required: boolean
  section: "personal" | "education" | "professional" | "research"
  userTypeFilter?: UserType // Only show for specific user type
}

// Author profile completion fields with weights
export const AUTHOR_PROFILE_FIELDS: ProfileField[] = [
  // Personal Info - Common (50% total)
  { key: "salutation", label: "Salutation", weight: 5, required: true, section: "personal" },
  { key: "firstName", label: "First Name", weight: 10, required: true, section: "personal" },
  { key: "lastName", label: "Last Name", weight: 10, required: true, section: "personal" },
  { key: "country", label: "Country", weight: 10, required: true, section: "personal" },
  { key: "phone", label: "Phone Number", weight: 10, required: true, section: "personal" },
  { key: "userType", label: "User Type", weight: 5, required: true, section: "personal" },

  // Student fields (50% if student)
  { key: "course", label: "Course", weight: 8, required: true, section: "education", userTypeFilter: "STUDENT" },
  { key: "university", label: "University", weight: 8, required: true, section: "education", userTypeFilter: "STUDENT" },
  { key: "institution", label: "Institution", weight: 7, required: true, section: "education", userTypeFilter: "STUDENT" },
  { key: "courseStatus", label: "Course Status", weight: 7, required: true, section: "education", userTypeFilter: "STUDENT" },
  { key: "researchAreas", label: "Research Area", weight: 10, required: true, section: "research", userTypeFilter: "STUDENT" },

  // Professional fields (50% if professional)
  { key: "totalYearsExperience", label: "Total Experience", weight: 5, required: true, section: "professional", userTypeFilter: "PROFESSIONAL" },
  { key: "currentOrganization", label: "Organization", weight: 10, required: true, section: "professional", userTypeFilter: "PROFESSIONAL" },
  { key: "designation", label: "Designation", weight: 8, required: true, section: "professional", userTypeFilter: "PROFESSIONAL" },
  { key: "workCountry", label: "Work Country", weight: 5, required: true, section: "professional", userTypeFilter: "PROFESSIONAL" },
  { key: "workState", label: "Work State", weight: 2, required: true, section: "professional", userTypeFilter: "PROFESSIONAL" },
  { key: "currentJobExperience", label: "Current Job Experience", weight: 5, required: true, section: "professional", userTypeFilter: "PROFESSIONAL" },
  { key: "researchAreas", label: "Research Area", weight: 5, required: true, section: "research", userTypeFilter: "PROFESSIONAL" },
]

// Calculate author profile completion
export function calculateAuthorProfileCompletion(data: Partial<AuthorProfileData>): number {
  const userType = data.userType

  // Filter fields based on user type
  const applicableFields = AUTHOR_PROFILE_FIELDS.filter((field) => {
    if (!field.userTypeFilter) return true
    if (!userType) return false
    return field.userTypeFilter === userType
  })

  let completed = 0
  let total = 0

  applicableFields.forEach((field) => {
    total += field.weight
    const value = data[field.key]

    if (field.key === "researchAreas") {
      if (Array.isArray(value) && value.length > 0) {
        completed += field.weight
      }
    } else if (value !== undefined && value !== null && String(value).trim() !== "") {
      completed += field.weight
    }
  })

  return total > 0 ? Math.round((completed / total) * 100) : 0
}

// Get missing required fields for author
export function getAuthorMissingRequiredFields(data: Partial<AuthorProfileData>): string[] {
  const userType = data.userType

  return AUTHOR_PROFILE_FIELDS.filter((field) => {
    if (!field.required) return false
    if (field.userTypeFilter && field.userTypeFilter !== userType) return false

    const value = data[field.key]
    if (field.key === "researchAreas") {
      return !Array.isArray(value) || value.length === 0
    }
    return !value || String(value).trim() === ""
  }).map((field) => field.label)
}

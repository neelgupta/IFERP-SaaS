/**
 * Author Profile Validation Schemas
 * Comprehensive validation for profile data using Zod
 */

import { z } from "zod"

// Regex patterns
const PHONE_REGEX = /^\d{4,15}$/ // 4-15 digits only
const ORCID_REGEX = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/ // Format: 0000-0000-0000-000X
const GOOGLE_SCHOLAR_REGEX = /^https?:\/\/scholar\.google\.(com|co\.[a-z]{2}|[a-z]{2})\/citations\?/

// Character limits
export const CHAR_LIMITS = {
  firstName: { min: 1, max: 50 },
  lastName: { min: 1, max: 50 },
  phone: { min: 4, max: 15 },
  salutation: { max: 10 },
  course: { max: 100 },
  department: { max: 100 },
  university: { max: 200 },
  institution: { max: 200 },
  organization: { max: 200 },
  designation: { max: 100 },
  state: { max: 100 },
  orcid: { exact: 19 }, // 0000-0000-0000-0000
  googleScholarUrl: { max: 500 },
  researchArea: { max: 100 },
}

// Custom error messages
const errorMessages = {
  required: (field: string) => `${field} is required`,
  minLength: (field: string, min: number) => `${field} must be at least ${min} character(s)`,
  maxLength: (field: string, max: number) => `${field} must be at most ${max} characters`,
  invalidFormat: (field: string) => `Invalid ${field} format`,
  invalidPhone: "Phone number must contain only digits (4-15 characters)",
  invalidOrcid: "ORCID must be in format: 0000-0000-0000-000X",
  invalidGoogleScholar: "Must be a valid Google Scholar profile URL",
  invalidYear: "Invalid year",
  yearRange: (min: number, max: number) => `Year must be between ${min} and ${max}`,
}

// Salutation schema
export const salutationSchema = z
  .enum(["Mr.", "Mrs.", "Ms.", "Dr.", "Prof.", ""])
  .optional()

// User type schema - allow empty string for partial saves
export const userTypeSchema = z
  .union([
    z.enum(["STUDENT", "PROFESSIONAL"]),
    z.literal(""),
    z.null(),
    z.undefined(),
  ])
  .transform((val) => (val === "" ? null : val))

// Course status schema
export const courseStatusSchema = z.enum(["PURSUING", "COMPLETED"]).nullable().optional()

// Phone number validation (digits only)
export const phoneSchema = z
  .string()
  .regex(PHONE_REGEX, errorMessages.invalidPhone)
  .max(CHAR_LIMITS.phone.max)
  .optional()
  .or(z.literal(""))

// Phone country code validation
export const phoneCountryCodeSchema = z
  .string()
  .regex(/^\+\d{1,4}$/, "Invalid country code format")
  .optional()
  .or(z.literal(""))

// ORCID validation
export const orcidSchema = z
  .string()
  .regex(ORCID_REGEX, errorMessages.invalidOrcid)
  .optional()
  .or(z.literal(""))

// Google Scholar URL validation
export const googleScholarUrlSchema = z
  .string()
  .refine(
    (val) => !val || val === "" || GOOGLE_SCHOLAR_REGEX.test(val),
    errorMessages.invalidGoogleScholar
  )
  .optional()
  .or(z.literal(""))

// Year validation (reasonable range)
const currentYear = new Date().getFullYear()
export const yearSchema = z
  .number()
  .int()
  .min(1950, errorMessages.yearRange(1950, currentYear + 10))
  .max(currentYear + 10, errorMessages.yearRange(1950, currentYear + 10))
  .nullable()
  .optional()

// Work experience schema
export const workExperienceSchema = z.object({
  id: z.string(),
  organization: z.string().max(CHAR_LIMITS.organization.max),
  designation: z.string().max(CHAR_LIMITS.designation.max),
  fromYear: z.number().int().min(1950).max(currentYear),
  toYear: z.number().int().min(1950).max(currentYear).optional(),
  isCurrent: z.boolean(),
  description: z.string().max(500).optional(),
})

// Education entry schema
export const educationEntrySchema = z.object({
  id: z.string(),
  course: z.string().max(CHAR_LIMITS.course.max),
  department: z.string().max(CHAR_LIMITS.department.max).optional(),
  university: z.string().max(CHAR_LIMITS.university.max),
  institution: z.string().max(CHAR_LIMITS.institution.max),
  status: courseStatusSchema,
  expectedCompletionYear: yearSchema,
  completionYear: yearSchema,
  isPrimary: z.boolean().optional(),
})

// Research area schema
export const researchAreaSchema = z
  .string()
  .min(1)
  .max(CHAR_LIMITS.researchArea.max)

// Main author profile validation schema
// Note: This schema allows partial saves - fields are optional but validated when provided
export const authorProfileSchema = z.object({
  // Personal Info - allow empty for partial saves
  salutation: salutationSchema,
  firstName: z
    .string()
    .max(CHAR_LIMITS.firstName.max, errorMessages.maxLength("First name", CHAR_LIMITS.firstName.max))
    .optional()
    .or(z.literal("")),
  lastName: z
    .string()
    .max(CHAR_LIMITS.lastName.max, errorMessages.maxLength("Last name", CHAR_LIMITS.lastName.max))
    .optional()
    .or(z.literal("")),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
  phone: phoneSchema,
  phoneCountryCode: phoneCountryCodeSchema,
  whatsappNumber: phoneSchema,
  whatsappCountryCode: phoneCountryCodeSchema,
  sameWhatsappAsPhone: z.boolean().optional(),
  userType: userTypeSchema,
  affiliation: z.string().max(200).optional(),

  // Student fields
  course: z.string().max(CHAR_LIMITS.course.max).optional().or(z.literal("")),
  department: z.string().max(CHAR_LIMITS.department.max).optional().or(z.literal("")),
  university: z.string().max(CHAR_LIMITS.university.max).optional().or(z.literal("")),
  institution: z.string().max(CHAR_LIMITS.institution.max).optional().or(z.literal("")),
  courseStatus: courseStatusSchema,
  expectedCompletionYear: yearSchema,
  completionYear: yearSchema,
  additionalDegrees: z.array(educationEntrySchema).optional(),
  educationEntries: z.array(educationEntrySchema).optional(),

  // Professional fields
  totalYearsExperience: z.number().int().min(0).max(60).nullable().optional(),
  currentOrganization: z.string().max(CHAR_LIMITS.organization.max).optional().or(z.literal("")),
  currentDepartment: z.string().max(CHAR_LIMITS.department.max).optional().or(z.literal("")),
  designation: z.string().max(CHAR_LIMITS.designation.max).optional().or(z.literal("")),
  workCountry: z.string().optional().or(z.literal("")),
  workState: z.string().max(CHAR_LIMITS.state.max).optional().or(z.literal("")),
  currentJobExperience: z.number().int().min(0).max(60).nullable().optional(),
  workHistory: z.array(workExperienceSchema).optional(),

  // Research
  researchAreas: z.array(researchAreaSchema).max(10, "Maximum 10 research areas allowed").optional(),

  // Academic Profiles
  orcid: orcidSchema,
  googleScholarUrl: googleScholarUrlSchema,
})

// Type inference
export type AuthorProfileInput = z.infer<typeof authorProfileSchema>

// Validation error type
export type ValidationError = { path?: string; field?: string; message: string }

// Individual field validation helpers - exported for client-side use
export const validatePhone = (value: string): boolean => {
  if (!value) return true // Optional field
  return PHONE_REGEX.test(value)
}

export const validateOrcid = (value: string): boolean => {
  if (!value) return true // Optional field
  return ORCID_REGEX.test(value)
}

export const validateGoogleScholarUrl = (value: string): boolean => {
  if (!value) return true // Optional field
  return GOOGLE_SCHOLAR_REGEX.test(value)
}

// Validation function with detailed errors
export function validateAuthorProfile(data: unknown): {
  success: boolean
  data?: AuthorProfileInput
  errors?: { field: string; message: string }[]
} {
  const result = authorProfileSchema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data }
  }

  const errors = result.error.errors.map((err) => ({
    field: err.path.join("."),
    message: err.message,
  }))

  return { success: false, errors }
}

// Conditional validation based on userType
// This allows partial saves - only validates format, not required fields
export function validateAuthorProfileConditional(data: unknown): {
  success: boolean
  data?: AuthorProfileInput
  errors?: { field: string; message: string }[]
} {
  const baseResult = authorProfileSchema.safeParse(data)

  if (!baseResult.success) {
    const errors = baseResult.error.errors.map((err) => ({
      field: err.path.join("."),
      message: err.message,
    }))
    return { success: false, errors }
  }

  // Allow partial saves - no additional required field checks
  // The profile completion percentage will indicate missing fields
  return { success: true, data: baseResult.data }
}

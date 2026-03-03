// Data Source Types with Field Mapping and Segmentation

export interface DataSource {
  id: string
  name: string
  type: "REST_API"
  status: "CONNECTED" | "DISCONNECTED" | "ERROR"
  lastSync: string
  syncInterval: string
  recordsCount: number
  endpoint: string
  description?: string
  fieldMappings: FieldMapping[]
  segments: DataSourceSegment[]
  authType: "api_key" | "bearer" | "basic" | "none"
  createdAt: string
  updatedAt: string
}

export interface FieldMapping {
  id: string
  externalField: string
  internalField: InternalFieldType
  transformRule?: TransformRule
  isRequired: boolean
}

export type InternalFieldType =
  | "email"
  | "fullName"
  | "phone"
  | "department"
  | "country"
  | "city"
  | "contactType"
  | "yearsOfExperience"
  | "institution"
  | "tags"
  | "customField"

export type TransformRule = "none" | "uppercase" | "lowercase" | "trim" | "titlecase"

export interface DataSourceSegment {
  id: string
  name: string
  description?: string
  conditions: SegmentCondition[]
  targetGroupId?: string
  targetGroupName?: string
  autoSync: boolean
  contactCount: number
  isActive: boolean
  createdAt: string
}

export interface SegmentCondition {
  id: string
  field: SegmentableField
  operator: SegmentOperator
  value: string | string[]
  conjunction: "AND" | "OR"
}

export type SegmentableField =
  | "department"
  | "country"
  | "city"
  | "contactType"
  | "yearsOfExperience"
  | "institution"
  | "tags"

export type SegmentOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "greater_than"
  | "less_than"
  | "between"
  | "in"
  | "not_in"

// Contact Type Options
export const CONTACT_TYPES = [
  { value: "student", label: "Student" },
  { value: "professional", label: "Professional" },
  { value: "institutional", label: "Institutional" },
  { value: "researcher", label: "Researcher" },
  { value: "faculty", label: "Faculty" },
  { value: "industry", label: "Industry" },
] as const

// Years of Experience Ranges
export const EXPERIENCE_RANGES = [
  { value: "0-2", label: "0-2 years" },
  { value: "3-5", label: "3-5 years" },
  { value: "6-10", label: "6-10 years" },
  { value: "11-15", label: "11-15 years" },
  { value: "15+", label: "15+ years" },
] as const

// Common Departments
export const DEPARTMENTS = [
  "Computer Science",
  "Engineering",
  "Medicine",
  "Business",
  "Physics",
  "Chemistry",
  "Mathematics",
  "Biology",
  "Economics",
  "Law",
  "Arts & Humanities",
  "Social Sciences",
  "Environmental Science",
  "Data Science",
  "Artificial Intelligence",
] as const

// Internal Field Definitions for Mapping
export const INTERNAL_FIELDS: { value: InternalFieldType; label: string; required: boolean }[] = [
  { value: "email", label: "Email", required: true },
  { value: "fullName", label: "Full Name", required: false },
  { value: "phone", label: "Phone", required: false },
  { value: "department", label: "Department", required: false },
  { value: "country", label: "Country", required: false },
  { value: "city", label: "City", required: false },
  { value: "contactType", label: "Contact Type", required: false },
  { value: "yearsOfExperience", label: "Years of Experience", required: false },
  { value: "institution", label: "Institution/Organization", required: false },
  { value: "tags", label: "Tags", required: false },
]

// Segmentable Field Definitions
export const SEGMENTABLE_FIELDS: { value: SegmentableField; label: string; operators: SegmentOperator[] }[] = [
  { value: "department", label: "Department", operators: ["equals", "not_equals", "contains", "in", "not_in"] },
  { value: "country", label: "Country", operators: ["equals", "not_equals", "in", "not_in"] },
  { value: "city", label: "City", operators: ["equals", "not_equals", "contains", "in", "not_in"] },
  { value: "contactType", label: "Contact Type", operators: ["equals", "not_equals", "in"] },
  {
    value: "yearsOfExperience",
    label: "Years of Experience",
    operators: ["equals", "greater_than", "less_than", "between"],
  },
  { value: "institution", label: "Institution", operators: ["equals", "not_equals", "contains", "in", "not_in"] },
  { value: "tags", label: "Tags", operators: ["contains", "not_contains", "in"] },
]

// Operator Labels
export const OPERATOR_LABELS: Record<SegmentOperator, string> = {
  equals: "equals",
  not_equals: "does not equal",
  contains: "contains",
  not_contains: "does not contain",
  greater_than: "greater than",
  less_than: "less than",
  between: "between",
  in: "is one of",
  not_in: "is not one of",
}

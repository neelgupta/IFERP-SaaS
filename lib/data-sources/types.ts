// Data Source Field Mapping and Segmentation Types

export interface FieldMapping {
  id: string
  externalField: string
  internalField: InternalField
  customFieldName?: string
  transformRule?: TransformRule
}

export type InternalField =
  | "email"
  | "fullName"
  | "phone"
  | "department"
  | "country"
  | "city"
  | "contactType"
  | "yearsExperience"
  | "institution"
  | "tags"
  | "customData"

export type TransformRule = "none" | "uppercase" | "lowercase" | "trim" | "titlecase"

export interface DataSourceSegment {
  id: string
  name: string
  conditions: SegmentCondition[]
  targetGroupId?: string
  autoSync: boolean
  contactCount?: number
}

export interface SegmentCondition {
  id: string
  field: SegmentField
  operator: SegmentOperator
  value: string | string[]
  conjunction: "AND" | "OR"
}

export type SegmentField = "department" | "country" | "city" | "contactType" | "yearsExperience" | "institution"

export type SegmentOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "greater_than"
  | "less_than"
  | "between"
  | "in"

export const INTERNAL_FIELDS: { value: InternalField; label: string; required: boolean }[] = [
  { value: "email", label: "Email", required: true },
  { value: "fullName", label: "Full Name", required: false },
  { value: "phone", label: "Phone", required: false },
  { value: "department", label: "Department", required: false },
  { value: "country", label: "Country", required: false },
  { value: "city", label: "City", required: false },
  { value: "contactType", label: "Contact Type (Student/Professional/Institutional)", required: false },
  { value: "yearsExperience", label: "Years of Experience", required: false },
  { value: "institution", label: "Institution/Organization", required: false },
  { value: "tags", label: "Tags", required: false },
  { value: "customData", label: "Custom Data", required: false },
]

export const SEGMENT_FIELDS: { value: SegmentField; label: string; type: "text" | "number" | "select" }[] = [
  { value: "department", label: "Department", type: "text" },
  { value: "country", label: "Country", type: "text" },
  { value: "city", label: "City", type: "text" },
  { value: "contactType", label: "Contact Type", type: "select" },
  { value: "yearsExperience", label: "Years of Experience", type: "number" },
  { value: "institution", label: "Institution", type: "text" },
]

export const CONTACT_TYPES = [
  { value: "student", label: "Student" },
  { value: "professional", label: "Professional" },
  { value: "institutional", label: "Institutional" },
  { value: "researcher", label: "Researcher" },
  { value: "faculty", label: "Faculty" },
]

export const TRANSFORM_RULES: { value: TransformRule; label: string }[] = [
  { value: "none", label: "No transformation" },
  { value: "uppercase", label: "UPPERCASE" },
  { value: "lowercase", label: "lowercase" },
  { value: "titlecase", label: "Title Case" },
  { value: "trim", label: "Trim whitespace" },
]

export const SEGMENT_OPERATORS: {
  value: SegmentOperator
  label: string
  forTypes: ("text" | "number" | "select")[]
}[] = [
  { value: "equals", label: "equals", forTypes: ["text", "number", "select"] },
  { value: "not_equals", label: "does not equal", forTypes: ["text", "number", "select"] },
  { value: "contains", label: "contains", forTypes: ["text"] },
  { value: "not_contains", label: "does not contain", forTypes: ["text"] },
  { value: "greater_than", label: "greater than", forTypes: ["number"] },
  { value: "less_than", label: "less than", forTypes: ["number"] },
  { value: "in", label: "is one of", forTypes: ["text", "select"] },
]

// Helper to get operators for a field type
export function getOperatorsForField(field: SegmentField): { value: SegmentOperator; label: string }[] {
  const fieldDef = SEGMENT_FIELDS.find((f) => f.value === field)
  if (!fieldDef) return []
  return SEGMENT_OPERATORS.filter((op) => op.forTypes.includes(fieldDef.type))
}

// Sample external field suggestions based on common CRM/API patterns
export const COMMON_EXTERNAL_FIELDS = [
  "email",
  "email_address",
  "mail",
  "name",
  "full_name",
  "fullName",
  "display_name",
  "phone",
  "phone_number",
  "mobile",
  "contact_number",
  "department",
  "dept",
  "division",
  "team",
  "country",
  "country_code",
  "nation",
  "location_country",
  "city",
  "location",
  "town",
  "type",
  "category",
  "contact_type",
  "user_type",
  "experience",
  "exp_years",
  "years_experience",
  "yoe",
  "company",
  "organization",
  "institution",
  "org",
  "employer",
  "tags",
  "labels",
  "categories",
  "metadata",
  "custom_fields",
  "extra_data",
]

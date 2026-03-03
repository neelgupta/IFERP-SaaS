import { createClient } from "@/lib/supabase/server"

export interface SegmentCondition {
  field: string
  operator:
    | "equals"
    | "not_equals"
    | "contains"
    | "not_contains"
    | "starts_with"
    | "ends_with"
    | "greater_than"
    | "less_than"
    | "is_empty"
    | "is_not_empty"
    | "in"
    | "not_in"
  value: string | string[]
  conjunction: "AND" | "OR"
}

export interface Segment {
  id: string
  source_id: string
  organization_id: string
  name: string
  description?: string
  conditions: SegmentCondition[]
  contact_count: number
  is_active: boolean
}

// Build SQL WHERE clause from segment conditions
function buildWhereClause(conditions: SegmentCondition[]): { clause: string; values: any[] } {
  if (!conditions || conditions.length === 0) {
    return { clause: "1=1", values: [] }
  }

  const clauses: string[] = []
  const values: any[] = []
  let paramIndex = 1

  for (let i = 0; i < conditions.length; i++) {
    const condition = conditions[i]
    const field = sanitizeFieldName(condition.field)
    let clause = ""

    switch (condition.operator) {
      case "equals":
        clause = `${field} = $${paramIndex}`
        values.push(condition.value)
        paramIndex++
        break

      case "not_equals":
        clause = `${field} != $${paramIndex}`
        values.push(condition.value)
        paramIndex++
        break

      case "contains":
        clause = `${field} ILIKE $${paramIndex}`
        values.push(`%${condition.value}%`)
        paramIndex++
        break

      case "not_contains":
        clause = `${field} NOT ILIKE $${paramIndex}`
        values.push(`%${condition.value}%`)
        paramIndex++
        break

      case "starts_with":
        clause = `${field} ILIKE $${paramIndex}`
        values.push(`${condition.value}%`)
        paramIndex++
        break

      case "ends_with":
        clause = `${field} ILIKE $${paramIndex}`
        values.push(`%${condition.value}`)
        paramIndex++
        break

      case "greater_than":
        clause = `${field} > $${paramIndex}`
        values.push(condition.value)
        paramIndex++
        break

      case "less_than":
        clause = `${field} < $${paramIndex}`
        values.push(condition.value)
        paramIndex++
        break

      case "is_empty":
        clause = `(${field} IS NULL OR ${field} = '')`
        break

      case "is_not_empty":
        clause = `(${field} IS NOT NULL AND ${field} != '')`
        break

      case "in":
        const inValues = Array.isArray(condition.value) ? condition.value : [condition.value]
        const inPlaceholders = inValues.map(() => `$${paramIndex++}`).join(", ")
        clause = `${field} IN (${inPlaceholders})`
        values.push(...inValues)
        break

      case "not_in":
        const notInValues = Array.isArray(condition.value) ? condition.value : [condition.value]
        const notInPlaceholders = notInValues.map(() => `$${paramIndex++}`).join(", ")
        clause = `${field} NOT IN (${notInPlaceholders})`
        values.push(...notInValues)
        break

      default:
        continue
    }

    if (clause) {
      if (i === 0) {
        clauses.push(clause)
      } else {
        const conjunction = condition.conjunction || "AND"
        clauses.push(`${conjunction} ${clause}`)
      }
    }
  }

  return {
    clause: clauses.length > 0 ? clauses.join(" ") : "1=1",
    values,
  }
}

// Sanitize field name to prevent SQL injection
function sanitizeFieldName(field: string): string {
  // Map common field names to actual columns
  const fieldMap: Record<string, string> = {
    email: "email",
    name: "name",
    first_name: "first_name",
    last_name: "last_name",
    phone: "phone",
    company: "company",
    job_title: "job_title",
    department: "department",
    city: "city",
    state: "state",
    country: "country",
    postal_code: "postal_code",
    status: "status",
    source_type: "source_type",
  }

  // Check if it's a standard field
  if (fieldMap[field.toLowerCase()]) {
    return fieldMap[field.toLowerCase()]
  }

  // Otherwise, access via custom_fields JSONB
  return `custom_fields->>'${field.replace(/[^a-zA-Z0-9_]/g, "")}'`
}

// Query contacts matching segment conditions
export async function querySegmentContacts(
  organizationId: string,
  conditions: SegmentCondition[],
  sourceId?: string,
  limit?: number,
  offset?: number,
): Promise<{ contacts: any[]; total: number }> {
  const supabase = await createClient()

  // Build base query with Supabase
  let query = supabase
    .from("synced_contacts")
    .select("*", { count: "exact" })
    .eq("organization_id", organizationId)
    .eq("status", "ACTIVE")

  if (sourceId) {
    query = query.eq("source_id", sourceId)
  }

  // Apply conditions using Supabase filters
  for (const condition of conditions) {
    const field = condition.field.toLowerCase()

    switch (condition.operator) {
      case "equals":
        query = query.eq(field, condition.value)
        break
      case "not_equals":
        query = query.neq(field, condition.value)
        break
      case "contains":
        query = query.ilike(field, `%${condition.value}%`)
        break
      case "not_contains":
        query = query.not(field, "ilike", `%${condition.value}%`)
        break
      case "starts_with":
        query = query.ilike(field, `${condition.value}%`)
        break
      case "ends_with":
        query = query.ilike(field, `%${condition.value}`)
        break
      case "is_empty":
        query = query.or(`${field}.is.null,${field}.eq.`)
        break
      case "is_not_empty":
        query = query.not(field, "is", null).neq(field, "")
        break
      case "in":
        query = query.in(field, Array.isArray(condition.value) ? condition.value : [condition.value])
        break
    }
  }

  // Apply pagination
  if (limit) {
    query = query.limit(limit)
  }
  if (offset) {
    query = query.range(offset, offset + (limit || 100) - 1)
  }

  const { data, count, error } = await query

  if (error) {
    console.error("Segment query error:", error)
    throw error
  }

  return {
    contacts: data || [],
    total: count || 0,
  }
}

// Get contact count for a segment
export async function getSegmentContactCount(
  organizationId: string,
  conditions: SegmentCondition[],
  sourceId?: string,
): Promise<number> {
  const result = await querySegmentContacts(organizationId, conditions, sourceId, 0)
  return result.total
}

// Update segment contact count in database
export async function updateSegmentCount(segmentId: string): Promise<number> {
  const supabase = await createClient()

  // Get segment details
  const { data: segment, error: segmentError } = await supabase
    .from("data_source_segments")
    .select("id, organization_id, source_id, conditions")
    .eq("id", segmentId)
    .single()

  if (segmentError || !segment) {
    throw new Error("Segment not found")
  }

  // Query contact count
  const count = await getSegmentContactCount(segment.organization_id, segment.conditions || [], segment.source_id)

  // Update count in database
  await supabase
    .from("data_source_segments")
    .update({
      contact_count: count,
      updated_at: new Date().toISOString(),
    })
    .eq("id", segmentId)

  return count
}

// Refresh all segment counts for an organization
export async function refreshAllSegmentCounts(organizationId: string): Promise<void> {
  const supabase = await createClient()

  const { data: segments, error } = await supabase
    .from("data_source_segments")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("is_active", true)

  if (error || !segments) {
    throw error || new Error("Failed to fetch segments")
  }

  for (const segment of segments) {
    await updateSegmentCount(segment.id)
  }
}

// Compute segment memberships (cache which contacts belong to which segments)
export async function computeSegmentMemberships(segmentId: string, organizationId: string): Promise<number> {
  const supabase = await createClient()

  // Get segment details
  const { data: segment, error: segmentError } = await supabase
    .from("data_source_segments")
    .select("id, source_id, conditions")
    .eq("id", segmentId)
    .single()

  if (segmentError || !segment) {
    throw new Error("Segment not found")
  }

  // Clear existing memberships
  await supabase.from("segment_memberships").delete().eq("segment_id", segmentId)

  // Query matching contacts
  const { contacts } = await querySegmentContacts(organizationId, segment.conditions || [], segment.source_id)

  // Insert memberships in batches
  const batchSize = 1000
  for (let i = 0; i < contacts.length; i += batchSize) {
    const batch = contacts.slice(i, i + batchSize).map((contact) => ({
      segment_id: segmentId,
      contact_id: contact.id,
      organization_id: organizationId,
      computed_at: new Date().toISOString(),
    }))

    await supabase.from("segment_memberships").insert(batch)
  }

  // Update segment count
  await supabase
    .from("data_source_segments")
    .update({
      contact_count: contacts.length,
      updated_at: new Date().toISOString(),
    })
    .eq("id", segmentId)

  return contacts.length
}

// Get contacts from multiple segments (deduplicated)
export async function getContactsFromSegments(organizationId: string, segmentIds: string[]): Promise<any[]> {
  const supabase = await createClient()
  const contactMap = new Map<string, any>()

  for (const segmentId of segmentIds) {
    // Try to use cached memberships first
    const { data: memberships, error: membershipError } = await supabase
      .from("segment_memberships")
      .select(`
        contact_id,
        synced_contacts (*)
      `)
      .eq("segment_id", segmentId)

    if (!membershipError && memberships && memberships.length > 0) {
      for (const m of memberships) {
        if ((m as any).synced_contacts?.email) {
          contactMap.set((m as any).synced_contacts.email, (m as any).synced_contacts)
        }
      }
    } else {
      // Fallback to querying segment directly
      const { data: segment } = await supabase
        .from("data_source_segments")
        .select("conditions, source_id")
        .eq("id", segmentId)
        .single()

      if (segment) {
        const { contacts } = await querySegmentContacts(organizationId, segment.conditions || [], segment.source_id)

        for (const contact of contacts) {
          contactMap.set(contact.email, contact)
        }
      }
    }
  }

  return Array.from(contactMap.values())
}

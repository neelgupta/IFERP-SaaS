/**
 * Database Context Helper
 * Sets tenant context for RLS policies before queries
 */

import { neon } from "@neondatabase/serverless"

/**
 * Set tenant context for Row Level Security
 * Must be called before any query in a multi-tenant context
 */
export async function setTenantContext(organizationId: string, userRole = "AUTHOR"): Promise<void> {
  if (!process.env.DATABASE_URL) {
    return
  }

  try {
    const sql = neon(process.env.DATABASE_URL)
    await sql`SELECT set_rls_context(${organizationId}, ${userRole})`
  } catch (error) {
    console.error("[DB Context] Failed to set tenant context:", error)
    // Don't throw - let the query proceed and RLS will handle access
  }
}

/**
 * Create a database client with tenant context already set
 */
export function createTenantClient(organizationId: string, userRole = "AUTHOR") {
  if (!process.env.DATABASE_URL) {
    throw new Error("Database not configured")
  }

  const sql = neon(process.env.DATABASE_URL)

  // Return a wrapped client that sets context before queries
  return {
    async query<T>(queryFn: (sql: ReturnType<typeof neon>) => Promise<T>): Promise<T> {
      await sql`SELECT set_rls_context(${organizationId}, ${userRole})`
      // Execute the query
      return queryFn(sql)
    },
    sql,
  }
}

/**
 * Wrapper for executing queries with tenant isolation
 */
export async function withTenantContext<T>(
  organizationId: string,
  userRole: string,
  queryFn: (sql: ReturnType<typeof neon>) => Promise<T>,
): Promise<T> {
  if (!process.env.DATABASE_URL) {
    throw new Error("Database not configured")
  }

  const sql = neon(process.env.DATABASE_URL)

  await sql`SELECT set_rls_context(${organizationId}, ${userRole})`

  // Execute query
  return queryFn(sql)
}

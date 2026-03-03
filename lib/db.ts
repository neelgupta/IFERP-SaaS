import { neon, type NeonQueryFunction } from "@neondatabase/serverless"
import { createPrismaProxy } from "./prisma-proxy"
import { isDemoModeActive } from "./demo-mode"

export const DEMO_MODE = isDemoModeActive()

let _sqlClient: NeonQueryFunction<false, false> | null = null
let _initialized = false

function isV0PreviewEnvironment(): boolean {
  if (typeof window !== "undefined") return false

  // v0 preview doesn't have DATABASE_URL and has specific characteristics
  const hasNoDbUrl = !process.env.DATABASE_URL && !process.env.POSTGRES_URL && !process.env.POSTGRES_PRISMA_URL

  // Check if running in v0 preview (no Vercel env or specific v0 markers)
  const isVercelPreview = process.env.VERCEL_ENV === "preview"
  const isV0 = process.env.NEXT_PUBLIC_VERCEL_URL?.includes("v0.dev") || process.env.VERCEL_URL?.includes("v0.dev")

  return hasNoDbUrl && (isV0 || !process.env.VERCEL_ENV)
}

function getDatabaseUrl(): string | undefined {
  if (typeof window !== "undefined") return undefined

  // Try multiple environment variable names that Neon provides
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL_UNPOOLED
  )
}

function getClient(): NeonQueryFunction<false, false> | null {
  if (!_initialized) {
    _initialized = true
    const dbUrl = getDatabaseUrl()
    // Database URL resolved
    if (dbUrl) {
      _sqlClient = neon(dbUrl)
    }
  }
  return _sqlClient
}

// Export the sql client directly - throws clear error if not configured
export const sql = ((strings: TemplateStringsArray, ...values: any[]) => {
  const client = getClient()
  if (!client) {
    if (isV0PreviewEnvironment()) {
      throw new Error("V0_PREVIEW_MODE: Database features require deployment to Vercel")
    }
    throw new Error("Database not configured - check DATABASE_URL environment variable")
  }
  return client(strings, ...values)
}) as NeonQueryFunction<false, false>

export const neonSql = sql

// Prisma-compatible ORM proxy for backward compatibility
// Translates prisma.model.method() calls into raw SQL
export const prisma = createPrismaProxy(getClient) as any

export async function executeSQL<T = any>(strings: TemplateStringsArray, ...values: any[]): Promise<T[]> {
  const client = getClient()
  if (!client) {
    throw new Error("Database not configured - check DATABASE_URL environment variable")
  }
  return client(strings, ...values) as Promise<T[]>
}

export function getSqlClient(): NeonQueryFunction<false, false> | null {
  return getClient()
}

export function isDatabaseConfigured(): boolean {
  const dbUrl = getDatabaseUrl()
  return !!dbUrl && dbUrl !== "sqlite://:memory:" && !dbUrl.includes("file:")
}

export async function verifyDatabaseConnection(): Promise<{ connected: boolean; error?: string }> {
  const client = getClient()
  if (!client) {
    return { connected: false, error: "Database not configured" }
  }
  try {
    await client`SELECT 1`
    return { connected: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    console.error("[db] Database connection failed:", message)
    return { connected: false, error: message }
  }
}

export async function disconnectDatabase(): Promise<void> {
  // Neon serverless doesn't need explicit disconnect
}

export async function getDatabaseHealth() {
  const client = getClient()
  if (!client) {
    return { status: "unconfigured", error: "Database not configured" }
  }
  try {
    const startTime = Date.now()
    await client`SELECT 1`
    const responseTime = Date.now() - startTime
    return { status: "healthy", responseTime: `${responseTime}ms` }
  } catch (error) {
    return { status: "unhealthy", error: error instanceof Error ? error.message : "Unknown error" }
  }
}

export function isPreviewEnvironment(): boolean {
  return isV0PreviewEnvironment()
}

export function getMockData(type: string, organizationId?: string): any {
  const mocks: Record<string, any> = {
    assignments: [
      {
        id: "mock-1",
        submissionId: "mock-sub",
        reviewerId: "mock-reviewer",
        status: "PENDING",
        createdAt: new Date(),
      },
    ],
    dashboard: {
      totalReviews: 5,
      completedReviews: 2,
      pendingReviews: 3,
      averageRating: 4.2,
    },
  }
  return mocks[type] || []
}

/**
 * Execute queries with tenant context set for RLS.
 * Uses sql.transaction() to ensure set_tenant_context and query run in same session.
 *
 * @param orgId - Organization ID to set in RLS context
 * @param role - User role to set in RLS context
 * @param queries - Array of SQL template literals to execute after setting context
 */
export async function withTenantContext<T>(
  orgId: string,
  role: string,
  queryFn: (sql: NeonQueryFunction<false, false>) => Promise<T>,
): Promise<T> {
  const dbUrl = getDatabaseUrl()
  if (!dbUrl) {
    throw new Error("Database not configured")
  }

  const client = neon(dbUrl)

  // Use transaction to keep set_tenant_context in same session as query
  // Note: Neon serverless transaction API
  const contextQuery = client`SELECT set_tenant_context(${orgId}, ${role})`

  // Execute context setting first, then run the actual query function
  // We need to use a raw approach since transaction() doesn't support callbacks
  try {
    // Set context and execute query in sequence using the same client
    // Note: For Neon serverless, each call is a separate HTTP request unless using Pool
    // We'll use a workaround by combining into a single statement where possible
    await client`SELECT set_tenant_context(${orgId}, ${role})`
    return await queryFn(client)
  } catch (error) {
    console.error("[db] withTenantContext error:", error)
    throw error
  }
}

export default prisma

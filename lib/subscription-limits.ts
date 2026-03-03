import { sql } from "./db"
import { getTenantId } from "./tenant-context"

export interface LimitCheck {
  allowed: boolean
  limit: number
  current: number
  remaining: number
}

/**
 * Check if organization can create more of a specific resource
 */
export async function checkLimit(
  resource: "conferences" | "users" | "submissions",
  organizationId?: string,
): Promise<LimitCheck> {
  const orgId = organizationId || (await getTenantId())

  const orgRows = await sql`
    SELECT "maxConferences", "maxUsers"
    FROM "Organization"
    WHERE id = ${orgId}
    LIMIT 1
  `

  if (orgRows.length === 0) {
    throw new Error("Organization not found")
  }

  const org = orgRows[0]
  let current = 0

  switch (resource) {
    case "conferences": {
      const countRows = await sql`
        SELECT COUNT(*)::int as count FROM "Conference"
        WHERE "organizationId" = ${orgId}
      `
      current = countRows[0]?.count || 0
      break
    }
    case "users": {
      const countRows = await sql`
        SELECT COUNT(*)::int as count FROM "User"
        WHERE "organizationId" = ${orgId}
      `
      current = countRows[0]?.count || 0
      break
    }
    case "submissions": {
      const countRows = await sql`
        SELECT COUNT(*)::int as count FROM "Submission"
        WHERE "organizationId" = ${orgId}
      `
      current = countRows[0]?.count || 0
      break
    }
  }

  const limits: Record<string, number> = {
    conferences: org.maxConferences ?? 100,
    users: org.maxUsers ?? 1000,
    submissions: -1,
  }

  const limit = limits[resource]

  // -1 means unlimited
  if (limit === -1) {
    return {
      allowed: true,
      limit: -1,
      current,
      remaining: -1,
    }
  }

  const allowed = current < limit
  const remaining = Math.max(0, limit - current)

  return {
    allowed,
    limit,
    current,
    remaining,
  }
}

/**
 * Get all limits for an organization
 */
export async function getAllLimits(organizationId?: string): Promise<{
  conferences: LimitCheck
  users: LimitCheck
  submissions: LimitCheck
}> {
  const orgId = organizationId || (await getTenantId())

  const [conferences, users, submissions] = await Promise.all([
    checkLimit("conferences", orgId),
    checkLimit("users", orgId),
    checkLimit("submissions", orgId),
  ])

  return {
    conferences,
    users,
    submissions,
  }
}

/**
 * Enforce limit before creating resource
 * Throws error if limit exceeded
 */
export async function enforceLimit(
  resource: "conferences" | "users" | "submissions",
  organizationId?: string,
): Promise<void> {
  const check = await checkLimit(resource, organizationId)

  if (!check.allowed) {
    const limitDisplay = check.limit === -1 ? "Unlimited" : check.limit
    throw new Error(
      `${resource.charAt(0).toUpperCase() + resource.slice(1)} limit reached (${check.current}/${limitDisplay}). Please contact your administrator to upgrade the plan.`,
    )
  }
}

/**
 * Get current usage statistics for organization
 */
export async function getUsageStats(organizationId?: string): Promise<{
  conferences: { total: number; active: number; completed: number }
  users: { total: number; byRole: Record<string, number> }
  submissions: { total: number; byStatus: Record<string, number> }
  storage: { usedGB: number; limitGB: number }
}> {
  const orgId = organizationId || (await getTenantId())

  // Get org limits for storage
  const orgRows = await sql`
    SELECT "maxUsers", "maxConferences"
    FROM "Organization"
    WHERE id = ${orgId}
    LIMIT 1
  `
  const orgPlan = orgRows[0]

  // Get conference stats
  const [confTotal, confActive, confCompleted] = await Promise.all([
    sql`SELECT COUNT(*)::int as count FROM "Conference" WHERE "organizationId" = ${orgId}`,
    sql`SELECT COUNT(*)::int as count FROM "Conference" WHERE "organizationId" = ${orgId} AND status = 'ACTIVE'`,
    sql`SELECT COUNT(*)::int as count FROM "Conference" WHERE "organizationId" = ${orgId} AND status = 'COMPLETED'`,
  ])

  // Get user stats by role
  const usersByRole = await sql`
    SELECT role, COUNT(*)::int as count
    FROM "User"
    WHERE "organizationId" = ${orgId}
    GROUP BY role
  `

  const userRoleMap: Record<string, number> = {}
  let totalUsers = 0
  for (const row of usersByRole) {
    userRoleMap[row.role] = row.count
    totalUsers += row.count
  }

  // Get submission stats by status
  const submissionsByStatus = await sql`
    SELECT status, COUNT(*)::int as count
    FROM "Submission"
    WHERE "organizationId" = ${orgId}
    GROUP BY status
  `

  const submissionStatusMap: Record<string, number> = {}
  let totalSubmissions = 0
  for (const row of submissionsByStatus) {
    submissionStatusMap[row.status] = row.count
    totalSubmissions += row.count
  }

  // Get storage usage (sum of file sizes from Submission table)
  const storageRows = await sql`
    SELECT COALESCE(SUM("fileSize"), 0)::bigint as total_bytes
    FROM "Submission"
    WHERE "organizationId" = ${orgId}
  `
  const usedBytes = Number(storageRows[0]?.total_bytes || 0)
  const usedGB = Math.round((usedBytes / (1024 * 1024 * 1024)) * 100) / 100

  return {
    conferences: {
      total: confTotal[0]?.count || 0,
      active: confActive[0]?.count || 0,
      completed: confCompleted[0]?.count || 0,
    },
    users: {
      total: totalUsers,
      byRole: userRoleMap,
    },
    submissions: {
      total: totalSubmissions,
      byStatus: submissionStatusMap,
    },
    storage: {
      usedGB,
      limitGB: 10,
    },
  }
}

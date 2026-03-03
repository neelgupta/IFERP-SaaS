import { sql, DEMO_MODE } from "./db"

export type UserRole = "AUTHOR" | "REVIEWER" | "EDITORIAL" | "ADMIN" | "EVENT_OPS" | "SALES_TEAM" | "SUPERADMIN"

export type ModuleRole =
  | "CAMPUS_PARTNER_ADMIN"
  | "FACULTY"
  | "STUDENT"
  | "JOURNAL_EDITOR"
  | "JOURNAL_REVIEWER"
  | "JOURNAL_AUTHOR"

export interface SessionUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  role: UserRole
  isEmailVerified: boolean
  isProfileComplete: boolean
  organizationId: string
  organization?: {
    id: string
    slug: string
    brandName: string
    logoUrl: string | null
    primaryColor: string | null
    secondaryColor: string | null
    supportEmail: string
    subscribedModules: string[]
  }
  groups?: {
    moduleId: string
    moduleRole: ModuleRole | null
    campusPartnerId: string | null
  }[]
  hasFacultyProfile?: boolean
  hasStudentProfile?: boolean
  isRegistrationPaid?: boolean
}

export function generateToken(): string {
  if (typeof window !== "undefined" && window.crypto) {
    const array = new Uint8Array(32)
    window.crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("")
  }
  // Server-side fallback
  return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("")
}

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import("bcryptjs")
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import("bcryptjs")
  return bcrypt.compare(password, hash)
}

export interface SessionOptions {
  ipAddress?: string
  userAgent?: string
  country?: string
  city?: string
  region?: string
}

export async function createSession(userId: string, organizationId: string, options?: SessionOptions): Promise<string> {
  const { cookies } = await import("next/headers")
  const token = generateToken()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days

  if (!DEMO_MODE && sql) {
    try {
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
      const ipAddress = options?.ipAddress || null
      const userAgent = options?.userAgent || null
      const country = options?.country || null
      const city = options?.city || null
      const region = options?.region || null

      await sql`
        INSERT INTO "UserSession" (id, "userId", "organizationId", token, "expiresAt", "createdAt", "lastActivityAt", "ipAddress", "userAgent", country, city, region)
        VALUES (${sessionId}, ${userId}, ${organizationId}, ${token}, ${expiresAt}, NOW(), NOW(), ${ipAddress}, ${userAgent}, ${country}, ${city}, ${region})
        RETURNING id
      `
    } catch (insertError) {
      console.error("[v0] createSession: INSERT failed =", insertError)
      throw insertError
    }
  }

  const cookieStore = await cookies()
  cookieStore.set("session_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  })
  console.log("[v0] createSession: Cookie set successfully")

  return token
}

export async function getSession(): Promise<SessionUser | null> {
  const { cookies } = await import("next/headers")

  // Demo mode - return demo user with default organization
  if (DEMO_MODE) {
    const cookieStore = await cookies()
    const demoRole = cookieStore.get("demo_role")?.value

    const demoOrgId = "default-org-id"
    const demoOrg = {
      id: demoOrgId,
      slug: "default",
      brandName: "CMS",
      logoUrl: null,
      primaryColor: "#3B82F6",
      secondaryColor: "#10B981",
      supportEmail: "support@example.com",
      subscribedModules: ["module-cms", "module-campus-partner"],
    }

    if (demoRole === "admin") {
      return {
        id: "demo-admin-id",
        email: "admin@example.com",
        firstName: "System",
        lastName: "Administrator",
        role: "ADMIN",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [
          { moduleId: "module-cms", moduleRole: null, campusPartnerId: null },
          { moduleId: "module-campus-partner", moduleRole: null, campusPartnerId: null },
        ],
      }
    } else if (demoRole === "eventmanager") {
      return {
        id: "demo-eventmanager-id",
        email: "eventops@example.com",
        firstName: "Event",
        lastName: "Ops",
        role: "EVENT_OPS",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [
          { moduleId: "module-campus-partner", moduleRole: "CAMPUS_PARTNER_ADMIN", campusPartnerId: "partner-id" },
        ],
      }
    } else if (demoRole === "editorial") {
      return {
        id: "demo-editorial-id",
        email: "editorial@example.com",
        firstName: "Editorial",
        lastName: "Board",
        role: "EDITORIAL",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [{ moduleId: "module-cms", moduleRole: "JOURNAL_EDITOR", campusPartnerId: null }],
      }
    } else if (demoRole === "reviewer") {
      return {
        id: "demo-reviewer-id",
        email: "reviewer@example.com",
        firstName: "John",
        lastName: "Reviewer",
        role: "REVIEWER",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [{ moduleId: "module-cms", moduleRole: "JOURNAL_REVIEWER", campusPartnerId: null }],
      }
    } else if (demoRole === "author") {
      return {
        id: "demo-author-id",
        email: "author@example.com",
        firstName: "Sarah",
        lastName: "Author",
        role: "AUTHOR",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [{ moduleId: "module-cms", moduleRole: "JOURNAL_AUTHOR", campusPartnerId: null }],
      }
    } else if (demoRole === "campuspartneradmin") {
      return {
        id: "demo-partner-admin-id",
        email: "partner@university.edu",
        firstName: "Michael",
        lastName: "Anderson",
        role: "ADMIN",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [
          {
            moduleId: "module-campus-partner",
            moduleRole: "CAMPUS_PARTNER_ADMIN",
            campusPartnerId: "demo-partner-1",
          },
        ],
      }
    } else if (demoRole === "faculty") {
      return {
        id: "demo-faculty-user-id",
        email: "faculty@demo.edu",
        firstName: "Jane",
        lastName: "Smith",
        role: "AUTHOR",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [
          {
            moduleId: "module-campus-partner",
            moduleRole: "FACULTY",
            campusPartnerId: "demo-partner-1",
          },
        ],
        hasFacultyProfile: true,
      }
    } else if (demoRole === "student") {
      return {
        id: "demo-student-user-id",
        email: "student@demo.edu",
        firstName: "John",
        lastName: "Doe",
        role: "AUTHOR",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [
          {
            moduleId: "module-campus-partner",
            moduleRole: "STUDENT",
            campusPartnerId: "demo-partner-1",
          },
        ],
        hasStudentProfile: true,
      }
    } else if (demoRole === "salesteam") {
      return {
        id: "demo-sales-team-id",
        email: "sales@example.com",
        firstName: "Sales",
        lastName: "Representative",
        role: "SALES_TEAM",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [{ moduleId: "module-cms", moduleRole: null, campusPartnerId: null }],
      }
    } else if (demoRole === "superadmin") {
      return {
        id: "demo-superadmin-id",
        email: "superadmin@example.com",
        firstName: "Super",
        lastName: "Admin",
        role: "SUPERADMIN",
        isEmailVerified: true,
        isProfileComplete: true,
        organizationId: demoOrgId,
        organization: demoOrg,
        groups: [
          { moduleId: "module-cms", moduleRole: null, campusPartnerId: null },
          { moduleId: "module-campus-partner", moduleRole: null, campusPartnerId: null },
        ],
      }
    }

    return null
  }

  const cookieStore = await cookies()
  const token = cookieStore.get("session_token")?.value

  console.log("[v0] getSession: token exists =", !!token, "token length =", token?.length)

  if (!token || !sql) {
    console.log("[v0] getSession: Returning null - token:", !!token, "sql:", !!sql)
    return null
  }

  // Direct SQL query now that RLS is disabled on these tables
  const sessions = await sql`
    SELECT 
      s.id as session_id,
      s."expiresAt" as expires_at,
      u.id as user_id,
      u.email,
      u."firstName" as first_name,
      u."lastName" as last_name,
      u.role as user_role,
      u."isEmailVerified" as is_email_verified,
      u."isProfileComplete" as is_profile_complete,
      u."organizationId" as organization_id
    FROM "UserSession" s
    JOIN "User" u ON s."userId" = u.id
    WHERE s.token = ${token}
    AND s."expiresAt" > NOW()
    LIMIT 1
  `

  console.log("[v0] getSession: Found sessions count =", sessions.length)

  if (sessions.length === 0) {
    console.log("[v0] getSession: No valid session found for token")
    return null
  }

  const session = sessions[0]
  console.log("[v0] getSession: Session found for user =", session.email, "role =", session.user_role)

  // Update last login
  await sql`UPDATE "User" SET "lastLoginAt" = NOW() WHERE id = ${session.user_id}`

  // Get user groups (UserGroup table may still have RLS, use function if needed)
  const groups = await sql`
    SELECT "moduleId" as module_id, "moduleRole"::TEXT as module_role, "campusPartnerId" as campus_partner_id
    FROM "UserGroup"
    WHERE "userId" = ${session.user_id}
  `

  // Check profiles
  const hasFacultyResult =
    await sql`SELECT EXISTS(SELECT 1 FROM "FacultyProfile" WHERE "userId" = ${session.user_id}) as has_profile`
  const hasStudentResult =
    await sql`SELECT EXISTS(SELECT 1 FROM "StudentProfile" WHERE "userId" = ${session.user_id}) as has_profile`

  // Check registration payment status for AUTHOR role
  let isRegistrationPaid = false
  if (session.user_role === "AUTHOR") {
    const regResult = await sql`
      SELECT EXISTS(
        SELECT 1 FROM "Registration" 
        WHERE "userId" = ${session.user_id} 
        AND "organizationId" = ${session.organization_id}
        AND "isPaid" = true
      ) as is_paid
    `
    isRegistrationPaid = regResult[0]?.is_paid || false
  }

  let organization = undefined
  if (session.organization_id) {
    const orgs = await sql`
      SELECT 
        id as org_id,
        slug,
        "brandName" as brand_name,
        "logoUrl" as logo_url,
        "primaryColor" as primary_color,
        "secondaryColor" as secondary_color,
        "supportEmail" as support_email,
        "subscribedModules" as subscribed_modules
      FROM "Organization"
      WHERE id = ${session.organization_id}
    `
    if (orgs.length > 0) {
      const org = orgs[0]
      organization = {
        id: org.org_id,
        slug: org.slug,
        brandName: org.brand_name,
        logoUrl: org.logo_url,
        primaryColor: org.primary_color,
        secondaryColor: org.secondary_color,
        supportEmail: org.support_email || "support@example.com",
        subscribedModules: org.subscribed_modules || [],
      }
    }
  }

  return {
    id: session.user_id,
    email: session.email,
    firstName: session.first_name,
    lastName: session.last_name,
    role: session.user_role as UserRole,
    isEmailVerified: session.is_email_verified,
    isProfileComplete: session.is_profile_complete,
    organizationId: session.organization_id,
    organization,
    groups: groups.map((g: any) => ({
      moduleId: g.module_id,
      moduleRole: g.module_role as ModuleRole | null,
      campusPartnerId: g.campus_partner_id,
    })),
    hasFacultyProfile: hasFacultyResult[0]?.has_profile || false,
    hasStudentProfile: hasStudentResult[0]?.has_profile || false,
    isRegistrationPaid,
  }
}

export async function destroySession(): Promise<void> {
  const { cookies } = await import("next/headers")
  const cookieStore = await cookies()

  if (DEMO_MODE) {
    cookieStore.delete("demo_role")
    return
  }

  const token = cookieStore.get("session_token")?.value

  if (token && sql) {
    await sql`DELETE FROM "UserSession" WHERE token = ${token}`
    cookieStore.delete("session_token")
  }
}

export async function createOTP(email: string, type: string): Promise<string> {
  const code = generateOTP()

  if (DEMO_MODE) return code

  if (!sql) throw new Error("Database not configured")

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

  // Delete existing OTPs for this email/type
  await sql`DELETE FROM "OTPCode" WHERE email = ${email} AND type = ${type}`

  // Get user id if exists
  const users = await sql`SELECT id FROM "User" WHERE email = ${email} LIMIT 1`
  const userId = users.length > 0 ? users[0].id : null

  await sql`
    INSERT INTO "OTPCode" (id, email, "userId", code, type, "expiresAt", "createdAt")
    VALUES (gen_random_uuid(), ${email}, ${userId}, ${code}, ${type}, ${expiresAt}, NOW())
  `

  return code
}

export async function verifyOTP(email: string, code: string, type: string): Promise<boolean> {
  if (DEMO_MODE) return code === "123456"

  if (!sql) return false

  const otps = await sql`
    SELECT id FROM "OTPCode"
    WHERE email = ${email}
    AND code = ${code}
    AND type = ${type}
    AND "expiresAt" > NOW()
    AND "usedAt" IS NULL
    ORDER BY "createdAt" DESC
    LIMIT 1
  `

  if (otps.length === 0) return false

  // Mark as used
  await sql`UPDATE "OTPCode" SET "usedAt" = NOW() WHERE id = ${otps[0].id}`

  return true
}

export function hasRole(user: SessionUser | null, role: UserRole | UserRole[]): boolean {
  if (!user?.role) return false
  if (Array.isArray(role)) return role.includes(user.role)
  return user.role === role
}

export function hasAnyRole(user: SessionUser | null, roles: UserRole[]): boolean {
  return user?.role ? roles.includes(user.role) : false
}

export function getRedirectForRole(role: UserRole): string {
  if (role === "SUPERADMIN") return "/super-admin"
  if (role === "ADMIN") return "/admin"
  if (role === "EVENT_OPS") return "/event-ops"
  if (role === "EDITORIAL") return "/editorial"
  if (role === "REVIEWER") return "/reviewer"
  if (role === "SALES_TEAM") return "/admin/messaging/inbox"
  return "/dashboard"
}

export async function getSessionAndTenant(request: Request) {
  const { getSessionAndTenant: getContext } = await import("./api-helpers")
  return getContext(request)
}

export function getAvailableModules(user: SessionUser): string[] {
  if (!user.organization?.subscribedModules) return []

  const subscribedModules = user.organization.subscribedModules
  const availableModules: string[] = []

  // Admins see all subscribed modules
  if (user.role === "ADMIN" || user.role === "SUPERADMIN") {
    return subscribedModules
  }

  // Users see modules they have groups for
  user.groups?.forEach((group) => {
    if (subscribedModules.includes(group.moduleId) && !availableModules.includes(group.moduleId)) {
      availableModules.push(group.moduleId)
    }
  })

  // CMS users automatically get CMS access if subscribed
  if (subscribedModules.includes("module-cms") && !availableModules.includes("module-cms")) {
    if (["AUTHOR", "REVIEWER", "EDITORIAL", "EVENT_OPS", "SALES_TEAM"].includes(user.role)) {
      availableModules.push("module-cms")
    }
  }

  return availableModules
}

export function hasModuleAccess(user: SessionUser, moduleId: string): boolean {
  return getAvailableModules(user).includes(moduleId)
}

export function hasModuleRole(user: SessionUser, moduleId: string, moduleRole: ModuleRole): boolean {
  return user.groups?.some((group) => group.moduleId === moduleId && group.moduleRole === moduleRole) || false
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  return getSession()
}

// Log login activity for security tracking
export async function logLoginActivity(
  userId: string,
  email: string,
  status: "SUCCESS" | "FAILED",
  options?: { ipAddress?: string; userAgent?: string; failureReason?: string; country?: string; city?: string }
): Promise<void> {
  if (DEMO_MODE || !sql) return
  
  try {
    const id = `login_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
    await sql`
      INSERT INTO login_history (id, user_id, email, ip_address, user_agent, status, failure_reason, country, city, created_at)
      VALUES (${id}, ${userId || null}, ${email}, ${options?.ipAddress || null}, ${options?.userAgent || null}, ${status}, ${options?.failureReason || null}, ${options?.country || null}, ${options?.city || null}, NOW())
    `
  } catch (error) {
    console.error("[v0] logLoginActivity: Failed to log =", error)
  }
}

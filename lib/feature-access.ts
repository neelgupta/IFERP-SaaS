import type { SessionUser } from "@/lib/auth"
import { sql, DEMO_MODE } from "@/lib/db"

export interface FeatureAccess {
  canAccessMessaging: boolean
  canAccessNewsletter: boolean
  canModifySettings: boolean
  canDeleteContent: boolean
  canViewAnalytics: boolean
}

export async function getFeatureAccess(user: SessionUser | null): Promise<FeatureAccess> {
  console.log(
    "[v0] getFeatureAccess called with user:",
    user ? { id: user.id, email: user.email, role: user.role } : null,
  )

  if (!user) {
    console.log("[v0] getFeatureAccess: No user provided, returning no access")
    return {
      canAccessMessaging: false,
      canAccessNewsletter: false,
      canModifySettings: false,
      canDeleteContent: false,
      canViewAnalytics: false,
    }
  }

  if (user.role === "ADMIN") {
    console.log("[v0] getFeatureAccess: User is ADMIN, granting full access")
    return {
      canAccessMessaging: true,
      canAccessNewsletter: true,
      canModifySettings: true,
      canDeleteContent: true,
      canViewAnalytics: true,
    }
  }

  if (user.role === "SALES_TEAM") {
    console.log("[v0] getFeatureAccess: User is SALES_TEAM, checking database")

    // In demo mode, grant messaging and newsletter access to sales team by default
    if (DEMO_MODE) {
      console.log("[v0] getFeatureAccess: DEMO_MODE is true, granting access")
      return {
        canAccessMessaging: true,
        canAccessNewsletter: true,
        canModifySettings: false,
        canDeleteContent: false,
        canViewAnalytics: false,
      }
    }

    console.log("[v0] getFeatureAccess: sql exists:", !!sql)

    if (!sql) {
      console.log("[v0] getFeatureAccess: No sql connection, returning no access")
      return {
        canAccessMessaging: false,
        canAccessNewsletter: false,
        canModifySettings: false,
        canDeleteContent: false,
        canViewAnalytics: false,
      }
    }

    try {
      console.log("[v0] getFeatureAccess: Calling get_user_feature_access with userId:", user.id)
      const result = await sql`
        SELECT * FROM get_user_feature_access(${user.id})
      `
      console.log("[v0] getFeatureAccess: Database result:", JSON.stringify(result))
      console.log("[v0] getFeatureAccess: Result length:", result?.length)

      if (!result || result.length === 0) {
        console.log("[v0] getFeatureAccess: No result from database, returning no access")
        return {
          canAccessMessaging: false,
          canAccessNewsletter: false,
          canModifySettings: false,
          canDeleteContent: false,
          canViewAnalytics: false,
        }
      }

      const salesUser = result[0]
      console.log("[v0] getFeatureAccess: salesUser object:", salesUser)
      console.log("[v0] getFeatureAccess: salesUser keys:", Object.keys(salesUser))

      const hasMessaging = salesUser.has_messaging_access
      const hasNewsletter = salesUser.has_newsletter_access

      console.log("[v0] getFeatureAccess: has_messaging_access raw =", hasMessaging, "type:", typeof hasMessaging)
      console.log("[v0] getFeatureAccess: has_newsletter_access raw =", hasNewsletter, "type:", typeof hasNewsletter)

      // Convert to boolean explicitly handling various truthy values
      const canAccessMessaging =
        hasMessaging === true || hasMessaging === "t" || hasMessaging === "true" || hasMessaging === 1
      const canAccessNewsletter =
        hasNewsletter === true || hasNewsletter === "t" || hasNewsletter === "true" || hasNewsletter === 1

      const access = {
        canAccessMessaging,
        canAccessNewsletter,
        canModifySettings: false,
        canDeleteContent: false,
        canViewAnalytics: false,
      }
      console.log("[v0] getFeatureAccess: Final access:", JSON.stringify(access))
      return access
    } catch (error) {
      console.error("[v0] getFeatureAccess: Error fetching feature access:", error)
      return {
        canAccessMessaging: false,
        canAccessNewsletter: false,
        canModifySettings: false,
        canDeleteContent: false,
        canViewAnalytics: false,
      }
    }
  }

  console.log("[v0] getFeatureAccess: User role", user.role, "not handled, returning no access")
  return {
    canAccessMessaging: false,
    canAccessNewsletter: false,
    canModifySettings: false,
    canDeleteContent: false,
    canViewAnalytics: false,
  }
}

export async function checkFeatureAccess(user: SessionUser | null, feature: keyof FeatureAccess): Promise<boolean> {
  const access = await getFeatureAccess(user)
  return access[feature] || false
}

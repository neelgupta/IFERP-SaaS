"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { DashboardSidebar } from "@/components/dashboard/sidebar"
import { DashboardHeader } from "@/components/dashboard/header"
import { DashboardFooter } from "@/components/dashboard/footer"
import { RoleProvider } from "@/lib/contexts/role-context"
import { ModuleProvider } from "@/lib/contexts/module-context"
import { AuthProvider } from "@/lib/contexts/auth-context"
import { Toaster } from "@/components/ui/toaster"
import { cn } from "@/lib/utils"

// Pages accessible to unpaid AUTHOR users
const AUTHOR_PRE_PAYMENT_ALLOWED = [
  "/dashboard",
  "/submissions",
  "/submissions/new",
  "/checkout",
  "/profile",
  "/attendee-reg",
]

// Routes that should render full-screen without the dashboard sidebar/header
const FULL_SCREEN_ROUTES = ["/attendee-reg"]

function isAllowedForUnpaidAuthor(pathname: string): boolean {
  return AUTHOR_PRE_PAYMENT_ALLOWED.some(
    (allowed) => pathname === allowed || pathname.startsWith(allowed + "/")
  )
}

interface DashboardClientLayoutProps {
  user: any
  children: React.ReactNode
}

export function DashboardClientLayout({ user, children }: DashboardClientLayoutProps) {
  const [salesTeamPermissions, setSalesTeamPermissions] = useState<Record<string, boolean>>({})
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(true)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        const response = await fetch(`/api/admin/permissions?role=${user.role}`)
        if (response.ok) {
          const data = await response.json()
          setSalesTeamPermissions(data.permissions || {})
          console.log("[v0] Permissions loaded for role", user.role, data.permissions)
        }
      } catch (error) {
        console.error("[v0] Failed to fetch permissions:", error)
      } finally {
        setIsLoadingPermissions(false)
      }
    }

    if (user.role) {
      fetchPermissions()
    }
  }, [user.role])

  // Redirect unpaid AUTHOR users away from restricted dashboard pages
  useEffect(() => {
    if (
      user.role === "AUTHOR" &&
      !user.isRegistrationPaid &&
      !isAllowedForUnpaidAuthor(pathname)
    ) {
      router.replace("/checkout")
    }
  }, [user.role, user.isRegistrationPaid, pathname, router])

  // Check if current route should render full-screen (no sidebar/header)
  const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null
  const isMinimal = searchParams?.get("minimal") === "true"
  const isFullScreen = isMinimal || FULL_SCREEN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  )

  // Full-screen mode: render children without dashboard chrome
  if (isFullScreen) {
    return (
      <AuthProvider initialUser={user}>
        <RoleProvider userRole={user.role as any}>
          <ModuleProvider>
            <div className="min-h-screen bg-background">
              {children}
            </div>
            <Toaster />
          </ModuleProvider>
        </RoleProvider>
      </AuthProvider>
    )
  }

  return (
    <AuthProvider initialUser={user}>
      <RoleProvider userRole={user.role as any}>
        <ModuleProvider>
          <div className="min-h-screen flex flex-col bg-muted/30 overflow-x-hidden">
            <DashboardSidebar
              user={user}
              salesTeamPermissions={salesTeamPermissions}
              isCollapsed={isSidebarCollapsed}
              onCollapsedChange={setIsSidebarCollapsed}
            />
            <div
              className={cn(
                "flex-1 flex flex-col min-h-screen w-full transition-all duration-300",
                isSidebarCollapsed ? "lg:pl-16" : "lg:pl-64",
              )}
            >
              <DashboardHeader user={user} />
              <main className="flex-1 p-4 md:p-6 lg:p-8 min-h-0 overflow-hidden">{children}</main>
              <DashboardFooter />
            </div>
            <Toaster />
          </div>
        </ModuleProvider>
      </RoleProvider>
    </AuthProvider>
  )
}

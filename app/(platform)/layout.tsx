"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import {
  Building2,
  CreditCard,
  Package,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
  Settings,
  Shield,
  Wallet,
  FileText,
  Box,
  Ticket,
  Book,
  Activity,
  ClipboardList,
} from "lucide-react"
import { PlatformHeader } from "@/components/platform/platform-header"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

function getCookie(name: string) {
  if (typeof document === "undefined") return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop()?.split(";").shift()
  return null
}

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [currentRole, setCurrentRole] = useState<string | null>(null)

  useEffect(() => {
    async function checkAuthorization() {
      try {
        const response = await fetch("/api/auth/session")
        const data = await response.json()

        const userRole = data.user?.role
        setCurrentRole(userRole || null)

        // Check if user has SUPERADMIN role (case-insensitive check)
        if (userRole && userRole.toUpperCase() === "SUPERADMIN") {
          setIsAuthorized(true)
          setIsLoading(false)
        } else {
          setIsLoading(false)
          setTimeout(() => {
            router.push("/login")
          }, 3000)
        }
      } catch (error) {
        console.error("Error checking authorization:", error)
        setIsLoading(false)
        setTimeout(() => {
          router.push("/login")
        }, 3000)
      }
    }

    checkAuthorization()

    const savedCollapseState = localStorage.getItem("platform-sidebar-collapsed")
    if (savedCollapseState) {
      setIsCollapsed(savedCollapseState === "true")
    }
  }, [router])

  const toggleSidebar = () => {
    const newState = !isCollapsed
    setIsCollapsed(newState)
    localStorage.setItem("platform-sidebar-collapsed", String(newState))
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Verifying access...</p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full space-y-6">
          <Alert variant="destructive">
            <Shield className="h-4 w-4" />
            <AlertTitle>Access Denied</AlertTitle>
            <AlertDescription>
              You need Super Admin privileges to access this area.
              {currentRole && (
                <div className="mt-2 text-sm">
                  Current role: <span className="font-mono font-semibold">{currentRole}</span>
                </div>
              )}
            </AlertDescription>
          </Alert>

          <div className="bg-muted p-4 rounded-lg space-y-3">
            <p className="text-sm font-medium">To access Super Admin panel:</p>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Log out from your current session</li>
              <li>Use the Super Admin credentials:</li>
            </ol>
            <div className="bg-background p-3 rounded border font-mono text-sm">
              <div>Email: superadmin@platform.com</div>
              <div className="text-muted-foreground">Password: 123456 (OTP)</div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => router.push("/login")} className="flex-1">
              Go to Login
            </Button>
            <Button onClick={() => router.back()} variant="outline" className="flex-1">
              Go Back
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">Redirecting to login in 3 seconds...</p>
        </div>
      </div>
    )
  }

  const navigation = [
    { name: "Organizations", href: "/super-admin", icon: Building2 },
    { name: "Plans", href: "/super-admin/plans", icon: Package },
    { name: "Modules", href: "/super-admin/modules", icon: Box },
    { name: "Billing", href: "/super-admin/billing", icon: CreditCard },
    { name: "Analytics", href: "/super-admin/analytics", icon: BarChart3 },
    { name: "Registrations", href: "/super-admin/registrations", icon: ClipboardList },
    { name: "RBAC", href: "/super-admin/rbac", icon: Shield },
    { name: "Payment Gateways", href: "/super-admin/payment-gateways", icon: Wallet },
    { name: "Tax Administration", href: "/super-admin/tax", icon: FileText },
    { name: "Support", href: "/super-admin/support", icon: Ticket },
    { name: "Knowledge Base", href: "/super-admin/knowledge-base", icon: Book },
    { name: "Alerts", href: "/super-admin/alerts", icon: Bell },
    { name: "Monitoring", href: "/super-admin/monitoring", icon: Activity },
  ]

  const bottomNavigation = [
    { name: "Notifications", href: "/super-admin/notifications", icon: Bell },
    { name: "Profile", href: "/super-admin/profile", icon: User },
    { name: "Settings", href: "/super-admin/settings", icon: Settings },
  ]

  const NavLink = ({ item }: { item: { name: string; href: string; icon: any } }) => {
    const isActive = pathname === item.href
    const Icon = item.icon

    const linkContent = (
      <Link
        href={item.href}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground hover:bg-muted",
          isCollapsed && "justify-center px-2",
        )}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {!isCollapsed && item.name}
      </Link>
    )

    if (isCollapsed) {
      return (
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
          <TooltipContent side="right" className="font-medium">
            {item.name}
          </TooltipContent>
        </Tooltip>
      )
    }

    return linkContent
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background">
        <div className="flex h-screen">
          <aside
            className={cn("border-r bg-card transition-all duration-300 flex flex-col", isCollapsed ? "w-18" : "w-64")}
          >
            {/* Sidebar Header */}
            <div className="p-6 border-b flex items-center justify-between">
              <div className={cn("flex items-center gap-2", isCollapsed && "justify-center w-full")}>
                <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center shrink-0">
                  <span className="text-primary-foreground font-bold">SA</span>
                </div>
                {!isCollapsed && (
                  <div>
                    <h1 className="text-lg font-bold">Super Admin</h1>
                    <p className="text-xs text-muted-foreground">SaaS Platform Control</p>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <button
                  onClick={toggleSidebar}
                  className="p-1.5 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
                  aria-label="Collapse sidebar"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
            </div>

            {isCollapsed && (
              <div className="px-3 py-2 border-b">
                <button
                  onClick={toggleSidebar}
                  className="w-full p-2 hover:bg-muted rounded-lg transition-colors flex items-center justify-center"
                  aria-label="Expand sidebar"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {navigation.map((item) => (
                <NavLink key={item.href} item={item} />
              ))}
            </nav>

            <div className="border-t p-4 space-y-1">
              {bottomNavigation.map((item) => (
                <NavLink key={item.href} item={item} />
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <PlatformHeader />

            <main className="flex-1 overflow-auto">
              <div className="container mx-auto px-8 py-8">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}

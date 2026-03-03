"use client"

import type React from "react"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Icons } from "@/components/icons"
import { Logo } from "@/components/ui/logo"
import { useRole } from "@/lib/contexts/role-context"
import { useModule } from "@/lib/contexts/module-context"
import type { SessionUser } from "@/lib/auth"
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip"

interface SidebarProps {
  user: SessionUser
  salesTeamPermissions?: Record<string, boolean>
  isCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
}

const authorLinks = [
  { href: "/dashboard", label: "Dashboard", icon: Icons.dashboard },
  { href: "/submissions", label: "My Submissions", icon: Icons.file },
  { href: "/submissions/new", label: "New Submission", icon: Icons.send },
  { href: "/payments", label: "Payments", icon: Icons.creditCard },
  { href: "/calendar", label: "Calendar", icon: Icons.calendar },
  { href: "/certificates", label: "Certificates", icon: Icons.award },
  { href: "/conference-passes", label: "Conference Passes", icon: Icons.ticket },
  { href: "/checkout", label: "Pay & Register", icon: Icons.cart },
  { href: "/notifications", label: "Notifications", icon: Icons.bell },
  { href: "/profile", label: "Profile", icon: Icons.user },
  { href: "/settings", label: "Settings", icon: Icons.settings },
]

const authorLinksPrePayment = [
  { href: "/dashboard", label: "Dashboard", icon: Icons.dashboard },
  { href: "/submissions", label: "My Submissions", icon: Icons.file },
  { href: "/submissions/new", label: "New Submission", icon: Icons.send },
  { href: "/checkout", label: "Pay & Register", icon: Icons.cart },
]

const reviewerLinks = [
  { href: "/reviewer", label: "Dashboard", icon: Icons.dashboard },
  { href: "/reviewer/invitations", label: "Invitations", icon: Icons.inbox },
  { href: "/reviewer/assignments", label: "Assignments", icon: Icons.clipboard },
  { href: "/reviewer/completed", label: "Completed", icon: Icons.history },
]

const editorialLinks = [
  { href: "/editorial", label: "Dashboard", icon: Icons.dashboard },
  { href: "/editorial/submissions", label: "All Submissions", icon: Icons.file },
  { href: "/editorial/reviewers", label: "Reviewer Management", icon: Icons.userPlus },
  { href: "/editorial/decisions", label: "Decisions", icon: Icons.gavel },
  { href: "/editorial/camera-ready", label: "Camera Ready", icon: Icons.fileCheck },
  { href: "/editorial/reports", label: "Reports", icon: Icons.chart },
]

const eventOpsLinks = [
  { href: "/event-ops", label: "Dashboard", icon: Icons.dashboard },
  { href: "/event-ops/conferences", label: "Conferences", icon: Icons.calendar },
  { href: "/event-ops/registrations", label: "Registrations", icon: Icons.ticket },
  { href: "/event-ops/sessions", label: "Sessions", icon: Icons.presentation },
  { href: "/event-ops/qr-scanner", label: "QR Scanner", icon: Icons.qrCode },
  { href: "/event-ops/analytics", label: "Analytics", icon: Icons.chart },
  { href: "/event-ops/settings", label: "Settings", icon: Icons.settings },
]

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: Icons.dashboard },
  { href: "/admin/submissions", label: "Submissions", icon: Icons.file },
  { href: "/admin/users", label: "User Management", icon: Icons.users },
  { href: "/admin/reviewers", label: "Reviewers", icon: Icons.userPlus },
  { href: "/admin/conferences", label: "Conferences", icon: Icons.calendar },
  { href: "/admin/registrations", label: "Registrations", icon: Icons.ticket },
  { href: "/admin/sessions", label: "Sessions", icon: Icons.presentation },
  { href: "/admin/qr-scanner", label: "QR Scanner", icon: Icons.qrCode },
  { href: "/admin/plagiarism", label: "Plagiarism", icon: Icons.search },
  { href: "/admin/analytics", label: "Analytics", icon: Icons.chart },
  { href: "/admin/email-templates", label: "Email Templates", icon: Icons.mail },
  { href: "/admin/marketplace", label: "Marketplace", icon: Icons.shoppingBag },
  { href: "/admin/billing", label: "Billing", icon: Icons.creditCard },
  { href: "/admin/settings", label: "Settings", icon: Icons.settings },
]

const salesTeamLinks = [
  { href: "/admin/registrations/leads", label: "Registration Leads", icon: Icons.ticket },
  { href: "/admin/messaging/inbox", label: "Inbox", icon: Icons.inbox },
  { href: "/admin/messaging/compose", label: "Compose", icon: Icons.fileEdit },
  { href: "/admin/messaging/starred", label: "Starred", icon: Icons.star },
  { href: "/admin/messaging/contacts", label: "Contacts", icon: Icons.users },
]

const messagingLinks = [
  { href: "/admin/messaging/inbox", label: "Inbox", icon: Icons.inbox },
  { href: "/admin/messaging/compose", label: "Compose", icon: Icons.fileEdit },
  { href: "/admin/messaging/starred", label: "Starred", icon: Icons.star },
  { href: "/admin/messaging/contacts", label: "Contacts", icon: Icons.users },
]

const messagingAdminLinks = [
  { href: "/admin/messaging/analytics", label: "Msg Analytics", icon: Icons.chart },
  { href: "/admin/messaging/audit-logs", label: "Audit Logs", icon: Icons.fileText },
  { href: "/admin/messaging/data-sources", label: "Data Sources", icon: Icons.database },
  { href: "/admin/messaging/settings", label: "Msg Settings", icon: Icons.settings },
  { href: "/admin/messaging/users", label: "Sales Team", icon: Icons.users },
]

const whatsappAdminLinks = [
  { href: "/admin/messaging/whatsapp", label: "Configuration", icon: Icons.settings },
  { href: "/admin/messaging/whatsapp/templates", label: "Templates", icon: Icons.layout },
  { href: "/admin/messaging/whatsapp/conversations", label: "Conversations", icon: Icons.messageSquare },
  { href: "/admin/messaging/whatsapp/broadcasts", label: "Broadcasts", icon: Icons.send },
  { href: "/admin/messaging/whatsapp/logs", label: "Logs", icon: Icons.fileText },
]

const newsletterLinks = [
  { href: "/admin/newsletters/campaigns", label: "Campaigns", icon: Icons.send },
  { href: "/admin/newsletters/campaigns/new", label: "New Campaign", icon: Icons.fileEdit },
  { href: "/admin/newsletters/templates", label: "Templates", icon: Icons.layout },
  { href: "/admin/newsletters/groups", label: "Contact Groups", icon: Icons.users },
  { href: "/admin/newsletters/reports", label: "Reports", icon: Icons.chart },
  { href: "/admin/newsletters/settings", label: "Settings", icon: Icons.settings },
]

const salesTeamNewsletterLinks = [
  { href: "/admin/newsletters/campaigns", label: "Campaigns", icon: Icons.send },
  { href: "/admin/newsletters/groups", label: "Contact Groups", icon: Icons.users },
  { href: "/admin/newsletters/reports", label: "Reports", icon: Icons.chart },
]

const salesTeamWhatsAppLinks = [
  { href: "/admin/messaging/whatsapp/conversations", label: "Conversations", icon: Icons.messageSquare },
]

const salesTeamBroadcastLinks = [
  { href: "/admin/messaging/whatsapp/broadcasts", label: "Broadcasts", icon: Icons.send },
]

const campusPartnerAdminLinks = [
  { href: "/campus-partner", label: "Dashboard", icon: Icons.dashboard },
  { href: "/campus-partner/profile", label: "Profile", icon: Icons.user },
  { href: "/campus-partner/activity-plan", label: "Activity Plan", icon: Icons.clipboard },
  { href: "/campus-partner/analytics", label: "Analytics", icon: Icons.chart },
  { href: "/campus-partner/faculty", label: "Faculty", icon: Icons.users },
  { href: "/campus-partner/students", label: "Students", icon: Icons.graduationCap },
  { href: "/campus-partner/invitations", label: "Invitations", icon: Icons.send },
  { href: "/campus-partner/conferences", label: "Conferences", icon: Icons.calendar },
  { href: "/campus-partner/events", label: "Events", icon: Icons.presentation },
  { href: "/campus-partner/publications", label: "Publications", icon: Icons.book },
  { href: "/campus-partner/inbox", label: "Inbox", icon: Icons.inbox },
  { href: "/campus-partner/notifications", label: "Notifications", icon: Icons.bell },
  { href: "/campus-partner/settings", label: "Settings", icon: Icons.settings },
]

const campusPartnerPortalLinks = [
  { href: "/faculty-portal", label: "Faculty Portal", icon: Icons.graduationCap, external: true },
  { href: "/student-portal", label: "Student Portal", icon: Icons.users, external: true },
]

const facultyLinks = [
  { href: "/faculty", label: "Dashboard", icon: Icons.dashboard },
  { href: "/faculty/courses", label: "My Courses", icon: Icons.book },
  { href: "/faculty/students", label: "My Students", icon: Icons.users },
  { href: "/faculty/publications", label: "Publications", icon: Icons.fileText },
  { href: "/faculty/certifications", label: "Certifications", icon: Icons.award },
  { href: "/faculty/profile", label: "Profile", icon: Icons.user },
]

const studentLinks = [
  { href: "/student", label: "Dashboard", icon: Icons.dashboard },
  { href: "/student/courses", label: "My Courses", icon: Icons.book },
  { href: "/student/assignments", label: "Assignments", icon: Icons.clipboard },
  { href: "/student/achievements", label: "Achievements", icon: Icons.trophy },
  { href: "/student/profile", label: "Profile", icon: Icons.user },
]

const superAdminLinks = [
  { href: "/super-admin", label: "Dashboard", icon: Icons.dashboard },
  { href: "/super-admin/organizations", label: "Organizations", icon: Icons.building },
  { href: "/super-admin/plans", label: "Plans", icon: Icons.package },
  { href: "/super-admin/modules", label: "Modules", icon: Icons.boxes },
  { href: "/super-admin/billing", label: "Billing", icon: Icons.creditCard },
  { href: "/super-admin/analytics", label: "Analytics", icon: Icons.chart },
  { href: "/super-admin/registrations", label: "Registrations", icon: Icons.clipboard },
  { href: "/admin/monitoring", label: "Monitoring", icon: Icons.activity },
  { href: "/super-admin/rbac", label: "RBAC", icon: Icons.shield },
  { href: "/super-admin/payment-gateways", label: "Payment Gateways", icon: Icons.wallet },
  { href: "/super-admin/tax", label: "Tax Administration", icon: Icons.fileText },
  { href: "/super-admin/domains", label: "Domains", icon: Icons.globe },
  { href: "/super-admin/partners", label: "Partners", icon: Icons.handshake },
  { href: "/super-admin/credentials", label: "Credentials", icon: Icons.key },
  { href: "/super-admin/support", label: "Support", icon: Icons.ticket },
  { href: "/super-admin/knowledge-base", label: "Knowledge Base", icon: Icons.book },
  { href: "/super-admin/alerts", label: "Alerts", icon: Icons.bell },
  { href: "/super-admin/settings", label: "Settings", icon: Icons.settings },
]

function SidebarNavItem({
  link,
  isActive,
  isCollapsed,
}: {
  link: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }
  isActive: boolean
  isCollapsed: boolean
}) {
  const Icon = link.icon

  const buttonContent = (
    <Button
      variant={isActive ? "secondary" : "ghost"}
      className={cn(
        "w-full justify-start gap-3",
        isActive && "bg-secondary font-medium",
        isCollapsed && "justify-center px-2",
      )}
      asChild
    >
      <Link href={link.href}>
        <Icon className={cn("size-5", isCollapsed && "size-6")} />
        {!isCollapsed && <span>{link.label}</span>}
      </Link>
    </Button>
  )

  if (isCollapsed) {
    return (
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>
          <span className="w-full">{buttonContent}</span>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={16}>
          {link.label}
        </TooltipContent>
      </Tooltip>
    )
  }

  return buttonContent
}

function SidebarContent({
  user,
  isCollapsed = false,
  salesTeamPermissions = {},
}: SidebarProps & { isCollapsed?: boolean }) {
  const pathname = usePathname()
  const { userRole: role } = useRole()
  const { currentModuleId } = useModule()

  const isSuperAdmin = pathname.startsWith("/super-admin")
  const subscribedModules = user.organization?.subscribedModules || ["module-cms"]

  const canAccessModules = isSuperAdmin || user.role === "ADMIN"

  const isCampusPartnerAdmin =
    currentModuleId === "module-campus-partner" &&
    !pathname.startsWith("/faculty") &&
    !pathname.startsWith("/student") &&
    !pathname.startsWith("/faculty-portal") &&
    !pathname.startsWith("/student-portal")

  const getHomeDashboardUrl = (): string => {
    if (isSuperAdmin) return "/super-admin"

    switch (role) {
      case "SUPER_ADMIN":
        return "/super-admin"
      case "ADMIN":
        return "/admin"
      case "SALES_TEAM":
        return "/admin/messaging/inbox"
      case "REVIEWER":
        return "/reviewer"
      case "EDITORIAL":
        return "/editorial"
      case "EVENT_OPS":
      case "EVENT_MANAGER": // Added EVENT_MANAGER role
        return "/event-ops"
      default:
        return "/dashboard" // Author/default
    }
  }

  const homeDashboardUrl = getHomeDashboardUrl()

  let navigationLinks: typeof authorLinks = []
  let sectionTitle = ""

  if (role === "SALES_TEAM") {
    sectionTitle = "Sales Team"
    navigationLinks = salesTeamLinks
  } else if (isSuperAdmin) {
    sectionTitle = "Platform Administration"
    navigationLinks = superAdminLinks
  } else if (currentModuleId === "module-cms") {
    if (role === "ADMIN") {
      sectionTitle = "Conference Administration"
      navigationLinks = adminLinks
    } else if (role === "EVENT_OPS" || role === "EVENT_MANAGER") {
      // Added EVENT_MANAGER role
      sectionTitle = "Event Operations"
      navigationLinks = eventOpsLinks
    } else if (role === "EDITORIAL") {
      sectionTitle = "Editorial Management"
      navigationLinks = editorialLinks
    } else if (role === "REVIEWER") {
      sectionTitle = "Reviewer Dashboard"
      navigationLinks = reviewerLinks
    } else {
      sectionTitle = "Author Dashboard"
      navigationLinks = user.isRegistrationPaid ? authorLinks : authorLinksPrePayment
    }
  } else if (currentModuleId === "module-campus-partner") {
    sectionTitle = "Campus Partner"

    const isFaculty = pathname.startsWith("/faculty")
    const isStudent = pathname.startsWith("/student")

    if (isFaculty) {
      navigationLinks = facultyLinks
      sectionTitle = "Faculty Portal"
    } else if (isStudent) {
      navigationLinks = studentLinks
      sectionTitle = "Student Portal"
    } else if (role === "ADMIN" || role === "EVENT_OPS" || role === "EVENT_MANAGER") {
      // Added EVENT_MANAGER role
      navigationLinks = campusPartnerAdminLinks
    } else {
      navigationLinks = campusPartnerAdminLinks
    }
  }

  const isAdmin = (role === "ADMIN" || user.role === "ADMIN") && role !== "SALES_TEAM"

  const salesTeamHasNewsletterAccess = role === "SALES_TEAM" && salesTeamPermissions.newsletter_access
  const salesTeamHasWhatsAppAccess = role === "SALES_TEAM" && salesTeamPermissions.whatsapp_access
  const salesTeamHasBroadcastAccess = role === "SALES_TEAM" && salesTeamPermissions.broadcast_access

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex h-full flex-col">
        <div className={cn("flex items-center border-b h-16", isCollapsed ? "justify-center px-2" : "px-4")}>
          <Link href={homeDashboardUrl} className="flex items-center">
            <Logo
              size={isCollapsed ? "sm" : "md"}
              tenantName={isSuperAdmin ? "Platform" : user.organization?.brandName}
              tenantLogoUrl={isSuperAdmin ? undefined : user.organization?.logoUrl || undefined}
            />
          </Link>
        </div>

        <ScrollArea className="flex-1 px-3 py-4">
          {!isCollapsed && (
            <div className="mb-2 px-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{sectionTitle}</p>
            </div>
          )}
          <nav className="flex flex-col gap-1">
            {navigationLinks.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
              return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
            })}
          </nav>

          {isAdmin && currentModuleId === "module-cms" && !isSuperAdmin && (
            <>
              <div className="my-4 border-t" />
              {!isCollapsed && (
                <div className="mb-2 px-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Messaging</p>
                </div>
              )}
              <nav className="flex flex-col gap-1">
                {messagingLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
              </nav>

              {!isCollapsed && (
                <div className="mt-3 mb-2 px-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Messaging Admin
                  </p>
                </div>
              )}
              {isCollapsed && <div className="my-2 border-t" />}
              <nav className="flex flex-col gap-1">
                {messagingAdminLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
              </nav>

              {!isCollapsed && (
                <div className="mt-3 mb-2 px-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">WhatsApp</p>
                </div>
              )}
              {isCollapsed && <div className="my-2 border-t" />}
              <nav className="flex flex-col gap-1">
                {whatsappAdminLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
              </nav>

              <div className="my-4 border-t" />
              {!isCollapsed && (
                <div className="mb-2 px-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Newsletters</p>
                </div>
              )}
              <nav className="flex flex-col gap-1">
                {newsletterLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
              </nav>
            </>
          )}

          {(salesTeamHasWhatsAppAccess || salesTeamHasBroadcastAccess) && currentModuleId === "module-cms" && !isSuperAdmin && (
            <>
              <div className="my-4 border-t" />
              {!isCollapsed && (
                <div className="mb-2 px-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">WhatsApp</p>
                </div>
              )}
              <nav className="flex flex-col gap-1">
                {salesTeamHasWhatsAppAccess && salesTeamWhatsAppLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
                {salesTeamHasBroadcastAccess && salesTeamBroadcastLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
              </nav>
            </>
          )}

          {salesTeamHasNewsletterAccess && currentModuleId === "module-cms" && !isSuperAdmin && (
            <>
              <div className="my-4 border-t" />
              {!isCollapsed && (
                <div className="mb-2 px-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Newsletters</p>
                </div>
              )}
              <nav className="flex flex-col gap-1">
                {salesTeamNewsletterLinks.map((link) => {
                  const isActive = pathname === link.href || pathname.startsWith(link.href + "/")
                  return <SidebarNavItem key={link.href} link={link} isActive={isActive} isCollapsed={isCollapsed} />
                })}
              </nav>
            </>
          )}

          {canAccessModules && !isSuperAdmin && subscribedModules.length > 1 && !isCollapsed && (
            <>
              <div className="my-4 border-t" />
              <div className="mb-2 px-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Other Modules</p>
              </div>
              <nav className="flex flex-col gap-1">
                <Link href="/modules">
                  <Button variant="ghost" className="w-full justify-start gap-3">
                    <Icons.grid className="size-5" />
                    <span>All Modules</span>
                  </Button>
                </Link>
              </nav>
            </>
          )}

          {isCampusPartnerAdmin && !isCollapsed && (
            <>
              <div className="my-4 border-t" />
              <div className="mb-2 px-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">User Portals</p>
              </div>
              <nav className="flex flex-col gap-1">
                {campusPartnerPortalLinks.map((link) => {
                  const Icon = link.icon
                  return (
                    <Link key={link.href} href={link.href} target="_blank">
                      <Button variant="ghost" className="w-full justify-start gap-3">
                        <Icon className="size-5" />
                        <span>{link.label}</span>
                        <Icons.externalLink className="ml-auto size-3 text-muted-foreground" />
                      </Button>
                    </Link>
                  )
                })}
              </nav>
            </>
          )}
        </ScrollArea>
      </div>
    </TooltipProvider>
  )
}

export function DashboardSidebar({ user, salesTeamPermissions, isCollapsed = false, onCollapsedChange }: SidebarProps) {
  const [internalCollapsed, setInternalCollapsed] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  // Use external state if provided, otherwise use internal
  const collapsed = onCollapsedChange ? isCollapsed : internalCollapsed
  const setCollapsed = onCollapsedChange || setInternalCollapsed

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 hidden h-screen border-r bg-background transition-all duration-300 lg:block",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <SidebarContent user={user} isCollapsed={collapsed} salesTeamPermissions={salesTeamPermissions} />

        {/* Collapse Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute -right-3 top-20 z-50 size-6 rounded-full border bg-background"
          onClick={() => setCollapsed(!collapsed)}
        >
          <Icons.chevronLeft className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="fixed left-4 top-4 z-50 lg:hidden">
            <Icons.menu className="size-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent user={user} salesTeamPermissions={salesTeamPermissions} />
        </SheetContent>
      </Sheet>
    </>
  )
}

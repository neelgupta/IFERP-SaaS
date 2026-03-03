"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  User,
  CalendarRange,
  BarChart3,
  GraduationCap,
  Users,
  Mail,
  Calendar,
  Trophy,
  FileText,
  Bell,
  Settings,
  ExternalLink,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"

const mainNavItems = [
  { href: "/campus-partner", label: "Dashboard", icon: LayoutDashboard },
  { href: "/campus-partner/profile", label: "Profile", icon: User },
  { href: "/campus-partner/activity-plan", label: "Activity Plan", icon: CalendarRange },
  { href: "/campus-partner/analytics", label: "Analytics", icon: BarChart3 },
]

const managementItems = [
  { href: "/campus-partner/faculty", label: "Faculty", icon: GraduationCap },
  { href: "/campus-partner/students", label: "Students", icon: Users },
  { href: "/campus-partner/invitations", label: "Invitations", icon: Mail },
]

const programItems = [
  { href: "/campus-partner/conferences", label: "Conferences", icon: Calendar },
  { href: "/campus-partner/events", label: "Events", icon: Trophy },
  { href: "/campus-partner/publications", label: "Publications", icon: FileText },
]

const systemItems = [
  { href: "/campus-partner/notifications", label: "Notifications", icon: Bell },
  { href: "/campus-partner/inbox", label: "Inbox", icon: Mail },
  { href: "/campus-partner/settings", label: "Settings", icon: Settings },
]

const portalLinks = [
  { href: "/faculty-portal", label: "Faculty Portal", icon: GraduationCap, external: true },
  { href: "/student-portal", label: "Student Portal", icon: Users, external: true },
]

export function CampusPartnerNav() {
  const pathname = usePathname()

  return (
    <nav className="space-y-6">
      {/* Main Navigation */}
      <div className="space-y-1">
        {mainNavItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              pathname === item.href
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </div>

      <Separator />

      {/* Management */}
      <div className="space-y-1">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Management</p>
        {managementItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              pathname === item.href
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </div>

      <Separator />

      {/* Programs */}
      <div className="space-y-1">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Programs</p>
        {programItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              pathname === item.href || pathname.startsWith(item.href + "/")
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </div>

      <Separator />

      {/* System */}
      <div className="space-y-1">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">System</p>
        {systemItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              pathname === item.href
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
      </div>

      <Separator />

      <div className="space-y-1">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">User Portals</p>
        {portalLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            target="_blank"
            className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <div className="flex items-center gap-3">
              <item.icon className="h-4 w-4" />
              {item.label}
            </div>
            <ExternalLink className="h-3 w-3" />
          </Link>
        ))}
      </div>
    </nav>
  )
}

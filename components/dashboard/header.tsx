"use client"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { ProfileProgressAvatar } from "@/components/ui/profile-progress-avatar"
import { useToast } from "@/hooks/use-toast"
import { Icons } from "@/components/icons"
import { useModule } from "@/lib/contexts/module-context"
import { ModuleSwitcher } from "@/components/modules/module-switcher"
import type { SessionUser } from "@/lib/auth"
import { isEventOpsRole } from "@/lib/role-utils"

interface HeaderProps {
  user:
    | SessionUser
    | {
        id?: string
        firstName?: string
        lastName?: string
        email: string
        role: string
        organization?: {
          subscribedModules?: string[]
        }
      }
}

// Calculate profile completion using same logic as AuthorProfileSection
interface AuthorProfileData {
  salutation?: string
  firstName?: string
  lastName?: string
  country?: string
  phone?: string
  userType?: string
  course?: string
  university?: string
  institution?: string
  courseStatus?: string
  expectedCompletionYear?: number
  completionYear?: number
  totalYearsExperience?: number
  currentOrganization?: string
  designation?: string
  workCountry?: string
  workState?: string
  currentJobExperience?: number
  researchAreas?: { id: string }[]
}

const calculateProfileCompletion = (profileData: AuthorProfileData | null): number => {
  if (!profileData) return 0

  let completed = 0

  // Personal Info (40%)
  if (profileData.salutation) completed += 5
  if (profileData.firstName) completed += 10
  if (profileData.lastName) completed += 10
  if (profileData.country) completed += 10
  if (profileData.phone) completed += 5

  // User Type (5%)
  if (profileData.userType) completed += 5

  // Conditional fields based on user type (45%)
  if (profileData.userType === "STUDENT") {
    if (profileData.course) completed += 8
    if (profileData.university) completed += 8
    if (profileData.institution) completed += 7
    if (profileData.courseStatus === "PURSUING" ? profileData.expectedCompletionYear : profileData.completionYear) completed += 7
  } else if (profileData.userType === "PROFESSIONAL") {
    if (profileData.totalYearsExperience !== undefined) completed += 5
    if (profileData.currentOrganization) completed += 10
    if (profileData.designation) completed += 8
    if (profileData.workCountry && profileData.workState) completed += 7
    if (profileData.currentJobExperience !== undefined) completed += 5
  }

  // Research Areas (10%)
  if (profileData.researchAreas && profileData.researchAreas.length > 0) completed += 10

  return Math.min(completed, 100)
}

const roleDisplayNames: Record<string, string> = {
  ADMIN: "Admin",
  EVENT_OPS: "Event Ops",
  EVENT_MANAGER: "Event Ops",
  EDITORIAL: "Editorial",
  AUTHOR: "Author",
  REVIEWER: "Reviewer",
  SALES_TEAM: "Sales",
}

export function DashboardHeader({ user }: HeaderProps) {
  const router = useRouter()
  const { toast } = useToast()
  const { moduleName, currentModuleId } = useModule()
  const showProgress = user.role === "AUTHOR"
  
  // State for author profile data (only used for AUTHOR role)
  const [authorProfileData, setAuthorProfileData] = useState<AuthorProfileData | null>(null)
  
  // Fetch author profile data for completion calculation
  useEffect(() => {
    if (showProgress) {
      fetch("/api/author/profile")
        .then((res) => res.json())
        .then((data) => {
          if (data && !data.error) {
            setAuthorProfileData(data)
          }
        })
        .catch((err) => console.error("Failed to fetch author profile:", err))
    }
  }, [showProgress])
  
  const profileCompletion = calculateProfileCompletion(authorProfileData)

  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"

  const getSettingsUrl = () => {
    if (user.role === "ADMIN" || user.role === "SUPERADMIN") {
      return "/admin/settings"
    }
    if (isEventOpsRole(user.role)) {
      return "/event-ops/settings"
    }
    return "/settings"
  }

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      })

      if (response.ok) {
        router.push("/login")
        router.refresh()
      } else {
        toast({
          title: "Error",
          description: "Failed to sign out. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Logout error:", error)
      router.push("/login")
    }
  }

  return (
    <header className="sticky top-0 z-50 h-16 border-b bg-background relative isolate">
      <div className="flex h-full items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-3">
          <ModuleSwitcher user={user as SessionUser} currentModule={currentModuleId} />
          <div className="hidden lg:block h-6 w-px bg-border" />
          <h1 className="text-xl font-semibold tracking-tight">{moduleName}</h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <Badge variant="secondary" className="hidden sm:flex font-medium">
            {roleDisplayNames[user.role] || user.role}
          </Badge>
          <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-10 sm:w-10" asChild>
            <Link href="/notifications">
              <Icons.bell />
              <span className="sr-only">Notifications</span>
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger className="relative h-9 w-9 sm:h-11 sm:w-11 rounded-full p-0 focus-visible:ring-2 focus-visible:ring-ring cursor-pointer focus:outline-none">
              {showProgress ? (
                <ProfileProgressAvatar
                  initials={initials}
                  percentage={profileCompletion}
                  size="md"
                  showTooltip={false}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                  {initials}
                </div>
              )}
              <span className="sr-only">Open user menu</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56" sideOffset={8}>
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  {showProgress && profileCompletion < 100 && (
                    <div className="flex items-center gap-2 pt-1">
                      <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            profileCompletion >= 80
                              ? "bg-green-500"
                              : profileCompletion >= 50
                                ? "bg-amber-500"
                                : "bg-red-500"
                          }`}
                          style={{ width: `${profileCompletion}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{profileCompletion}%</span>
                    </div>
                  )}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/profile" className="cursor-pointer">
                  <span className="mr-2">
                    <Icons.user />
                  </span>
                  Profile
                  {showProgress && profileCompletion < 100 && (
                    <span className="ml-auto text-xs text-muted-foreground">Incomplete</span>
                  )}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={getSettingsUrl()} className="cursor-pointer">
                  <span className="mr-2">
                    <Icons.settings />
                  </span>
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <span className="mr-2">
                  <Icons.logout />
                </span>
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

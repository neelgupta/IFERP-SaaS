"use client"

import { useRole } from "@/lib/contexts/role-context"
import { useRouter, usePathname } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"

const roleLabels = {
  AUTHOR: "Author",
  REVIEWER: "Reviewer",
  ADMIN: "Admin",
  EDITORIAL: "Editorial",
  EVENT_OPS: "Event Ops",
}

const roleColors = {
  AUTHOR: "text-blue-600",
  REVIEWER: "text-purple-600",
  ADMIN: "text-red-600",
  EDITORIAL: "text-green-600",
  EVENT_OPS: "text-orange-600",
}

export function RoleSwitcher() {
  const { userRoles, activeRole, setActiveRole } = useRole()
  const router = useRouter()
  const pathname = usePathname()

  if (userRoles.length <= 1) {
    return null
  }

  const handleRoleSwitch = (role: typeof activeRole) => {
    console.log("[v0] Switching role from", activeRole, "to", role)
    setActiveRole(role)

    const roleRoutes: Record<typeof role, string> = {
      AUTHOR: "/author",
      REVIEWER: "/reviewer",
      ADMIN: "/admin",
      EDITORIAL: "/editorial",
      EVENT_OPS: "/event-ops",
    }

    const targetRoute = roleRoutes[role]

    if (!pathname.startsWith(targetRoute)) {
      console.log("[v0] Navigating to", targetRoute)
      router.push(targetRoute)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <span className={roleColors[activeRole]}>{roleLabels[activeRole]}</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Switch Role</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {userRoles.map((role) => (
          <DropdownMenuItem
            key={role}
            onClick={() => handleRoleSwitch(role)}
            className={activeRole === role ? "bg-muted" : "cursor-pointer"}
          >
            <span className={roleColors[role]}>{roleLabels[role]}</span>
            {activeRole === role && <span className="ml-auto text-xs">✓</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

"use client"

import { useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Grid3x3, Check, Building2, BookOpen, BarChart3 } from "lucide-react"
import type { SessionUser } from "@/lib/auth"

interface ModuleSwitcherProps {
  user: SessionUser
  currentModule?: string
}

const moduleIcons = {
  "module-cms": BarChart3,
  "module-campus-partner": Building2,
  "module-journal": BookOpen,
}

const moduleNames = {
  "module-cms": "Conference Management",
  "module-campus-partner": "Campus Partner",
  "module-journal": "Journal Management",
}

const modulePaths = {
  "module-cms": "/admin",
  "module-campus-partner": "/campus-partner",
  "module-journal": "/journal",
}

export function ModuleSwitcher({ user, currentModule }: ModuleSwitcherProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const subscribedModules = user.organization?.subscribedModules || []

  const isSuperAdminPath = pathname.startsWith("/super-admin")
  const canAccessModules = isSuperAdminPath || user.role === "ADMIN"

  // Don't show switcher if not authorized or only one module
  if (!canAccessModules || subscribedModules.length <= 1) {
    return null
  }

  const currentModuleName = currentModule ? moduleNames[currentModule as keyof typeof moduleNames] : "Modules"
  const CurrentIcon = currentModule ? moduleIcons[currentModule as keyof typeof moduleIcons] : Grid3x3

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 bg-transparent">
          <CurrentIcon className="size-4" />
          <span className="hidden md:inline">{currentModuleName}</span>
          <Grid3x3 className="size-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 z-[100]">
        <DropdownMenuLabel>Switch Module</DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => router.push("/modules")}>
          <Grid3x3 className="mr-2 size-4" />
          <span>All Modules</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {subscribedModules.map((moduleId) => {
          const ModuleIcon = moduleIcons[moduleId as keyof typeof moduleIcons] || Grid3x3
          const moduleName = moduleNames[moduleId as keyof typeof moduleNames] || moduleId
          const modulePath = modulePaths[moduleId as keyof typeof modulePaths] || "/"
          const isActive = currentModule === moduleId

          return (
            <DropdownMenuItem
              key={moduleId}
              onClick={() => {
                router.push(modulePath)
                setOpen(false)
              }}
              className="cursor-pointer"
            >
              <ModuleIcon className="mr-2 size-4" />
              <span className="flex-1">{moduleName}</span>
              {isActive && <Check className="size-4 text-primary" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

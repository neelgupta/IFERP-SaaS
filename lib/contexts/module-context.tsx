"use client"

import { usePathname } from "next/navigation"
import { createContext, useContext, useMemo, type ReactNode } from "react"

interface ModuleContextValue {
  moduleName: string
  moduleIcon?: string
  currentModuleId?: string
}

const ModuleContext = createContext<ModuleContextValue>({
  moduleName: "Conference Management",
  currentModuleId: "module-cms",
})

export function useModule() {
  return useContext(ModuleContext)
}

function getModuleFromPath(pathname: string): { name: string; id: string } {
  // Remove trailing slashes
  const path = pathname.replace(/\/$/, "")

  if (path.startsWith("/campus-partner")) {
    return { name: "Campus Partner", id: "module-campus-partner" }
  }

  if (path.startsWith("/faculty")) {
    return { name: "Faculty Portal", id: "module-campus-partner" }
  }

  if (path.startsWith("/student")) {
    return { name: "Student Portal", id: "module-campus-partner" }
  }

  if (path.startsWith("/journal")) {
    return { name: "Journal Management", id: "module-journal" }
  }

  if (path === "/modules") {
    return { name: "Modules", id: "modules" }
  }

  // Conference Management System (default)
  if (path === "/admin" || path === "/admin/dashboard") {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/admin/")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/event-manager")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/editorial")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/reviewer")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/submissions")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/calendar")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/certificates")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/conference-passes")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  if (path.startsWith("/checkout")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  // Shared routes (profile, settings, notifications)
  if (path.startsWith("/profile") || path.startsWith("/settings") || path.startsWith("/notifications")) {
    return { name: "Conference Management", id: "module-cms" }
  }

  return { name: "Conference Management", id: "module-cms" }
}

export function ModuleProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  const value = useMemo(() => {
    const moduleInfo = getModuleFromPath(pathname)
    return {
      moduleName: moduleInfo.name,
      currentModuleId: moduleInfo.id,
    }
  }, [pathname])

  return <ModuleContext.Provider value={value}>{children}</ModuleContext.Provider>
}

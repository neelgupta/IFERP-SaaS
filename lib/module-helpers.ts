import type { SessionUser } from "./auth"

export interface ModuleInfo {
  id: string
  name: string
  description: string
  icon: string
  basePath: string
  isAvailable: boolean
}

export function getModuleInfo(user: SessionUser): ModuleInfo[] {
  const subscribedModules = user.organization?.subscribedModules || []
  const modules: ModuleInfo[] = []

  // Conference Management System
  if (subscribedModules.includes("module-cms")) {
    modules.push({
      id: "module-cms",
      name: "Conference Management",
      description: "Manage conferences, submissions, and reviews",
      icon: "presentation",
      basePath: getRoleBasePath(user.role),
      isAvailable: true,
    })
  }

  // Campus Partner Program
  if (subscribedModules.includes("module-campus-partner")) {
    const isFaculty = user.groups?.some((g) => g.moduleId === "module-campus-partner" && g.moduleRole === "FACULTY")
    const isStudent = user.groups?.some((g) => g.moduleId === "module-campus-partner" && g.moduleRole === "STUDENT")
    const isPartnerAdmin = user.groups?.some(
      (g) => g.moduleId === "module-campus-partner" && g.moduleRole === "CAMPUS_PARTNER_ADMIN",
    )

    modules.push({
      id: "module-campus-partner",
      name: "Campus Partner",
      description: "Manage institutional partnerships",
      icon: "school",
      basePath: isPartnerAdmin
        ? "/campus-partner"
        : isFaculty
          ? "/faculty"
          : isStudent
            ? "/student"
            : "/campus-partner",
      isAvailable: true,
    })
  }

  // Journal Management System
  if (subscribedModules.includes("module-journal")) {
    modules.push({
      id: "module-journal",
      name: "Journal Management",
      description: "Manage journals and publications",
      icon: "book",
      basePath: "/journal",
      isAvailable: true,
    })
  }

  return modules
}

function getRoleBasePath(role: string): string {
  if (role === "ADMIN") return "/admin"
  if (role === "EVENT_OPS") return "/event-ops"
  if (role === "EDITORIAL") return "/editorial"
  if (role === "REVIEWER") return "/reviewer"
  return "/dashboard"
}

export function getDefaultModulePath(user: SessionUser): string {
  const modules = getModuleInfo(user)

  // If only one module, go directly there
  if (modules.length === 1) {
    return modules[0].basePath
  }

  // Multiple modules, show module dashboard
  return "/modules"
}

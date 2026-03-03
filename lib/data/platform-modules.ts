export type ModulePricingModel = "PRIMARY" | "ADDON" | "COMING_SOON"
export type ModuleCategory = "PRIMARY_MODULE" | "ADDON" | "COMING_SOON"
export type ModuleStatus = "PRODUCTION" | "BETA" | "ALPHA" | "COMING_SOON"

export interface PlatformModule {
  id: string
  name: string
  slug: string
  description: string
  price: number // Base monthly price (can be overridden by super admin)
  pricingModel: ModulePricingModel
  category: ModuleCategory
  isActive: boolean
  status: ModuleStatus
  requiredModules: string[] // Dependencies
  incompatibleModules?: string[] // Modules that can't be used together
  features: string[]
  icon?: string
  createdAt: string
  restrictedToOrganizations?: string[] // If set, module only visible to these org slugs (empty = all orgs)
}

export const PLATFORM_MODULES: PlatformModule[] = [
  {
    id: "module-cms",
    name: "Conference Management System",
    slug: "conference-management",
    description:
      "Complete conference management platform with submissions, reviews, sessions, certificates, and plagiarism detection",
    price: 299, // Changed from 0 to 299 - now a paid primary module
    pricingModel: "PRIMARY", // Changed from INCLUDED to PRIMARY
    category: "PRIMARY_MODULE", // Added category
    isActive: true,
    status: "PRODUCTION",
    requiredModules: [],
    features: [
      "Conference creation and management",
      "Paper submission workflow",
      "Peer review management",
      "Session scheduling and virtual events",
      "Certificate generation and QR verification",
      "Plagiarism detection",
      "Email template customization",
      "Payment gateway integration",
      "Registration management",
      "Multi-track support",
      "Editorial screening",
      "Author dashboards",
      "Reviewer portals",
    ],
    icon: "Calendar",
    createdAt: "2024-01-01T00:00:00Z",
  },
  {
    id: "module-campus-partner",
    name: "Campus Partner Program",
    slug: "campus-partner",
    description:
      "Academic institution partnership management with faculty development, student engagement, and SDG-aligned research tracking across multiple subscription tiers",
    price: 200,
    pricingModel: "ADDON", // Changed from PRIMARY to ADDON to show badge
    category: "PRIMARY_MODULE", // Keep as PRIMARY_MODULE so it shows in main section (can work standalone)
    isActive: true,
    status: "BETA",
    requiredModules: [], // No required modules - can be used standalone
    restrictedToOrganizations: ["iferp-default"], // Only visible to IFERP organization
    features: [
      "Institution partnership applications",
      "Multi-tier subscription plans (Spark, Rise, Excel, Global)",
      "Regional pricing (3 zones)",
      "Faculty member management and invitations",
      "Student member management and invitations",
      "Course creation and enrollment tracking",
      "SDG-aligned publication submissions",
      "Benefit usage tracking and analytics",
      "Certificate and achievement management",
      "Partnership dashboard with KPIs",
      "Faculty development program (IFDP) tracking",
      "OBE workshop management",
      "Plagiarism check allocation",
      "Academic event registration",
      "Conference discount management",
      "Scholarship tracking",
      "Co-hosting opportunities",
      "Resume builder account allocation",
    ],
    icon: "GraduationCap",
    createdAt: "2025-01-10T00:00:00Z",
  },
  {
    id: "module-journal",
    name: "Journal Management System",
    slug: "journal-management",
    description:
      "Scholarly journal publication workflow with article submissions, peer review, editorial workflows, and DOI assignment",
    price: 150, // Base monthly price
    pricingModel: "PRIMARY", // Changed from ADDON to PRIMARY
    category: "PRIMARY_MODULE", // Added category
    isActive: false,
    status: "COMING_SOON",
    requiredModules: [],
    features: [
      "Article submission portal",
      "Multi-round peer review",
      "Editorial decision workflow",
      "DOI registration integration",
      "Publication scheduling",
      "Issue management",
      "Manuscript tracking",
      "Author revision management",
      "Plagiarism checking",
    ],
    icon: "BookOpen",
    createdAt: "2024-12-01T00:00:00Z",
  },
]

export const getPlatformModule = (moduleId: string) => {
  return PLATFORM_MODULES.find((module) => module.id === moduleId)
}

export const getActivePlatformModules = () => {
  return PLATFORM_MODULES.filter((module) => module.isActive)
}

export const getPrimaryModules = (organizationSlug?: string) => {
  return PLATFORM_MODULES.filter((module) => {
    if (module.category !== "PRIMARY_MODULE" || !module.isActive) return false
    // If module has restrictions, check if org is in the allowed list
    if (module.restrictedToOrganizations && module.restrictedToOrganizations.length > 0) {
      return organizationSlug ? module.restrictedToOrganizations.includes(organizationSlug) : false
    }
    return true
  })
}

export const getAddonModules = (organizationSlug?: string) => {
  return PLATFORM_MODULES.filter((module) => {
    if (module.category !== "ADDON" || !module.isActive) return false
    // If module has restrictions, check if org is in the allowed list
    if (module.restrictedToOrganizations && module.restrictedToOrganizations.length > 0) {
      return organizationSlug ? module.restrictedToOrganizations.includes(organizationSlug) : false
    }
    return true
  })
}

export const getCompatibleAddons = (subscribedModuleIds: string[]) => {
  return getAddonModules().filter((addon) => {
    // Check if all required modules are subscribed
    return addon.requiredModules.every((required) => subscribedModuleIds.includes(required))
  })
}

export const canSubscribeToModule = (
  moduleId: string,
  currentModules: string[],
): { allowed: boolean; reason?: string } => {
  const module = getPlatformModule(moduleId)
  if (!module) {
    return { allowed: false, reason: "Module not found" }
  }

  if (!module.isActive) {
    return { allowed: false, reason: "Module is not available" }
  }

  // Check if already subscribed
  if (currentModules.includes(moduleId)) {
    return { allowed: false, reason: "Already subscribed to this module" }
  }

  // Check required modules
  const missingRequirements = module.requiredModules.filter((required) => !currentModules.includes(required))
  if (missingRequirements.length > 0) {
    const missingNames = missingRequirements
      .map((id) => getPlatformModule(id)?.name)
      .filter(Boolean)
      .join(", ")
    return {
      allowed: false,
      reason: `Requires: ${missingNames}`,
    }
  }

  // Check incompatible modules
  if (module.incompatibleModules) {
    const conflicts = module.incompatibleModules.filter((incompatible) => currentModules.includes(incompatible))
    if (conflicts.length > 0) {
      const conflictNames = conflicts
        .map((id) => getPlatformModule(id)?.name)
        .filter(Boolean)
        .join(", ")
      return {
        allowed: false,
        reason: `Incompatible with: ${conflictNames}`,
      }
    }
  }

  return { allowed: true }
}

export const getAllModules = () => {
  return PLATFORM_MODULES
}

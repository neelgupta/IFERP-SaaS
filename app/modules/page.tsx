import { redirect } from "next/navigation"
import { getSession, getAvailableModules } from "@/lib/auth"
import { ModuleDashboard } from "@/components/modules/module-dashboard"
import { getModuleInfo } from "@/lib/module-helpers"

export default async function ModulesPage() {
  const user = await getSession()

  if (!user) {
    redirect("/login")
  }

  const availableModules = getAvailableModules(user)

  // If user only has one module, redirect to it
  if (availableModules.length === 1) {
    const moduleInfo = getModuleInfo(user)
    redirect(moduleInfo[0].basePath)
  }

  const modules = getModuleInfo(user)

  return <ModuleDashboard user={user} modules={modules} />
}

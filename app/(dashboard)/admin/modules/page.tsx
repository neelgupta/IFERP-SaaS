"use client"

import { useState } from "react"
import { ModuleManagementCard } from "@/components/admin/module-management-card"
import { getAllModules, getPrimaryModules, getAddonModules } from "@/lib/data/platform-modules"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Layers, Pause, DollarSign } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import useSWR from "swr"

// Mock data - in production, fetch from API
const mockSubscribedModules = ["module-cms"]
const mockSuspendedModules = [
  {
    moduleId: "module-campus-partner",
    suspendedAt: new Date("2025-01-15"),
    deleteAt: new Date("2025-04-15"),
  },
]

// Fetcher for SWR
const fetcher = (url: string) => fetch(url).then((res) => res.json())

export default function ModulesPage() {
  const [subscribedModules, setSubscribedModules] = useState<string[]>(mockSubscribedModules)
  const [suspendedModules, setSuspendedModules] = useState(mockSuspendedModules)
  const [refreshKey, setRefreshKey] = useState(0)

  // Fetch tenant context to get organization slug for module filtering
  const { data: tenantData } = useSWR("/api/tenant", fetcher)
  const organizationSlug = tenantData?.slug || ""

  // Filter modules based on organization (Campus Partner only visible to IFERP)
  const primaryModules = getPrimaryModules(organizationSlug)
  const addonModules = getAddonModules(organizationSlug)

  const activeModules = primaryModules.filter(
    (m) => subscribedModules.includes(m.id) && !suspendedModules.some((s) => s.moduleId === m.id),
  )

  const suspendedModuleDetails = suspendedModules.map((suspended) => {
    const module = getAllModules().find((m) => m.id === suspended.moduleId)
    return { ...suspended, module }
  })

  const totalMonthlyCost = activeModules.reduce((sum, module) => sum + module.price, 0)

  const handleSubscriptionChange = () => {
    setRefreshKey((prev) => prev + 1)
    // In production, refetch the subscription data from API
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Module Management</h1>
        <p className="text-muted-foreground">Manage your platform modules and subscriptions</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Modules</CardTitle>
            <Layers className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeModules.length}</div>
            <p className="text-xs text-muted-foreground">Currently subscribed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Suspended</CardTitle>
            <Pause className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{suspendedModules.length}</div>
            <p className="text-xs text-muted-foreground">Can be reactivated</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Cost</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalMonthlyCost}</div>
            <p className="text-xs text-muted-foreground">Active subscriptions</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">Active Modules</TabsTrigger>
          <TabsTrigger value="available">Available Modules</TabsTrigger>
          <TabsTrigger value="suspended">Suspended ({suspendedModules.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeModules.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Active Modules</CardTitle>
                <CardDescription>Subscribe to modules from the Available Modules tab</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activeModules.map((module) => (
                <ModuleManagementCard
                  key={module.id}
                  module={module}
                  isSubscribed={true}
                  onSubscriptionChange={handleSubscriptionChange}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="available" className="space-y-4">
          <div className="space-y-6">
            <div>
              <h3 className="mb-3 text-lg font-semibold">Primary Modules</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {primaryModules
                  .filter((m) => !subscribedModules.includes(m.id))
                  .map((module) => (
                    <ModuleManagementCard
                      key={module.id}
                      module={module}
                      isSubscribed={false}
                      onSubscriptionChange={handleSubscriptionChange}
                    />
                  ))}
              </div>
            </div>

            <Separator />

            <div>
              <h3 className="mb-3 text-lg font-semibold">Add-on Modules</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {addonModules
                  .filter((m) => !subscribedModules.includes(m.id))
                  .map((module) => (
                    <ModuleManagementCard
                      key={module.id}
                      module={module}
                      isSubscribed={false}
                      onSubscriptionChange={handleSubscriptionChange}
                    />
                  ))}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="suspended" className="space-y-4">
          {suspendedModules.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No Suspended Modules</CardTitle>
                <CardDescription>Suspended modules will appear here</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {suspendedModuleDetails.map(
                (suspended) =>
                  suspended.module && (
                    <ModuleManagementCard
                      key={suspended.moduleId}
                      module={suspended.module}
                      isSubscribed={true}
                      isSuspended={true}
                      suspendedUntil={new Date(suspended.deleteAt)}
                      onSubscriptionChange={handleSubscriptionChange}
                    />
                  ),
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

"use client"

import { useState, useMemo, useEffect } from "react"
import {
  getPrimaryModules,
  getAddonModules,
  getCompatibleAddons,
  type PlatformModule,
} from "@/lib/data/platform-modules"
import { ORGANIZATION_SUBSCRIPTIONS } from "@/lib/data/organization-subscriptions"
import useSWR from "swr"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import Link from "next/link"
import {
  Package,
  AlertCircle,
  Bell,
  LayoutGrid,
  ListIcon,
  Search,
  TableIcon,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Layers,
  Plus,
} from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

type ViewMode = "grid" | "list" | "table"
type FilterStatus = "all" | "subscribed" | "available" | "coming-soon"
type SortField = "name" | "price" | "features" | "status"
type SortDirection = "asc" | "desc"

// Fetcher for SWR
const fetcher = (url: string) => fetch(url).then((res) => res.json())

export default function MarketplacePage() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("marketplace-view") as ViewMode) || "grid"
    }
    return "grid"
  })
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all")
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  // Fetch tenant context to get organization slug for module filtering
  const { data: tenantData } = useSWR("/api/tenant", fetcher)
  const organizationSlug = tenantData?.slug || ""

  // Filter modules based on organization (Campus Partner only visible to IFERP)
  const primaryModules = getPrimaryModules(organizationSlug)
  const addonModules = getAddonModules(organizationSlug)

  const orgSubscription = ORGANIZATION_SUBSCRIPTIONS[0]
  const subscribedModuleIds = orgSubscription.subscribedModules

  const compatibleAddons = getCompatibleAddons(subscribedModuleIds)

  const filterModules = (modules: PlatformModule[]) => {
    return modules.filter((module) => {
      const isSubscribed = subscribedModuleIds.includes(module.id)
      const isComingSoon = module.status === "PLANNING" || module.status === "COMING_SOON"

      const matchesSearch = searchQuery
        ? module.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          module.description.toLowerCase().includes(searchQuery.toLowerCase())
        : true

      const matchesFilter =
        filterStatus === "all" ||
        (filterStatus === "subscribed" && isSubscribed) ||
        (filterStatus === "available" && !isSubscribed && !isComingSoon) ||
        (filterStatus === "coming-soon" && isComingSoon)

      return matchesSearch && matchesFilter
    })
  }

  const filteredPrimaryModules = useMemo(
    () => filterModules(primaryModules),
    [primaryModules, searchQuery, filterStatus],
  )
  const filteredAddonModules = useMemo(() => filterModules(addonModules), [addonModules, searchQuery, filterStatus])

  const handleViewModeChange = (value: string) => {
    if (value) {
      const newMode = value as ViewMode
      setViewMode(newMode)
      if (typeof window !== "undefined") {
        localStorage.setItem("marketplace-view", newMode)
      }
    }
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 ml-1" />
    }
    return sortDirection === "asc" ? <ArrowUp className="h-4 w-4 ml-1" /> : <ArrowDown className="h-4 w-4 ml-1" />
  }

  const totalMonthlyCost = useMemo(() => {
    let total = 0
    subscribedModuleIds.forEach((moduleId) => {
      const module = [...primaryModules, ...addonModules].find((m) => m.id === moduleId)
      if (module) total += module.price
    })
    return total
  }, [subscribedModuleIds, primaryModules, addonModules])

  const renderModuleCard = (module: PlatformModule, isPrimary: boolean) => {
    const isSubscribed = subscribedModuleIds.includes(module.id)
    const isComingSoon = module.status === "PLANNING" || module.status === "COMING_SOON"
    const isCompatible = isPrimary || compatibleAddons.some((a) => a.id === module.id)

    return (
      <Card key={module.id} className={`${isComingSoon ? "border-dashed bg-muted/20" : ""}`}>
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              {isSubscribed && <Badge variant="default">Active</Badge>}
              {!isPrimary && !isCompatible && <Badge variant="outline">Requires Other Module</Badge>}
              {isComingSoon && <Badge variant="outline">Coming Soon</Badge>}
              {module.status === "BETA" && <Badge variant="secondary">Beta</Badge>}
            </div>
            {!isComingSoon && (
              <div className="text-right">
                <div className="text-xl font-bold text-foreground">${module.price}</div>
                <div className="text-xs text-muted-foreground">/month</div>
              </div>
            )}
          </div>

          <h3 className="text-lg font-bold mb-2">{module.name}</h3>
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{module.description}</p>

          {!isPrimary && module.requiredModules.length > 0 && (
            <div className="mb-4 p-2 bg-muted/50 rounded text-xs">
              <span className="text-muted-foreground">Requires: </span>
              {module.requiredModules.map((reqId) => {
                const reqModule = primaryModules.find((m) => m.id === reqId)
                return (
                  <span key={reqId} className="font-medium">
                    {reqModule?.name}
                  </span>
                )
              })}
            </div>
          )}

          {isComingSoon && (
            <div className="mb-4 flex items-start gap-2 text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span className="text-xs">
                {module.status === "PLANNING"
                  ? "This module is in planning phase."
                  : "This module will be available soon."}
              </span>
            </div>
          )}

          {!isComingSoon && module.features.length > 0 && (
            <div className="mb-4">
              <p className="text-sm text-muted-foreground">{module.features.length} features included</p>
            </div>
          )}

          <div className="pt-4 border-t flex gap-2">
            <Button variant="outline" className="flex-1 bg-transparent" asChild>
              <Link href={`/admin/marketplace/${module.slug}`}>View Details</Link>
            </Button>

            {isSubscribed && (
              <Button variant="default" className="flex-1">
                Manage
              </Button>
            )}
            {!isSubscribed && !isComingSoon && isCompatible && (
              <Button className="flex-1">
                <Plus className="h-4 w-4 mr-1" />
                Subscribe
              </Button>
            )}
            {!isSubscribed && !isComingSoon && !isCompatible && (
              <Button className="flex-1" disabled>
                Not Compatible
              </Button>
            )}
            {isComingSoon && (
              <Button variant="outline" className="flex-1 gap-2 bg-transparent">
                <Bell className="h-4 w-4" />
                Notify
              </Button>
            )}
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">Module Marketplace</h1>
            <p className="text-muted-foreground">Extend your platform with additional modules</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search modules..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as FilterStatus)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Filter by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modules</SelectItem>
                <SelectItem value="subscribed">Active</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="coming-soon">Coming Soon</SelectItem>
              </SelectContent>
            </Select>

            <ToggleGroup type="single" value={viewMode} onValueChange={handleViewModeChange} variant="outline">
              <ToggleGroupItem value="grid" aria-label="Grid view">
                <LayoutGrid className="h-4 w-4" />
              </ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="List view">
                <ListIcon className="h-4 w-4" />
              </ToggleGroupItem>
              <ToggleGroupItem value="table" aria-label="Table view">
                <TableIcon className="h-4 w-4" />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                <Layers className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="font-semibold">Your Active Modules</div>
                <div className="text-sm text-muted-foreground">
                  {subscribedModuleIds.length} module{subscribedModuleIds.length !== 1 && "s"} active
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">${totalMonthlyCost}</div>
              <div className="text-sm text-muted-foreground">/month total</div>
            </div>
          </div>
        </Card>
      </div>

      <Tabs defaultValue="primary" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="primary">Primary Modules ({filteredPrimaryModules.length})</TabsTrigger>
          <TabsTrigger value="addons">Add-ons ({filteredAddonModules.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="primary" className="space-y-4">
          <div className="text-sm text-muted-foreground mb-4">
            Primary modules are complete, standalone platforms. You can subscribe to multiple primary modules.
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPrimaryModules.map((module) => renderModuleCard(module, true))}
          </div>
          {filteredPrimaryModules.length === 0 && (
            <Card className="p-12">
              <div className="text-center">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">No primary modules found</h3>
                <p className="text-sm text-muted-foreground">Try adjusting your search criteria</p>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="addons" className="space-y-4">
          <div className="text-sm text-muted-foreground mb-4">
            Add-on modules enhance your primary modules with additional features. Some add-ons require specific primary
            modules.
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredAddonModules.map((module) => renderModuleCard(module, false))}
          </div>
          {filteredAddonModules.length === 0 && (
            <Card className="p-12">
              <div className="text-center">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">No add-ons found</h3>
                <p className="text-sm text-muted-foreground">Try adjusting your search criteria</p>
              </div>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Card className="p-6 mt-8">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 flex-shrink-0">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold mb-2">Need Help Choosing?</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Our team can help you select the right modules for your organization's needs. Contact us for a
              personalized consultation.
            </p>
            <Button variant="outline" size="sm">
              Contact Sales
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

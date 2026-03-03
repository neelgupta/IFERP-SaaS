"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Shield,
  Mail,
  MessageSquare,
  FileText,
  Calendar,
  CreditCard,
  Settings,
  GraduationCap,
  Zap,
  ArrowUpRight,
} from "lucide-react"
import { AVAILABLE_ENDPOINTS, ENDPOINT_CATEGORIES, type MonitoredEndpoint } from "@/lib/monitoring/endpoints-registry"
import { getPlanLimits, getUpgradeSuggestion } from "@/lib/monitoring/plan-limits"

interface EndpointSelectorProps {
  selectedEndpoints: string[]
  onSelectionChange: (endpoints: string[]) => void
  currentPlanId: string
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  authentication: <Shield className="h-4 w-4" />,
  newsletter: <Mail className="h-4 w-4" />,
  messaging: <MessageSquare className="h-4 w-4" />,
  submissions: <FileText className="h-4 w-4" />,
  conferences: <Calendar className="h-4 w-4" />,
  payments: <CreditCard className="h-4 w-4" />,
  admin: <Settings className="h-4 w-4" />,
  "campus-partner": <GraduationCap className="h-4 w-4" />,
}

export function EndpointSelector({ selectedEndpoints, onSelectionChange, currentPlanId }: EndpointSelectorProps) {
  const [expandedCategories, setExpandedCategories] = useState<string[]>(["authentication"])

  const planLimits = getPlanLimits(currentPlanId)
  const upgradePlan = getUpgradeSuggestion(currentPlanId)
  const isUnlimited = planLimits.maxEndpoints === -1
  const usagePercent = isUnlimited ? 0 : (selectedEndpoints.length / planLimits.maxEndpoints) * 100
  const isAtLimit = !isUnlimited && selectedEndpoints.length >= planLimits.maxEndpoints

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((c) => c !== categoryId) : [...prev, categoryId],
    )
  }

  const toggleEndpoint = (endpointId: string) => {
    if (selectedEndpoints.includes(endpointId)) {
      onSelectionChange(selectedEndpoints.filter((e) => e !== endpointId))
    } else if (!isAtLimit) {
      onSelectionChange([...selectedEndpoints, endpointId])
    }
  }

  const getEndpointsByCategory = (categoryId: string): MonitoredEndpoint[] => {
    return AVAILABLE_ENDPOINTS.filter((e) => e.category === categoryId)
  }

  const getSelectedCountByCategory = (categoryId: string): number => {
    return AVAILABLE_ENDPOINTS.filter((e) => e.category === categoryId && selectedEndpoints.includes(e.id)).length
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-500" />
              Monitored Endpoints
            </CardTitle>
            <CardDescription>Select which API endpoints to monitor for uptime and performance</CardDescription>
          </div>
          <Badge variant={isAtLimit ? "destructive" : "secondary"} className="text-sm">
            {selectedEndpoints.length} / {isUnlimited ? "∞" : planLimits.maxEndpoints} endpoints
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Usage Progress */}
        {!isUnlimited && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Usage</span>
              <span className={isAtLimit ? "text-destructive font-medium" : "text-muted-foreground"}>
                {selectedEndpoints.length} of {planLimits.maxEndpoints} monitors used
              </span>
            </div>
            <Progress value={usagePercent} className={isAtLimit ? "[&>div]:bg-destructive" : ""} />
          </div>
        )}

        {/* Upgrade Banner */}
        {isAtLimit && upgradePlan && (
          <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start justify-between">
              <div className="flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-900 dark:text-amber-100">Endpoint limit reached</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                    Upgrade to {upgradePlan.planName} for{" "}
                    {upgradePlan.maxEndpoints === -1 ? "unlimited" : upgradePlan.maxEndpoints} monitors
                  </p>
                </div>
              </div>
              <Button size="sm" variant="outline" className="shrink-0 bg-transparent">
                Upgrade
                <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Plan Features Info */}
        {planLimits.features.criticalOnly && (
          <div className="p-3 rounded-lg bg-muted/50 border">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium">Free Plan:</span> Only critical endpoints are recommended. Upgrade for
              access to all endpoints and advanced features.
            </p>
          </div>
        )}

        {/* Endpoint Categories */}
        <div className="space-y-2 pt-2">
          {ENDPOINT_CATEGORIES.map((category) => {
            const endpoints = getEndpointsByCategory(category.id)
            const selectedCount = getSelectedCountByCategory(category.id)
            const isExpanded = expandedCategories.includes(category.id)

            return (
              <Collapsible key={category.id} open={isExpanded} onOpenChange={() => toggleCategory(category.id)}>
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors">
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="text-muted-foreground">{CATEGORY_ICONS[category.id]}</span>
                      <span className="font-medium">{category.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {endpoints.length} endpoints
                      </Badge>
                    </div>
                    {selectedCount > 0 && (
                      <Badge variant="default" className="text-xs">
                        {selectedCount} selected
                      </Badge>
                    )}
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-1 ml-6 space-y-1 border-l-2 border-muted pl-4 py-2">
                    {endpoints.map((endpoint) => {
                      const isSelected = selectedEndpoints.includes(endpoint.id)
                      const isDisabled = !isSelected && isAtLimit

                      return (
                        <div
                          key={endpoint.id}
                          className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                            isSelected
                              ? "bg-primary/5 border-primary/30"
                              : isDisabled
                                ? "bg-muted/30 opacity-50"
                                : "hover:bg-muted/50"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              id={endpoint.id}
                              checked={isSelected}
                              onCheckedChange={() => toggleEndpoint(endpoint.id)}
                              disabled={isDisabled}
                            />
                            <label
                              htmlFor={endpoint.id}
                              className={`cursor-pointer ${isDisabled ? "cursor-not-allowed" : ""}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm">{endpoint.name}</span>
                                {endpoint.critical && (
                                  <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                    CRITICAL
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{endpoint.path}</p>
                            </label>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </div>

        {/* Summary */}
        {selectedEndpoints.length > 0 && (
          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium">
                {selectedEndpoints.length} endpoint{selectedEndpoints.length !== 1 ? "s" : ""}
              </span>{" "}
              will be monitored.
              {planLimits.features.performanceMetrics
                ? " Performance metrics and alerts enabled."
                : " Basic uptime monitoring only."}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

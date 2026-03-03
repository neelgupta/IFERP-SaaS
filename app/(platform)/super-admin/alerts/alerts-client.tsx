"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, AlertTriangle, Info, TrendingUp, X } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"

interface Alert {
  id: string
  organizationName: string
  alertType: string
  severity: string
  message: string
  thresholdValue?: number
  currentValue?: number
  isResolved: boolean
  createdAt: string
}

interface AlertsClientPageProps {
  initialAlerts: Alert[]
}

export function AlertsClientPage({ initialAlerts }: AlertsClientPageProps) {
  const [alerts, setAlerts] = useState(initialAlerts)
  const { toast } = useToast()

  const criticalAlerts = alerts.filter((a) => a.severity === "CRITICAL")
  const warningAlerts = alerts.filter((a) => a.severity === "WARNING")
  const infoAlerts = alerts.filter((a) => a.severity === "INFO")

  const AlertIcon = ({ severity }: { severity: string }) => {
    if (severity === "CRITICAL") return <AlertCircle className="h-5 w-5 text-red-600" />
    if (severity === "WARNING") return <AlertTriangle className="h-5 w-5 text-orange-600" />
    return <Info className="h-5 w-5 text-blue-600" />
  }

  const handleDismissAlert = async (alertId: string) => {
    try {
      await fetch(`/api/super-admin/alerts/${alertId}/dismiss`, { method: "POST" })
      setAlerts(alerts.filter((a) => a.id !== alertId))
      toast({
        title: "Alert Dismissed",
        description: "The alert has been marked as resolved",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to dismiss alert",
        variant: "destructive",
      })
    }
  }

  const emptyState = (
    <Card className="p-12 text-center">
      <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
        <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
      </div>
      <h3 className="text-lg font-semibold mb-2">All Clear!</h3>
      <p className="text-muted-foreground">No active alerts at this time. The platform is running smoothly.</p>
    </Card>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Platform Alerts</h1>
        <p className="text-muted-foreground">Monitor and respond to important events</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Critical</p>
              <p className="text-2xl font-bold">{criticalAlerts.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Warning</p>
              <p className="text-2xl font-bold">{warningAlerts.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Info</p>
              <p className="text-2xl font-bold">{infoAlerts.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <Info className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Active</p>
              <p className="text-2xl font-bold">{alerts.length}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </Card>
      </div>

      {alerts.length === 0 ? (
        emptyState
      ) : (
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">
              All <Badge className="ml-2">{alerts.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="critical">
              Critical <Badge className="ml-2">{criticalAlerts.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="warning">
              Warning <Badge className="ml-2">{warningAlerts.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="info">
              Info <Badge className="ml-2">{infoAlerts.length}</Badge>
            </TabsTrigger>
          </TabsList>

          {["all", "critical", "warning", "info"].map((tab) => {
            const tabAlerts = tab === "all" ? alerts : alerts.filter((a) => a.severity.toLowerCase() === tab)

            return (
              <TabsContent key={tab} value={tab} className="space-y-4">
                {tabAlerts.length === 0 ? (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground">No {tab === "all" ? "" : tab} alerts</p>
                  </Card>
                ) : (
                  tabAlerts.map((alert) => (
                    <Card key={alert.id} className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4 flex-1">
                          <AlertIcon severity={alert.severity} />
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold">{alert.organizationName}</h3>
                              <Badge
                                variant={
                                  alert.severity === "CRITICAL"
                                    ? "destructive"
                                    : alert.severity === "WARNING"
                                      ? "default"
                                      : "secondary"
                                }
                              >
                                {alert.severity}
                              </Badge>
                              <Badge variant="outline">{alert.alertType.replace(/_/g, " ")}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(alert.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleDismissAlert(alert.id)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      )}
    </div>
  )
}

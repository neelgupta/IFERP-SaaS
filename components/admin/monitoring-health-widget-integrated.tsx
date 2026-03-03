"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, CheckCircle } from "lucide-react"

interface HealthData {
  uptime: number
  errorCount: number
  avgResponseTime: number
  status: "healthy" | "warning" | "error"
  lastSyncAt: string
}

export function MonitoringHealthWidget() {
  const [health, setHealth] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await fetch("/api/admin/monitoring/health-summary")
        if (response.ok) {
          const data = await response.json()
          setHealth(data)
        }
      } catch (error) {
        console.log("[v0] Failed to fetch monitoring health:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchHealth()
    const interval = setInterval(fetchHealth, 60000) // Refresh every 60s

    return () => clearInterval(interval)
  }, [])

  if (loading || !health) return null

  const statusColor = {
    healthy: "text-green-600",
    warning: "text-yellow-600",
    error: "text-red-600",
  }[health.status]

  const statusIcon = {
    healthy: <CheckCircle className="h-5 w-5" />,
    warning: <AlertTriangle className="h-5 w-5" />,
    error: <AlertTriangle className="h-5 w-5" />,
  }[health.status]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base">System Health</CardTitle>
          <CardDescription>Real-time monitoring status</CardDescription>
        </div>
        <div className={statusColor}>{statusIcon}</div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Uptime</p>
            <p className="text-lg font-semibold">{health.uptime.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Errors (24h)</p>
            <p className="text-lg font-semibold">{health.errorCount}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Avg Response</p>
            <p className="text-lg font-semibold">{health.avgResponseTime}ms</p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground pt-2 border-t">
          Last updated: {new Date(health.lastSyncAt).toLocaleTimeString()}
        </div>
      </CardContent>
    </Card>
  )
}

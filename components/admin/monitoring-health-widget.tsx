"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, CheckCircle } from "lucide-react"

interface HealthData {
  uptime: {
    overallUptime: number
    activeMonitors: number
    totalMonitors: number
  }
  errors: {
    errorCount: number
    criticalErrors: number
    errorRate: number
  }
  performance: {
    avgResponseTime: number
    p95ResponseTime: number
  }
}

export function MonitoringHealthWidget() {
  const [health, setHealth] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const [checkRes, healthRes] = await Promise.all([
          fetch("/api/admin/monitoring/better-stack/checks"),
          fetch("/api/admin/monitoring/sentry/health"),
        ])

        if (checkRes.ok && healthRes.ok) {
          const checks = await checkRes.json()
          const sentry = await healthRes.json()

          setHealth({
            uptime: {
              overallUptime: checks.overallUptime,
              activeMonitors: checks.activeMonitors,
              totalMonitors: checks.totalMonitors,
            },
            errors: {
              errorCount: sentry.errorCount,
              criticalErrors: sentry.criticalErrors,
              errorRate: sentry.errorRate,
            },
            performance: {
              avgResponseTime: sentry.avgResponseTime,
              p95ResponseTime: sentry.p95ResponseTime,
            },
          })
        }
      } catch (error) {
        console.error("[v0] Failed to fetch health data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchHealth()
    const interval = setInterval(fetchHealth, 60000) // Refresh every minute
    return () => clearInterval(interval)
  }, [])

  if (loading || !health) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>System Health</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    )
  }

  const isHealthy = health.uptime.overallUptime >= 99 && health.errors.criticalErrors === 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          System Health
          {isHealthy ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600" />
          )}
        </CardTitle>
        <CardDescription>Real-time monitoring overview</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Uptime</p>
            <p className="text-2xl font-bold">{health.uptime.overallUptime.toFixed(2)}%</p>
            <p className="text-xs text-muted-foreground">
              {health.uptime.activeMonitors}/{health.uptime.totalMonitors} monitors
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Errors</p>
            <p className="text-2xl font-bold text-red-600">{health.errors.errorCount}</p>
            <p className="text-xs text-muted-foreground">{health.errors.criticalErrors} critical</p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Response Time</p>
            <p className="text-2xl font-bold">{health.performance.avgResponseTime}ms</p>
            <p className="text-xs text-muted-foreground">avg (p95: {health.performance.p95ResponseTime}ms)</p>
          </div>
        </div>

        <a href="/admin/settings/monitoring" className="text-xs text-blue-600 hover:underline">
          Configure monitoring settings →
        </a>
      </CardContent>
    </Card>
  )
}

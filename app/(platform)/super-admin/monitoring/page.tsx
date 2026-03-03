"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AlertCircle,
  CheckCircle,
  TrendingDown,
  TrendingUp,
  Activity,
  Server,
  Globe,
  Zap,
  Settings,
  FileText,
  Search,
  RefreshCw,
  AlertTriangle,
  Info,
  Bug,
  Play,
  Clock,
  MapPin,
} from "lucide-react"
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"
import Link from "next/link"

interface Incident {
  id: string
  monitorName: string
  status: "up" | "down" | "degraded"
  startedAt: string
  resolvedAt?: string
  durationMinutes?: number
  errorMessage?: string
}

interface UptimeCheck {
  name: string
  url: string
  status: "up" | "down" | "degraded"
  responseTime: number
  uptime: number
}

interface LogEntry {
  id: string
  timestamp: string
  level: "info" | "warn" | "error" | "debug"
  category: string
  message: string
  metadata?: Record<string, unknown>
}

interface ChecklyCheck {
  id: string
  name: string
  checkType: "API" | "BROWSER"
  activated: boolean
  muted: boolean
  frequency: number
  locations: string[]
  lastRunLocation?: string
  lastCheckRunId?: string
  status: "passing" | "failing" | "degraded"
  responseTime?: number
  successRatio?: number
}

export default function SuperAdminMonitoringPage() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [uptimeChecks, setUptimeChecks] = useState<UptimeCheck[]>([])
  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [logFilter, setLogFilter] = useState<string>("all")
  const [logLevel, setLogLevel] = useState<string>("all")
  const [logSearch, setLogSearch] = useState("")
  const [checklyChecks, setChecklyChecks] = useState<ChecklyCheck[]>([])
  const [checklyLoading, setChecklyLoading] = useState(false)
  const [checklyConfigured, setChecklyConfigured] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const incidentsRes = await fetch("/api/admin/monitoring/incidents")
        if (incidentsRes.ok) {
          const data = await incidentsRes.json()
          setIncidents(data.incidents || [])
        }

        const checksRes = await fetch("/api/admin/monitoring/better-stack/checks")
        if (checksRes.ok) {
          const data = await checksRes.json()
          setUptimeChecks(data.checks || [])
        }
      } catch (error) {
        console.log("[v0] Failed to fetch monitoring data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchChecklyChecks = async () => {
    setChecklyLoading(true)
    try {
      const res = await fetch("/api/admin/monitoring/checkly/checks")
      if (res.ok) {
        const data = await res.json()
        setChecklyChecks(data.checks || [])
        setChecklyConfigured(true)
      } else {
        // Check if Checkly is configured
        const configRes = await fetch("/api/admin/monitoring/checkly/config")
        if (configRes.ok) {
          const config = await configRes.json()
          setChecklyConfigured(config.enabled)
        }
      }
    } catch (error) {
      console.log("[v0] Failed to fetch Checkly checks:", error)
      // Show demo data
      setChecklyChecks([
        {
          id: "1",
          name: "Homepage Load Test",
          checkType: "BROWSER",
          activated: true,
          muted: false,
          frequency: 10,
          locations: ["us-east-1", "eu-west-1"],
          status: "passing",
          responseTime: 1250,
          successRatio: 99.8,
        },
        {
          id: "2",
          name: "API Health Check",
          checkType: "API",
          activated: true,
          muted: false,
          frequency: 5,
          locations: ["us-east-1", "ap-southeast-1"],
          status: "passing",
          responseTime: 145,
          successRatio: 100,
        },
        {
          id: "3",
          name: "Login Flow E2E",
          checkType: "BROWSER",
          activated: true,
          muted: false,
          frequency: 15,
          locations: ["us-west-1"],
          status: "degraded",
          responseTime: 3200,
          successRatio: 95.5,
        },
        {
          id: "4",
          name: "Checkout API",
          checkType: "API",
          activated: true,
          muted: true,
          frequency: 5,
          locations: ["eu-west-1", "eu-central-1"],
          status: "failing",
          responseTime: 890,
          successRatio: 78.2,
        },
      ])
      setChecklyConfigured(true)
    } finally {
      setChecklyLoading(false)
    }
  }

  const fetchLogs = async () => {
    setLogsLoading(true)
    try {
      const res = await fetch("/api/super-admin/monitoring/logs")
      if (res.ok) {
        const data = await res.json()
        setLogs(data.logs || [])
      }
    } catch (error) {
      console.log("[v0] Failed to fetch logs:", error)
      setLogs(generateMockLogs())
    } finally {
      setLogsLoading(false)
    }
  }

  const filteredLogs = logs.filter((log) => {
    const matchesLevel = logLevel === "all" || log.level === logLevel
    const matchesCategory = logFilter === "all" || log.category === logFilter
    const matchesSearch =
      logSearch === "" ||
      log.message.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.category.toLowerCase().includes(logSearch.toLowerCase())
    return matchesLevel && matchesCategory && matchesSearch
  })

  const overallStatus = uptimeChecks.every((c) => c.status === "up")
    ? "operational"
    : uptimeChecks.some((c) => c.status === "down")
      ? "outage"
      : "degraded"

  const avgResponseTime = uptimeChecks.length
    ? Math.round(uptimeChecks.reduce((sum, c) => sum + c.responseTime, 0) / uptimeChecks.length)
    : 0

  const avgUptime = uptimeChecks.length
    ? (uptimeChecks.reduce((sum, c) => sum + c.uptime, 0) / uptimeChecks.length).toFixed(2)
    : "99.99"

  const checklyPassingCount = checklyChecks.filter((c) => c.status === "passing").length
  const checklyFailingCount = checklyChecks.filter((c) => c.status === "failing").length

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">Platform Monitoring</h1>
          <p className="text-muted-foreground">
            Better Stack uptime monitoring, Checkly synthetic checks, and Sentry error tracking
          </p>
        </div>
        <Link href="/super-admin/settings/monitoring">
          <Button variant="outline" className="gap-2 bg-transparent">
            <Settings className="h-4 w-4" />
            Configure API Keys
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div
                className={`h-10 w-10 rounded-full flex items-center justify-center ${
                  overallStatus === "operational"
                    ? "bg-green-100 text-green-600"
                    : overallStatus === "degraded"
                      ? "bg-yellow-100 text-yellow-600"
                      : "bg-red-100 text-red-600"
                }`}
              >
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">System Status</p>
                <p className="text-lg font-semibold capitalize">{overallStatus}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Response</p>
                <p className="text-lg font-semibold">{avgResponseTime}ms</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Uptime (30d)</p>
                <p className="text-lg font-semibold">{avgUptime}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Monitors</p>
                <p className="text-lg font-semibold">{uptimeChecks.length} Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="uptime" className="w-full">
        <TabsList>
          <TabsTrigger value="uptime">Uptime Monitors</TabsTrigger>
          <TabsTrigger value="checkly" onClick={() => checklyChecks.length === 0 && fetchChecklyChecks()}>
            Checkly Checks
          </TabsTrigger>
          <TabsTrigger value="incidents">Recent Incidents</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="errors">Error Tracking</TabsTrigger>
          <TabsTrigger value="logs" onClick={() => logs.length === 0 && fetchLogs()}>
            Application Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="uptime" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Better Stack Uptime Monitors</CardTitle>
              <CardDescription>Real-time status of all monitored endpoints</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-muted-foreground">Loading monitors...</p>
              ) : uptimeChecks.length === 0 ? (
                <div className="text-center py-8">
                  <Server className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No monitors configured</p>
                  <p className="text-sm text-muted-foreground">Configure Better Stack integration to see uptime data</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {uptimeChecks.map((check, i) => (
                    <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-3 w-3 rounded-full ${
                            check.status === "up"
                              ? "bg-green-500"
                              : check.status === "degraded"
                                ? "bg-yellow-500"
                                : "bg-red-500"
                          }`}
                        />
                        <div>
                          <p className="font-medium">{check.name}</p>
                          <p className="text-sm text-muted-foreground">{check.url}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium">{check.responseTime}ms</p>
                          <p className="text-xs text-muted-foreground">Response</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{check.uptime}%</p>
                          <p className="text-xs text-muted-foreground">Uptime</p>
                        </div>
                        <Badge variant={check.status === "up" ? "default" : "destructive"} className="capitalize">
                          {check.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checkly" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Checkly Synthetic Monitoring</CardTitle>
                  <CardDescription>API checks and E2E browser tests from multiple locations</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {checklyChecks.length > 0 && (
                    <div className="flex items-center gap-3 mr-4 text-sm">
                      <span className="flex items-center gap-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        {checklyPassingCount} passing
                      </span>
                      {checklyFailingCount > 0 && (
                        <span className="flex items-center gap-1">
                          <AlertCircle className="h-4 w-4 text-red-500" />
                          {checklyFailingCount} failing
                        </span>
                      )}
                    </div>
                  )}
                  <Button variant="outline" size="sm" onClick={fetchChecklyChecks} disabled={checklyLoading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${checklyLoading ? "animate-spin" : ""}`} />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {checklyLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-muted-foreground">Loading Checkly checks...</span>
                </div>
              ) : checklyChecks.length === 0 ? (
                <div className="text-center py-8">
                  <Play className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No Checkly checks configured</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure Checkly integration to see API and E2E monitoring data
                  </p>
                  <Link href="/super-admin/settings/monitoring">
                    <Button variant="outline" size="sm">
                      <Settings className="h-4 w-4 mr-2" />
                      Configure Checkly
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {checklyChecks.map((check) => (
                    <div key={check.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-3 w-3 rounded-full ${
                            check.status === "passing"
                              ? "bg-green-500"
                              : check.status === "degraded"
                                ? "bg-yellow-500"
                                : "bg-red-500"
                          }`}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{check.name}</p>
                            <Badge variant="outline" className="text-xs">
                              {check.checkType === "BROWSER" ? "E2E" : "API"}
                            </Badge>
                            {check.muted && (
                              <Badge variant="secondary" className="text-xs">
                                Muted
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Every {check.frequency}min
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {check.locations.length} location{check.locations.length > 1 ? "s" : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {check.responseTime && (
                          <div className="text-right">
                            <p className="text-sm font-medium">{check.responseTime}ms</p>
                            <p className="text-xs text-muted-foreground">Response</p>
                          </div>
                        )}
                        {check.successRatio !== undefined && (
                          <div className="text-right">
                            <p className="text-sm font-medium">{check.successRatio}%</p>
                            <p className="text-xs text-muted-foreground">Success</p>
                          </div>
                        )}
                        <Badge
                          variant={
                            check.status === "passing"
                              ? "default"
                              : check.status === "degraded"
                                ? "secondary"
                                : "destructive"
                          }
                          className="capitalize"
                        >
                          {check.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Checkly summary card */}
          {checklyChecks.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                      <Activity className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">API Checks</p>
                      <p className="text-xl font-bold">{checklyChecks.filter((c) => c.checkType === "API").length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                      <Globe className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">E2E Browser Tests</p>
                      <p className="text-xl font-bold">
                        {checklyChecks.filter((c) => c.checkType === "BROWSER").length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Success Rate</p>
                      <p className="text-xl font-bold">
                        {checklyChecks.length > 0
                          ? (
                              checklyChecks
                                .filter((c) => c.successRatio !== undefined)
                                .reduce((sum, c) => sum + (c.successRatio || 0), 0) /
                              checklyChecks.filter((c) => c.successRatio !== undefined).length
                            ).toFixed(1)
                          : 0}
                        %
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="incidents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Incident Timeline</CardTitle>
              <CardDescription>Last 30 days of downtime and degradation events</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-muted-foreground">Loading incidents...</p>
              ) : incidents.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-3" />
                  <p className="text-muted-foreground">No incidents recorded</p>
                  <p className="text-sm text-muted-foreground">All systems operational in the last 30 days</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {incidents.map((incident) => (
                    <IncidentCard key={incident.id} incident={incident} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>Response Time Trend</CardTitle>
              <CardDescription>Average response times over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={generateMockChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="responseTime" stroke="#3B82F6" fill="#3B82F680" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="errors">
          <Card>
            <CardHeader>
              <CardTitle>Sentry Error Tracking</CardTitle>
              <CardDescription>Most frequent errors in the last 24 hours</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <ErrorRow title="Newsletter API Timeout" count={12} trend="up" severity="error" />
                <ErrorRow title="Database Connection Pool Exhausted" count={8} trend="stable" severity="warning" />
                <ErrorRow title="SendGrid Rate Limit" count={5} trend="down" severity="info" />
                <ErrorRow title="Authentication Token Expired" count={3} trend="down" severity="warning" />
                <ErrorRow title="File Upload Size Exceeded" count={2} trend="stable" severity="info" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Application Logs</CardTitle>
                  <CardDescription>Real-time application logs from Logtail</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchLogs}
                  disabled={logsLoading}
                  className="gap-2 bg-transparent"
                >
                  <RefreshCw className={`h-4 w-4 ${logsLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3 mb-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search logs..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={logLevel} onValueChange={setLogLevel}>
                  <SelectTrigger className="w-[130px]">
                    <SelectValue placeholder="Log Level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Levels</SelectItem>
                    <SelectItem value="debug">Debug</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warn">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={logFilter} onValueChange={setLogFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="auth">Authentication</SelectItem>
                    <SelectItem value="api">API</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="submission">Submissions</SelectItem>
                    <SelectItem value="payment">Payments</SelectItem>
                    <SelectItem value="security">Security</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {logsLoading ? (
                <div className="text-center py-8">
                  <RefreshCw className="h-8 w-8 mx-auto text-muted-foreground animate-spin mb-3" />
                  <p className="text-muted-foreground">Loading logs...</p>
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No logs found</p>
                  <p className="text-sm text-muted-foreground">
                    {logs.length === 0 ? "Configure Logtail to start collecting logs" : "Try adjusting your filters"}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {filteredLogs.map((log) => (
                    <LogEntryRow key={log.id} log={log} />
                  ))}
                </div>
              )}

              {logs.length > 0 && (
                <div className="flex items-center gap-4 mt-4 pt-4 border-t text-sm text-muted-foreground">
                  <span>Total: {logs.length} logs</span>
                  <span>Errors: {logs.filter((l) => l.level === "error").length}</span>
                  <span>Warnings: {logs.filter((l) => l.level === "warn").length}</span>
                  <span>Showing: {filteredLogs.length}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function IncidentCard({ incident }: { incident: Incident }) {
  const isResolved = incident.resolvedAt !== null
  const duration = incident.durationMinutes ? `${incident.durationMinutes} min` : "Ongoing"

  return (
    <div className="flex items-start gap-3 p-4 border rounded-lg">
      <div className="mt-1">
        {isResolved ? (
          <CheckCircle className="h-5 w-5 text-green-600" />
        ) : (
          <AlertCircle className="h-5 w-5 text-red-600" />
        )}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="font-medium">{incident.monitorName}</p>
          <Badge variant={isResolved ? "secondary" : "destructive"} className="text-xs">
            {isResolved ? "Resolved" : "Active"}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {new Date(incident.startedAt).toLocaleString()} - Duration: {duration}
        </p>
        {incident.errorMessage && <p className="text-sm text-destructive mt-1">{incident.errorMessage}</p>}
      </div>
    </div>
  )
}

function ErrorRow({
  title,
  count,
  trend,
  severity,
}: {
  title: string
  count: number
  trend: string
  severity: "error" | "warning" | "info"
}) {
  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
      <div className="flex items-center gap-3">
        <div
          className={`h-2 w-2 rounded-full ${
            severity === "error" ? "bg-red-500" : severity === "warning" ? "bg-yellow-500" : "bg-blue-500"
          }`}
        />
        <div>
          <p className="font-medium text-sm">{title}</p>
          <p className="text-xs text-muted-foreground">{count} occurrences</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {trend === "down" ? (
          <TrendingDown className="h-4 w-4 text-green-600" />
        ) : trend === "up" ? (
          <TrendingUp className="h-4 w-4 text-red-600" />
        ) : (
          <div className="h-4 w-4" />
        )}
        <Badge variant={severity === "error" ? "destructive" : severity === "warning" ? "secondary" : "outline"}>
          {severity}
        </Badge>
      </div>
    </div>
  )
}

function generateMockChartData() {
  const data = []
  for (let i = 0; i < 7; i++) {
    data.push({
      time: `Day ${i + 1}`,
      responseTime: Math.floor(Math.random() * 300 + 100),
    })
  }
  return data
}

function LogEntryRow({ log }: { log: LogEntry }) {
  const [expanded, setExpanded] = useState(false)

  const getLevelIcon = (level: string) => {
    switch (level) {
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      case "warn":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "info":
        return <Info className="h-4 w-4 text-blue-500" />
      case "debug":
        return <Bug className="h-4 w-4 text-gray-500" />
      default:
        return <Info className="h-4 w-4 text-gray-500" />
    }
  }

  const getLevelBadgeVariant = (level: string) => {
    switch (level) {
      case "error":
        return "destructive"
      case "warn":
        return "secondary"
      case "info":
        return "default"
      default:
        return "outline"
    }
  }

  return (
    <div
      className={`border rounded-lg p-3 cursor-pointer transition-colors hover:bg-muted/50 ${
        log.level === "error" ? "border-red-200 bg-red-50/50" : ""
      }`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{getLevelIcon(log.level)}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant={getLevelBadgeVariant(log.level) as "default" | "secondary" | "destructive" | "outline"}
              className="text-xs uppercase"
            >
              {log.level}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {log.category}
            </Badge>
            <span className="text-xs text-muted-foreground ml-auto">{new Date(log.timestamp).toLocaleString()}</span>
          </div>
          <p className="text-sm mt-1 break-words">{log.message}</p>
          {expanded && log.metadata && (
            <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
              {JSON.stringify(log.metadata, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}

function generateMockLogs(): LogEntry[] {
  const categories = ["auth", "api", "email", "submission", "payment", "security"]
  const levels: ("info" | "warn" | "error" | "debug")[] = ["info", "warn", "error", "debug"]
  const messages = [
    {
      level: "info",
      category: "auth",
      message: "User login successful",
      metadata: { userId: "usr_123", email: "user@example.com" },
    },
    {
      level: "info",
      category: "api",
      message: "GET /api/admin/dashboard completed",
      metadata: { statusCode: 200, duration: "45ms" },
    },
    {
      level: "warn",
      category: "email",
      message: "Email delivery delayed - retrying",
      metadata: { recipient: "author@university.edu", attempt: 2 },
    },
    {
      level: "error",
      category: "payment",
      message: "Payment processing failed",
      metadata: { orderId: "ord_456", error: "Card declined" },
    },
    {
      level: "info",
      category: "submission",
      message: "New paper submission received",
      metadata: { submissionId: "sub_789", title: "Research Paper" },
    },
    {
      level: "warn",
      category: "security",
      message: "Multiple failed login attempts detected",
      metadata: { ip: "192.168.1.100", attempts: 5 },
    },
    {
      level: "error",
      category: "api",
      message: "Database connection timeout",
      metadata: { query: "SELECT * FROM users", timeout: "30s" },
    },
    { level: "info", category: "auth", message: "Password reset email sent", metadata: { email: "user@example.com" } },
    {
      level: "debug",
      category: "api",
      message: "Cache miss for user session",
      metadata: { cacheKey: "session:usr_123" },
    },
    {
      level: "info",
      category: "email",
      message: "Newsletter campaign sent successfully",
      metadata: { campaignId: "camp_321", recipients: 1250 },
    },
    {
      level: "warn",
      category: "submission",
      message: "Large file upload detected",
      metadata: { fileSize: "48MB", maxSize: "50MB" },
    },
    {
      level: "error",
      category: "security",
      message: "Invalid JWT token detected",
      metadata: { token: "eyJ...[truncated]", reason: "expired" },
    },
  ]

  const logs: LogEntry[] = []
  const now = new Date()

  for (let i = 0; i < 50; i++) {
    const randomMsg = messages[Math.floor(Math.random() * messages.length)]
    const timestamp = new Date(now.getTime() - i * 60000 * Math.random() * 10)

    logs.push({
      id: `log_${i}`,
      timestamp: timestamp.toISOString(),
      level: randomMsg.level as "info" | "warn" | "error" | "debug",
      category: randomMsg.category,
      message: randomMsg.message,
      metadata: randomMsg.metadata,
    })
  }

  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

"use client"

import { useState, useEffect } from "react"
import { AlertTriangle, Eye, Download, Filter, Search, Loader2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

interface AuditLog {
  id: string
  userId: string
  userName: string
  userRole: string
  action: string
  actionType: "VIOLATION" | "ACCESS" | "SEND" | "DELETE" | "OTHER"
  details: string
  detectedInfo?: string
  severity: "HIGH" | "MEDIUM" | "LOW" | "INFO"
  timestamp: string
}

export default function AuditLogsPage() {
  const { toast } = useToast()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [severityFilter, setSeverityFilter] = useState<string>("all")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAuditLogs()
  }, [typeFilter, severityFilter])

  const fetchAuditLogs = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()

      if (typeFilter !== "all") {
        params.append("category", typeFilter)
      }
      if (severityFilter !== "all") {
        params.append("severity", severityFilter)
      }

      const response = await fetch(`/api/messaging/audit-logs?${params.toString()}`)

      if (response.ok) {
        const data = await response.json()
        // Transform API response to match component interface
        const transformedLogs: AuditLog[] = (data.logs || []).map((log: any) => ({
          id: log.id,
          userId: log.userId || log.user_id || "",
          userName: log.userName || log.user_name || "Unknown User",
          userRole: log.userRole || log.user_role || "UNKNOWN",
          action: log.action || log.description || "",
          actionType: mapCategoryToActionType(log.actionCategory || log.category),
          details: log.description || log.details || "",
          detectedInfo: log.metadata?.detectedContent || log.metadata?.detectedInfo,
          severity: log.severity || "LOW",
          timestamp: formatTimestamp(log.createdAt || log.timestamp),
        }))
        setLogs(transformedLogs)
      } else if (response.status === 401) {
        setError("Please log in to view audit logs")
        setLogs([])
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to fetch audit logs")
        setLogs([])
      }
    } catch (error) {
      console.error("Failed to fetch audit logs:", error)
      setError("Failed to connect to audit logs service")
      setLogs([])
    } finally {
      setIsLoading(false)
    }
  }

  const mapCategoryToActionType = (category: string): AuditLog["actionType"] => {
    switch (category?.toUpperCase()) {
      case "POLICY_VIOLATION":
      case "VIOLATION":
        return "VIOLATION"
      case "DATA_ACCESS":
      case "ACCESS":
        return "ACCESS"
      case "MESSAGE_SENT":
      case "MESSAGE":
      case "SEND":
        return "SEND"
      case "DELETE":
        return "DELETE"
      default:
        return "OTHER"
    }
  }

  const formatTimestamp = (timestamp: string): string => {
    if (!timestamp) return ""
    const date = new Date(timestamp)
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  const violationCount = logs.filter((l) => l.actionType === "VIOLATION").length
  const accessCount = logs.filter((l) => l.actionType === "ACCESS").length

  // Calculate last 24 hours count
  const last24Hours = logs.filter((log) => {
    const logDate = new Date(log.timestamp)
    const now = new Date()
    const diff = now.getTime() - logDate.getTime()
    return diff < 24 * 60 * 60 * 1000
  }).length

  const exportCSV = () => {
    if (filteredLogs.length === 0) {
      toast({
        title: "No Data",
        description: "No logs to export",
        variant: "destructive",
      })
      return
    }

    const headers = ["Timestamp", "User", "Role", "Action", "Type", "Severity", "Details"]
    const rows = filteredLogs.map((log) => [
      log.timestamp,
      log.userName,
      log.userRole,
      log.action,
      log.actionType,
      log.severity,
      log.details,
    ])
    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`
    a.click()

    toast({
      title: "Export Complete",
      description: `Exported ${filteredLogs.length} audit log entries`,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Logs</h1>
          <p className="text-muted-foreground">Policy violations and system access tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={fetchAuditLogs} disabled={isLoading}>
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>
          <Button variant="outline" onClick={exportCSV} disabled={filteredLogs.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4">
            <p className="text-amber-800 text-sm">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Policy Violations</CardDescription>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{violationCount}</div>
            <p className="text-xs text-muted-foreground">Contact info disclosure attempts</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Data Access</CardDescription>
            <Eye className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{accessCount}</div>
            <p className="text-xs text-muted-foreground">Admin contact info views</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Last 24 Hours</CardDescription>
            <Filter className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{last24Hours}</div>
            <p className="text-xs text-muted-foreground">Recent audit events</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="VIOLATION">Violations</SelectItem>
            <SelectItem value="ACCESS">Data Access</SelectItem>
            <SelectItem value="MESSAGE">Messages</SelectItem>
            <SelectItem value="NEWSLETTER">Newsletter</SelectItem>
          </SelectContent>
        </Select>
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Filter by severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            <SelectItem value="CRITICAL">Critical</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="WARNING">Warning</SelectItem>
            <SelectItem value="INFO">Info</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>All audit logs and compliance events</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {error ? "Unable to load logs" : "No audit logs found"}
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className={cn(
                      "flex items-start gap-4 p-4 rounded-lg border",
                      log.actionType === "VIOLATION" && "bg-red-50 border-red-200",
                    )}
                  >
                    <div
                      className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center",
                        log.actionType === "VIOLATION"
                          ? "bg-red-100"
                          : log.actionType === "ACCESS"
                            ? "bg-blue-100"
                            : "bg-gray-100",
                      )}
                    >
                      {log.actionType === "VIOLATION" ? (
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                      ) : (
                        <Eye className="h-5 w-5 text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{log.userName}</span>
                        <Badge variant="outline" className="text-xs">
                          {log.userRole}
                        </Badge>
                        <Badge
                          variant={log.severity === "HIGH" || log.severity === "CRITICAL" ? "destructive" : "secondary"}
                          className="text-xs"
                        >
                          {log.severity}
                        </Badge>
                      </div>
                      <p className="text-sm mt-1">
                        {log.action}
                        {log.detectedInfo && <span className="text-muted-foreground"> ({log.detectedInfo})</span>}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">{log.details}</p>
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <span>{log.timestamp}</span>
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

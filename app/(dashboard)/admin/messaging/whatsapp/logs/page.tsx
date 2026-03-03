"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, RefreshCw, Download, Search, Filter, CheckCircle2, Clock, AlertCircle, Eye, Send } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface LogEntry {
  id: string
  phoneNumber: string
  templateName: string
  status: "sent" | "delivered" | "read" | "failed" | "pending"
  sentAt: string
  deliveredAt?: string
  readAt?: string
  failureReason?: string
  messageType: "template" | "session"
}

const statusConfig = {
  sent: { label: "Sent", icon: Send, className: "bg-blue-100 text-blue-700 border-blue-200" },
  delivered: { label: "Delivered", icon: CheckCircle2, className: "bg-green-100 text-green-700 border-green-200" },
  read: { label: "Read", icon: Eye, className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  failed: { label: "Failed", icon: AlertCircle, className: "bg-red-100 text-red-700 border-red-200" },
  pending: { label: "Pending", icon: Clock, className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
}

export default function WhatsAppLogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit] = useState(50)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [startDate, setStartDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() - 7)
    return date.toISOString().split("T")[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [phoneFilter, setPhoneFilter] = useState("")
  const [templateFilter, setTemplateFilter] = useState("")

  const fetchLogs = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams({
        startDate,
        endDate,
        page: page.toString(),
        limit: limit.toString(),
      })

      if (statusFilter && statusFilter !== "all") {
        params.append("status", statusFilter)
      }
      if (phoneFilter) {
        params.append("phoneNumber", phoneFilter)
      }
      if (templateFilter) {
        params.append("templateName", templateFilter)
      }

      const response = await fetch(`/api/admin/whatsapp/logs?${params}`)
      const data = await response.json()

      if (data.error && data.logs?.length === 0) {
        setError(data.error)
        setLogs([])
        setTotal(0)
      } else {
        setLogs(data.logs || [])
        setTotal(data.total || 0)
      }
    } catch (err) {
      setError("Failed to fetch logs")
      setLogs([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [page])

  const handleSearch = () => {
    setPage(1)
    fetchLogs()
  }

  const handleExport = () => {
    if (logs.length === 0) return

    const csvContent = [
      ["ID", "Phone Number", "Template", "Status", "Sent At", "Delivered At", "Read At", "Failure Reason", "Type"].join(","),
      ...logs.map((log) =>
        [
          log.id,
          log.phoneNumber,
          log.templateName,
          log.status,
          log.sentAt,
          log.deliveredAt || "",
          log.readAt || "",
          log.failureReason || "",
          log.messageType,
        ].join(",")
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `whatsapp-logs-${startDate}-to-${endDate}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return "-"
    return new Date(dateString).toLocaleString()
  }

  const maskPhone = (phone: string) => {
    if (!phone || phone.length < 6) return phone
    return phone.slice(0, 4) + "****" + phone.slice(-4)
  }

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/messaging/whatsapp">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Logs</h1>
          <p className="text-muted-foreground">View message delivery reports and status</p>
        </div>
        <Button variant="outline" onClick={handleExport} disabled={logs.length === 0}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="e.g., 919876543210"
                value={phoneFilter}
                onChange={(e) => setPhoneFilter(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="template">Template Name</Label>
              <Input
                id="template"
                placeholder="e.g., welcome_message"
                value={templateFilter}
                onChange={(e) => setTemplateFilter(e.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleSearch} className="flex-1">
                <Search className="mr-2 h-4 w-4" />
                Search
              </Button>
              <Button variant="outline" size="icon" onClick={fetchLogs}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Message Logs</CardTitle>
              <CardDescription>
                {total > 0 ? `Showing ${logs.length} of ${total} messages` : "No messages found"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-full bg-muted p-3 mb-4">
                <Search className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium mb-1">No logs found</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                No message logs found for the selected filters. Try adjusting the date range or filters.
              </p>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Phone Number</TableHead>
                      <TableHead>Template</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sent At</TableHead>
                      <TableHead>Delivered At</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => {
                      const statusInfo = statusConfig[log.status]
                      const StatusIcon = statusInfo.icon
                      return (
                        <TableRow key={log.id}>
                          <TableCell className="font-mono text-sm">
                            {maskPhone(log.phoneNumber)}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{log.templateName || "-"}</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={statusInfo.className}>
                              <StatusIcon className="mr-1 h-3 w-3" />
                              {statusInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(log.sentAt)}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(log.deliveredAt || "")}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="capitalize">
                              {log.messageType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {log.failureReason && (
                              <span className="text-xs text-red-600" title={log.failureReason}>
                                {log.failureReason.slice(0, 30)}
                                {log.failureReason.length > 30 && "..."}
                              </span>
                            )}
                            {log.readAt && (
                              <span className="text-xs text-muted-foreground">
                                Read: {formatDate(log.readAt)}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  Database,
  Users,
  Activity,
  AlertTriangle,
  Play,
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"

interface SyncJob {
  id: string
  source_id: string
  source_name: string
  source_type: string
  job_type: string
  status: string
  total_records: number
  processed_records: number
  failed_records: number
  error_message?: string
  started_at: string
  completed_at?: string
}

interface DataSource {
  id: string
  name: string
  source_type: string
  is_active: boolean
  last_sync_at?: string
  sync_status?: string
  records_synced: number
  auto_sync: boolean
  sync_interval: string
}

export function SyncStatusDashboard() {
  const [jobs, setJobs] = useState<SyncJob[]>([])
  const [sources, setSources] = useState<DataSource[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [syncingSourceId, setSyncingSourceId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("overview")

  useEffect(() => {
    fetchData()
    // Poll for updates every 10 seconds
    const interval = setInterval(fetchData, 10000)
    return () => clearInterval(interval)
  }, [])

  const fetchData = async () => {
    try {
      const [jobsRes, sourcesRes] = await Promise.all([fetch("/api/sync/jobs?limit=20"), fetch("/api/data-sources")])

      if (jobsRes.ok) {
        const jobsData = await jobsRes.json()
        setJobs(jobsData.jobs || [])
      }

      if (sourcesRes.ok) {
        const sourcesData = await sourcesRes.json()
        setSources(sourcesData.sources || [])
      }
    } catch (error) {
      console.error("Failed to fetch sync data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const triggerSync = async (sourceId: string) => {
    setSyncingSourceId(sourceId)
    try {
      const response = await fetch(`/api/data-sources/${sourceId}/sync`, {
        method: "POST",
      })

      if (response.ok) {
        // Refresh data
        await fetchData()
      }
    } catch (error) {
      console.error("Sync failed:", error)
    } finally {
      setSyncingSourceId(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
      case "SUCCESS":
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        )
      case "RUNNING":
        return (
          <Badge className="bg-blue-100 text-blue-800">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            Running
          </Badge>
        )
      case "FAILED":
        return (
          <Badge className="bg-red-100 text-red-800">
            <XCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        )
      case "PENDING":
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        )
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const getSourceTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      SALESFORCE: "bg-blue-100 text-blue-800",
      HUBSPOT: "bg-orange-100 text-orange-800",
      MAILCHIMP: "bg-yellow-100 text-yellow-800",
      REST_API: "bg-purple-100 text-purple-800",
      CSV: "bg-gray-100 text-gray-800",
      WEBHOOK: "bg-green-100 text-green-800",
      CONFERENCE: "bg-indigo-100 text-indigo-800",
    }
    return <Badge className={colors[type] || "bg-gray-100 text-gray-800"}>{type}</Badge>
  }

  // Calculate statistics
  const totalContacts = sources.reduce((sum, s) => sum + (s.records_synced || 0), 0)
  const activeSources = sources.filter((s) => s.is_active).length
  const runningJobs = jobs.filter((j) => j.status === "RUNNING").length
  const failedJobs = jobs.filter((j) => j.status === "FAILED").length

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Synced Contacts</CardTitle>
            <Users className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalContacts.toLocaleString()}</div>
            <p className="text-xs text-gray-500">Across all data sources</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sources</CardTitle>
            <Database className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeSources}</div>
            <p className="text-xs text-gray-500">{sources.length} total configured</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Running Syncs</CardTitle>
            <Activity className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{runningJobs}</div>
            <p className="text-xs text-gray-500">Active sync jobs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed Syncs</CardTitle>
            <AlertTriangle className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{failedJobs}</div>
            <p className="text-xs text-gray-500">Requires attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Data Sources</TabsTrigger>
          <TabsTrigger value="jobs">Sync History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Connected Data Sources</CardTitle>
                  <CardDescription>Manage your external data source connections</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={fetchData}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Contacts</TableHead>
                      <TableHead>Last Sync</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Auto Sync</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sources.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          No data sources configured
                        </TableCell>
                      </TableRow>
                    ) : (
                      sources.map((source) => (
                        <TableRow key={source.id}>
                          <TableCell className="font-medium">{source.name}</TableCell>
                          <TableCell>{getSourceTypeBadge(source.source_type)}</TableCell>
                          <TableCell>{(source.records_synced || 0).toLocaleString()}</TableCell>
                          <TableCell>
                            {source.last_sync_at
                              ? formatDistanceToNow(new Date(source.last_sync_at), { addSuffix: true })
                              : "Never"}
                          </TableCell>
                          <TableCell>{getStatusBadge(source.sync_status || "PENDING")}</TableCell>
                          <TableCell>
                            {source.auto_sync ? (
                              <Badge variant="outline" className="text-green-700">
                                Every {source.sync_interval}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-gray-500">
                                Manual
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => triggerSync(source.id)}
                              disabled={syncingSourceId === source.id}
                            >
                              {syncingSourceId === source.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <Play className="h-4 w-4 mr-1" />
                                  Sync Now
                                </>
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Sync Job History</CardTitle>
                  <CardDescription>Recent sync operations and their status</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={fetchData}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Records</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Duration</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                          No sync jobs found
                        </TableCell>
                      </TableRow>
                    ) : (
                      jobs.map((job) => {
                        const progress =
                          job.total_records > 0
                            ? Math.round((job.processed_records / job.total_records) * 100)
                            : job.status === "RUNNING"
                              ? 50
                              : 100
                        const duration =
                          job.completed_at && job.started_at
                            ? Math.round(
                                (new Date(job.completed_at).getTime() - new Date(job.started_at).getTime()) / 1000,
                              )
                            : null

                        return (
                          <TableRow key={job.id}>
                            <TableCell className="font-medium">{job.source_name}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{job.job_type}</Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {job.processed_records.toLocaleString()}
                                {job.total_records > 0 && ` / ${job.total_records.toLocaleString()}`}
                              </div>
                              {job.failed_records > 0 && (
                                <div className="text-xs text-red-600">{job.failed_records} failed</div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="w-24">
                                <Progress value={progress} className="h-2" />
                              </div>
                            </TableCell>
                            <TableCell>{getStatusBadge(job.status)}</TableCell>
                            <TableCell className="text-sm text-gray-500">
                              {formatDistanceToNow(new Date(job.started_at), { addSuffix: true })}
                            </TableCell>
                            <TableCell className="text-sm text-gray-500">{duration ? `${duration}s` : "-"}</TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

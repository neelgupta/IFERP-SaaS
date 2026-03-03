"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  TrendingUp,
  TrendingDown,
  Send,
  Eye,
  MousePointer,
  Zap,
  Calendar,
  Download,
  Loader2,
  ArrowRight,
  UserX,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { useRole } from "@/lib/contexts/role-context"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"

interface AggregateStats {
  totalCampaigns: number
  totalEmailsSent: number
  totalDelivered: number
  totalOpened: number
  totalClicked: number
  totalUnsubscribed: number
  avgOpenRate: number
  avgClickRate: number
  avgDeliveryRate: number
  avgUnsubscribeRate: number
  openRateTrend: number
  clickRateTrend: number
  deliveryRateTrend: number
}

interface CampaignSummary {
  id: string
  title: string
  sentAt: string
  recipients: number
  delivered: number
  openRate: number
  clickRate: number
  unsubscribeRate: number
}

interface Unsubscriber {
  maskedEmail: string
  maskedName: string
  plan: string
  unsubscribedAt: string
}

export default function NewsletterReportsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState("30d")
  const [stats, setStats] = useState<AggregateStats>({
    totalCampaigns: 0,
    totalEmailsSent: 0,
    totalDelivered: 0,
    totalOpened: 0,
    totalClicked: 0,
    totalUnsubscribed: 0,
    avgOpenRate: 0,
    avgClickRate: 0,
    avgDeliveryRate: 0,
    avgUnsubscribeRate: 0,
    openRateTrend: 0,
    clickRateTrend: 0,
    deliveryRateTrend: 0,
  })
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([])
  const [recentUnsubscribers, setRecentUnsubscribers] = useState<Unsubscriber[]>([])
  const [unsubTotal, setUnsubTotal] = useState(0)
  const [isLoadingUnsubs, setIsLoadingUnsubs] = useState(true)

  const fetchStats = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await fetch(`/api/admin/newsletter/reports/aggregate?timeRange=${timeRange}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch stats")
      }

      if (data.stats) {
        setStats(data.stats)
      }
    } catch (err) {
      console.error("Failed to fetch stats:", err)
      setError(err instanceof Error ? err.message : "Failed to fetch stats")
    } finally {
      setIsLoading(false)
    }
  }, [timeRange])

  const fetchCampaigns = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/newsletter/campaigns?status=SENT&limit=10`)
      const data = await response.json()

      if (data.campaigns && Array.isArray(data.campaigns)) {
        setCampaigns(
          data.campaigns.map((c: any) => ({
            id: c.id,
            title: c.title || c.subject,
            sentAt: c.sentAt || c.sent_at,
            recipients: c.totalRecipients || c.total_recipients || 0,
            delivered: c.stats?.totalDelivered || c.stats?.total_delivered || 0,
            openRate: c.stats?.openRate || c.stats?.open_rate || 0,
            clickRate: c.stats?.clickRate || c.stats?.click_rate || 0,
            unsubscribeRate: c.stats?.unsubscribeRate || c.stats?.unsubscribe_rate || 0,
          })),
        )
      }
    } catch (err) {
      console.error("Failed to fetch campaigns:", err)
    }
  }, [])

  const fetchUnsubscribers = useCallback(async () => {
    try {
      setIsLoadingUnsubs(true)
      const response = await fetch("/api/admin/newsletter/unsubscribers?limit=10&page=1")
      if (response.ok) {
        const data = await response.json()
        setRecentUnsubscribers(data.unsubscribers || [])
        setUnsubTotal(data.total || 0)
      }
    } catch (err) {
      console.error("Failed to fetch unsubscribers:", err)
    } finally {
      setIsLoadingUnsubs(false)
    }
  }, [])

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }

    fetchStats()
    fetchCampaigns()
    fetchUnsubscribers()
  }, [activeRole, setActiveRole, userRoles, router, fetchStats, fetchCampaigns, fetchUnsubscribers])

  const handleExport = async () => {
    const csvContent = [
      ["Newsletter Reports Export"],
      ["Date Range", timeRange],
      [],
      ["Key Metrics"],
      ["Metric", "Value"],
      ["Total Campaigns", stats.totalCampaigns],
      ["Total Emails Sent", stats.totalEmailsSent],
      ["Total Delivered", stats.totalDelivered],
      ["Average Delivery Rate", `${stats.avgDeliveryRate}%`],
      ["Average Open Rate", `${stats.avgOpenRate}%`],
      ["Average Click Rate", `${stats.avgClickRate}%`],
      ["Average Unsubscribe Rate", `${stats.avgUnsubscribeRate}%`],
    ]
      .map((row) => row.join(","))
      .join("\n")

    const element = document.createElement("a")
    element.setAttribute("href", "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent))
    element.setAttribute("download", `newsletter-reports-${new Date().toISOString().split("T")[0]}.csv`)
    element.style.display = "none"
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Newsletter Reports</h1>
          <p className="text-muted-foreground mt-2">Aggregate analytics across all your campaigns</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-full sm:w-[150px]">
              <Calendar className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Campaigns Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCampaigns}</div>
            <p className="text-xs text-muted-foreground">{stats.totalEmailsSent.toLocaleString()} total emails</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
            <Zap className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-green-600">{stats.avgDeliveryRate.toFixed(1)}%</div>
              {stats.deliveryRateTrend !== 0 && (
                <Badge
                  variant="secondary"
                  className={stats.deliveryRateTrend >= 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}
                >
                  {stats.deliveryRateTrend >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {Math.abs(stats.deliveryRateTrend)}%
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">vs. previous period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Open Rate</CardTitle>
            <Eye className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-blue-600">{stats.avgOpenRate.toFixed(1)}%</div>
              {stats.openRateTrend !== 0 && (
                <Badge
                  variant="secondary"
                  className={stats.openRateTrend >= 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}
                >
                  {stats.openRateTrend >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {Math.abs(stats.openRateTrend)}%
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">vs. previous period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Click Rate</CardTitle>
            <MousePointer className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-purple-600">{stats.avgClickRate.toFixed(1)}%</div>
              {stats.clickRateTrend !== 0 && (
                <Badge
                  variant="secondary"
                  className={stats.clickRateTrend >= 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}
                >
                  {stats.clickRateTrend >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {Math.abs(stats.clickRateTrend)}%
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">vs. previous period</p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Benchmarks */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Benchmarks</CardTitle>
          <CardDescription>How your metrics compare to industry standards</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Delivery Rate</span>
              <span className="font-medium">{stats.avgDeliveryRate.toFixed(1)}% (Industry avg: 98%)</span>
            </div>
            <div className="relative">
              <Progress value={stats.avgDeliveryRate} max={100} className="h-3" />
              <div
                className="absolute top-0 w-0.5 h-3 bg-gray-400"
                style={{ left: `${(98 / 100) * 100}%` }}
                title="Industry average: 98%"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Open Rate</span>
              <span className="font-medium">{stats.avgOpenRate.toFixed(1)}% (Industry avg: 21%)</span>
            </div>
            <div className="relative">
              <Progress value={stats.avgOpenRate} max={50} className="h-3" />
              <div
                className="absolute top-0 w-0.5 h-3 bg-gray-400"
                style={{ left: `${(21 / 50) * 100}%` }}
                title="Industry average: 21%"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Click Rate</span>
              <span className="font-medium">{stats.avgClickRate.toFixed(1)}% (Industry avg: 2.5%)</span>
            </div>
            <div className="relative">
              <Progress value={stats.avgClickRate} max={15} className="h-3" />
              <div
                className="absolute top-0 w-0.5 h-3 bg-gray-400"
                style={{ left: `${(2.5 / 15) * 100}%` }}
                title="Industry average: 2.5%"
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Unsubscribe Rate</span>
              <span className="font-medium">{stats.avgUnsubscribeRate.toFixed(2)}% (Industry avg: 0.5%)</span>
            </div>
            <div className="relative">
              <Progress value={stats.avgUnsubscribeRate} max={1} className="h-3 [&>div]:bg-red-500" />
              <div
                className="absolute top-0 w-0.5 h-3 bg-gray-400"
                style={{ left: `${(0.5 / 1) * 100}%` }}
                title="Industry average: 0.5%"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campaign Comparison - Now using real data */}
      <Card>
        <CardHeader>
          <CardTitle>Campaign Comparison</CardTitle>
          <CardDescription>Performance metrics for recent campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No sent campaigns found</p>
              <p className="text-sm">Send your first campaign to see analytics here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead className="hidden sm:table-cell">Sent</TableHead>
                    <TableHead className="text-right hidden md:table-cell">Recipients</TableHead>
                    <TableHead className="text-right hidden md:table-cell">Delivered</TableHead>
                    <TableHead className="text-right">Open Rate</TableHead>
                    <TableHead className="text-right hidden sm:table-cell">Click Rate</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium max-w-[150px] sm:max-w-[200px] truncate">
                        {campaign.title}
                      </TableCell>
                      <TableCell className="text-muted-foreground hidden sm:table-cell">
                        {campaign.sentAt ? new Date(campaign.sentAt).toLocaleDateString() : "-"}
                      </TableCell>
                      <TableCell className="text-right hidden md:table-cell">
                        {campaign.recipients.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right hidden md:table-cell">
                        {campaign.delivered.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={campaign.openRate >= stats.avgOpenRate ? "text-green-600 font-medium" : ""}>
                          {campaign.openRate.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell className="text-right hidden sm:table-cell">
                        <span className={campaign.clickRate >= stats.avgClickRate ? "text-green-600 font-medium" : ""}>
                          {campaign.clickRate.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => router.push(`/admin/newsletters/campaigns/${campaign.id}`)}
                        >
                          View
                          <ArrowRight className="ml-1 h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      {/* Recent Unsubscribers */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UserX className="h-5 w-5 text-muted-foreground" />
                Recent Unsubscribers
              </CardTitle>
              <CardDescription>
                {unsubTotal > 0 ? `${unsubTotal} total unsubscribed contacts` : "Users who unsubscribed from your newsletters"}
              </CardDescription>
            </div>
            {unsubTotal > 10 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/admin/newsletters/reports/unsubscribers")}
              >
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoadingUnsubs ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : recentUnsubscribers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <UserX className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No unsubscribers yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="hidden sm:table-cell">Plan</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentUnsubscribers.map((unsub, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{unsub.maskedName}</TableCell>
                      <TableCell className="text-muted-foreground">{unsub.maskedEmail}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {unsub.plan ? (
                          <Badge variant="secondary" className="text-xs">{unsub.plan}</Badge>
                        ) : (
                          <span className="text-muted-foreground">--</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {new Date(unsub.unsubscribedAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

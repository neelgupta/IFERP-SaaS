"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Plus,
  Search,
  MoreHorizontal,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  Pause,
  Loader2,
  BarChart3,
  Eye,
  Edit,
  Copy,
  Trash2,
  Calendar,
  Filter,
  AlertCircle,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRole } from "@/lib/contexts/role-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"

interface Campaign {
  id: string
  title: string
  subject: string
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "PAUSED" | "CANCELLED"
  scheduledAt: string | null
  sentAt: string | null
  totalRecipients: number
  totalSent: number
  stats: {
    deliveryRate: number
    openRate: number
    clickRate: number
    bounceRate: number
    unsubscribeRate: number
  } | null
  createdAt: string
  createdByName: string
}

const statusConfig: Record<string, { label: string; icon: typeof Send; color: string; bgColor: string }> = {
  DRAFT: { label: "Draft", icon: Edit, color: "text-gray-600", bgColor: "bg-gray-100" },
  SCHEDULED: { label: "Scheduled", icon: Clock, color: "text-blue-600", bgColor: "bg-blue-100" },
  SENDING: { label: "Sending", icon: Loader2, color: "text-yellow-600", bgColor: "bg-yellow-100" },
  SENT: { label: "Sent", icon: CheckCircle, color: "text-green-600", bgColor: "bg-green-100" },
  PAUSED: { label: "Paused", icon: Pause, color: "text-orange-600", bgColor: "bg-orange-100" },
  CANCELLED: { label: "Cancelled", icon: XCircle, color: "text-red-600", bgColor: "bg-red-100" },
}

export default function CampaignsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { activeRole, setActiveRole, userRoles } = useRole()

  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [hasNewsletterAccess, setHasNewsletterAccess] = useState(true)
  const [accessCheckLoading, setAccessCheckLoading] = useState(true)

  const isSalesTeamMember = activeRole === "SALES_TEAM"

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const response = await fetch("/api/admin/newsletters/check-access")
        if (response.status === 403) {
          setHasNewsletterAccess(false)
          router.push("/admin/messaging")
        } else if (response.ok) {
          setHasNewsletterAccess(true)
        }
      } catch (error) {
        // Silent fail - default to having access
      } finally {
        setAccessCheckLoading(false)
      }
    }

    checkAccess()
  }, [router])

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN" && activeRole !== "SALES_TEAM") {
      setActiveRole("ADMIN")
    }
    fetchCampaigns()
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchCampaigns = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/newsletter/campaigns")

      if (response.ok) {
        const data = await response.json()
        // Transform API response to match component interface
        const transformedCampaigns: Campaign[] = (data.campaigns || []).map((c: any) => ({
          id: c.id,
          title: c.title,
          subject: c.subject,
          status: c.status || "DRAFT",
          scheduledAt: c.scheduledAt || c.scheduled_at || null,
          sentAt: c.sentAt || c.sent_at || null,
          totalRecipients: c.totalRecipients || c.total_recipients || 0,
          totalSent: c.totalSent || c.total_sent || 0,
          stats: c.stats
            ? {
                deliveryRate: c.stats.deliveryRate || c.stats.delivery_rate || 0,
                openRate: c.stats.openRate || c.stats.open_rate || 0,
                clickRate: c.stats.clickRate || c.stats.click_rate || 0,
                bounceRate: c.stats.bounceRate || c.stats.bounce_rate || 0,
                unsubscribeRate: c.stats.unsubscribeRate || c.stats.unsubscribe_rate || 0,
              }
            : null,
          createdAt: c.createdAt || c.created_at,
          createdByName: c.createdByName || c.created_by_name || "Unknown",
        }))
        setCampaigns(transformedCampaigns)
      } else {
        setCampaigns([])
      }
    } catch (error) {
      console.error("Failed to fetch campaigns:", error)
      setCampaigns([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteCampaign = async (campaignId: string) => {
    if (!confirm("Are you sure you want to delete this campaign?")) return

    try {
      const response = await fetch(`/api/admin/newsletter/campaigns/${campaignId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setCampaigns(campaigns.filter((c) => c.id !== campaignId))
        toast({
          title: "Campaign Deleted",
          description: "The campaign has been deleted successfully.",
        })
      } else {
        throw new Error("Failed to delete campaign")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete campaign. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDuplicateCampaign = async (campaignId: string) => {
    try {
      const response = await fetch(`/api/admin/newsletter/campaigns/${campaignId}/duplicate`, {
        method: "POST",
      })

      if (response.ok) {
        fetchCampaigns()
        toast({
          title: "Campaign Duplicated",
          description: "A copy of the campaign has been created as a draft.",
        })
      } else {
        throw new Error("Failed to duplicate campaign")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to duplicate campaign. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleCancelSchedule = async (campaignId: string) => {
    if (!confirm("Are you sure you want to cancel this scheduled campaign?")) return

    try {
      const response = await fetch(`/api/admin/newsletter/campaigns/${campaignId}/cancel`, {
        method: "POST",
      })

      if (response.ok) {
        fetchCampaigns()
        toast({
          title: "Schedule Cancelled",
          description: "The campaign schedule has been cancelled.",
        })
      } else {
        throw new Error("Failed to cancel schedule")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to cancel schedule. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handlePauseSending = async (campaignId: string) => {
    try {
      const response = await fetch(`/api/admin/newsletter/campaigns/${campaignId}/pause`, {
        method: "POST",
      })

      if (response.ok) {
        fetchCampaigns()
        toast({
          title: "Sending Paused",
          description: "The campaign sending has been paused.",
        })
      } else {
        throw new Error("Failed to pause sending")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to pause sending. Please try again.",
        variant: "destructive",
      })
    }
  }

  const filteredCampaigns = campaigns.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalSent = campaigns.filter((c) => c.status === "SENT").length
  const totalScheduled = campaigns.filter((c) => c.status === "SCHEDULED").length
  const totalDrafts = campaigns.filter((c) => c.status === "DRAFT").length
  const avgOpenRate =
    campaigns.filter((c) => c.stats).reduce((sum, c) => sum + (c.stats?.openRate || 0), 0) /
      campaigns.filter((c) => c.stats).length || 0

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status] || statusConfig["DRAFT"]
    const Icon = config.icon
    return (
      <Badge variant="secondary" className={`gap-1 ${config.bgColor} ${config.color}`}>
        <Icon className={`h-3 w-3 ${status === "SENDING" ? "animate-spin" : ""}`} />
        {config.label}
      </Badge>
    )
  }

  if (accessCheckLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!hasNewsletterAccess) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>You do not have permission to access newsletters.</AlertDescription>
        </Alert>
      </div>
    )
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
          <h1 className="text-3xl font-bold tracking-tight">Newsletter Campaigns</h1>
          <p className="text-muted-foreground mt-2">
            Create, schedule, and track email campaigns to your contact groups
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={fetchCampaigns} disabled={isLoading}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            onClick={(e) => {
              e.stopPropagation()
              router.push("/admin/newsletters/campaigns/new")
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            New Campaign
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Campaigns Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSent}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
            <Calendar className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{totalScheduled}</div>
            <p className="text-xs text-muted-foreground">Upcoming campaigns</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Drafts</CardTitle>
            <Edit className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{totalDrafts}</div>
            <p className="text-xs text-muted-foreground">In progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Open Rate</CardTitle>
            <Eye className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{avgOpenRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Across sent campaigns</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search campaigns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SCHEDULED">Scheduled</SelectItem>
            <SelectItem value="SENDING">Sending</SelectItem>
            <SelectItem value="SENT">Sent</SelectItem>
            <SelectItem value="PAUSED">Paused</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Campaigns Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Campaigns</CardTitle>
          <CardDescription>Manage your newsletter campaigns and view performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">Recipients</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Open Rate</TableHead>
                  <TableHead className="text-right hidden lg:table-cell">Click Rate</TableHead>
                  <TableHead className="hidden sm:table-cell">Sent / Scheduled</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCampaigns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No campaigns found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCampaigns.map((campaign) => (
                    <TableRow
                      key={campaign.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => router.push(`/admin/newsletters/campaigns/${campaign.id}`)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">{campaign.title}</div>
                          <div className="text-sm text-muted-foreground truncate max-w-[300px]">{campaign.subject}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(campaign.status)}</TableCell>
                      <TableCell className="text-right hidden sm:table-cell">
                        {campaign.totalRecipients > 0 ? (
                          <span>
                            {campaign.status === "SENDING" ? (
                              <>
                                {campaign.totalSent.toLocaleString()}/{campaign.totalRecipients.toLocaleString()}
                              </>
                            ) : (
                              campaign.totalRecipients.toLocaleString()
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right hidden md:table-cell">
                        {campaign.stats ? (
                          <span className="text-green-600 font-medium">{campaign.stats.openRate.toFixed(1)}%</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right hidden lg:table-cell">
                        {campaign.stats ? (
                          <span className="text-blue-600 font-medium">{campaign.stats.clickRate.toFixed(1)}%</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {campaign.sentAt ? (
                          <span className="text-sm">{new Date(campaign.sentAt).toLocaleDateString()}</span>
                        ) : campaign.scheduledAt ? (
                          <span className="text-sm text-blue-600">
                            {new Date(campaign.scheduledAt).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">Not scheduled</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                router.push(`/admin/newsletters/campaigns/${campaign.id}`)
                              }}
                            >
                              <BarChart3 className="mr-2 h-4 w-4" />
                              View Report
                            </DropdownMenuItem>
                            {campaign.status === "DRAFT" && (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  router.push(`/admin/newsletters/campaigns/${campaign.id}/edit`)
                                }}
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Campaign
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDuplicateCampaign(campaign.id)
                              }}
                            >
                              <Copy className="mr-2 h-4 w-4" />
                              Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {campaign.status === "DRAFT" && !isSalesTeamMember && (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteCampaign(campaign.id)
                                }}
                                className="text-red-600"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            )}
                            {campaign.status === "SCHEDULED" && (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleCancelSchedule(campaign.id)
                                }}
                                className="text-orange-600"
                              >
                                <XCircle className="mr-2 h-4 w-4" />
                                Cancel Schedule
                              </DropdownMenuItem>
                            )}
                            {campaign.status === "SENDING" && (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handlePauseSending(campaign.id)
                                }}
                                className="text-orange-600"
                              >
                                <Pause className="mr-2 h-4 w-4" />
                                Pause Sending
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

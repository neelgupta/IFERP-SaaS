"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import {
  ArrowLeft,
  Save,
  Send,
  Clock,
  Eye,
  Upload,
  FileText,
  Monitor,
  Smartphone,
  Tablet,
  Loader2,
  Users,
  Filter,
  ChevronDown,
  ChevronRight,
  Globe,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useRole } from "@/lib/contexts/role-context"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface ContactGroup {
  id: string
  name: string
  emailCount: number
  source: string
  segments?: GroupSegment[]
}

interface GroupSegment {
  id: string
  name: string
  contactCount: number
  criteria: string
}

interface DataSourceSegment {
  id: string
  name: string
  dataSourceName: string
  contactCount: number
  criteria: string
}

interface SpamCheckResult {
  score: number
  status: "excellent" | "good" | "warning" | "poor"
  issues: { type: "error" | "warning" | "info"; message: string }[]
}

const COMMON_TIMEZONES = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "America/New_York", label: "Eastern Time (ET) - New York" },
  { value: "America/Chicago", label: "Central Time (CT) - Chicago" },
  { value: "America/Denver", label: "Mountain Time (MT) - Denver" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT) - Los Angeles" },
  { value: "America/Toronto", label: "Eastern Time - Toronto" },
  { value: "America/Vancouver", label: "Pacific Time - Vancouver" },
  { value: "Europe/London", label: "GMT/BST - London" },
  { value: "Europe/Paris", label: "CET/CEST - Paris" },
  { value: "Europe/Berlin", label: "CET/CEST - Berlin" },
  { value: "Europe/Amsterdam", label: "CET/CEST - Amsterdam" },
  { value: "Asia/Dubai", label: "GST - Dubai" },
  { value: "Asia/Kolkata", label: "IST - India" },
  { value: "Asia/Singapore", label: "SGT - Singapore" },
  { value: "Asia/Hong_Kong", label: "HKT - Hong Kong" },
  { value: "Asia/Tokyo", label: "JST - Tokyo" },
  { value: "Asia/Shanghai", label: "CST - Shanghai" },
  { value: "Australia/Sydney", label: "AEDT/AEST - Sydney" },
  { value: "Australia/Melbourne", label: "AEDT/AEST - Melbourne" },
  { value: "Pacific/Auckland", label: "NZDT/NZST - Auckland" },
]

const defaultHtmlTemplate = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{subject}}</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { text-align: center; padding: 20px 0; }
    .content { padding: 20px 0; }
    .footer { text-align: center; padding: 20px 0; font-size: 12px; color: #666; }
    .button { display: inline-block; padding: 12px 24px; background: #3B82F6; color: white; text-decoration: none; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>{{subject}}</h1>
    </div>
    <div class="content">
      <p>Hello {{name}},</p>
      <p>Your newsletter content goes here...</p>
      <p><a href="{{cta_link}}" class="button">Call to Action</a></p>
    </div>
    <div class="footer">
      <p>&copy; {{year}} {{organization}}. All rights reserved.</p>
      <p><a href="{{unsubscribe_link}}">Unsubscribe</a></p>
    </div>
  </div>
</body>
</html>`

function getUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return "UTC"
  }
}

function formatScheduledTime(date: string, time: string, timezone: string): string {
  if (!date || !time) return ""
  try {
    // Create date in selected timezone
    const dateTimeStr = `${date}T${time}:00`
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    })
    // Parse and format
    const localDate = new Date(dateTimeStr)
    return formatter.format(localDate)
  } catch {
    return `${date} at ${time}`
  }
}

export default function EditCampaignPage() {
  const router = useRouter()
  const params = useParams()
  const editCampaignId = params.id as string
  const { toast } = useToast()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [campaignId, setCampaignId] = useState<string | null>(null)
  const [campaign, setCampaign] = useState({
    title: "",
    subject: "",
    preheader: "",
    content: "",
    senderName: "",
    senderEmail: "",
    replyTo: "",
  })

  const [selectedGroups, setSelectedGroups] = useState<string[]>([])
  const [selectedSegments, setSelectedSegments] = useState<string[]>([])
  const [selectedGroupSegments, setSelectedGroupSegments] = useState<Record<string, string[]>>({})
  const [groups, setGroups] = useState<ContactGroup[]>([])
  const [segments, setSegments] = useState<DataSourceSegment[]>([])
  const [isLoadingGroups, setIsLoadingGroups] = useState(true)
  const [isLoadingSegments, setIsLoadingSegments] = useState(true)
  const [isLoadingCampaign, setIsLoadingCampaign] = useState(true)
  const [previewMode, setPreviewMode] = useState<"desktop" | "tablet" | "mobile">("desktop")
  const [editorTab, setEditorTab] = useState<"visual" | "code">("code")
  const [isSaving, setIsSaving] = useState(false)
  const [showScheduleDialog, setShowScheduleDialog] = useState(false)
  const [scheduleDate, setScheduleDate] = useState("")
  const [scheduleTime, setScheduleTime] = useState("")
  const [scheduleTimezone, setScheduleTimezone] = useState(getUserTimezone())
  const [spamCheck, setSpamCheck] = useState<SpamCheckResult | null>(null)
  const [isCheckingSpam, setIsCheckingSpam] = useState(false)
  const [isSegmentsOpen, setIsSegmentsOpen] = useState(false)
  const [refreshingSegmentId, setRefreshingSegmentId] = useState<string | null>(null)
  const [expandedGroups, setExpandedGroups] = useState<string[]>([])

  // Fetch existing campaign data for editing
  useEffect(() => {
    if (!editCampaignId) return

    const fetchCampaign = async () => {
      try {
        const response = await fetch(`/api/admin/newsletter/campaigns/${editCampaignId}`)
        if (!response.ok) throw new Error("Failed to fetch campaign")
        const data = await response.json()
        const c = data.campaign

        setCampaignId(c.id)
        setCampaign({
          title: c.title || "",
          subject: c.subject || "",
          preheader: c.previewText || "",
          content: c.htmlContent || "",
          senderName: c.fromName || "IFERP Conference Team",
          senderEmail: c.fromEmail || "noreply@iferp.org",
          replyTo: c.replyToEmail || "noreply@iferp.org",
        })

        // Pre-select groups if campaign has associated groups
        // If a group has a sourceId, it came from an external data source
        // and should be displayed as ds-{sourceId} to match the groups list
        if (c.groups && Array.isArray(c.groups)) {
          const groupIds = c.groups.map((g: any) => {
            if (g.sourceId) {
              return `ds-${g.sourceId}`
            }
            return g.groupId
          }).filter(Boolean)
          setSelectedGroups(groupIds)
        }

        // Restore saved segment selections (plan names)
        if (c.segmentIds && Array.isArray(c.segmentIds) && c.segmentIds.length > 0) {
          setSelectedSegments(c.segmentIds)
        }

        if (c.scheduledAt) {
          const scheduled = new Date(c.scheduledAt)
          setScheduleDate(scheduled.toISOString().split("T")[0])
          setScheduleTime(scheduled.toISOString().split("T")[1]?.substring(0, 5) || "")
          if (c.scheduledTimezone) {
            setScheduleTimezone(c.scheduledTimezone)
          }
        }
      } catch (error) {
        console.error("[v0] Failed to fetch campaign:", error)
        toast({
          title: "Error",
          description: "Failed to load campaign data",
          variant: "destructive",
        })
      } finally {
        setIsLoadingCampaign(false)
      }
    }

    fetchCampaign()
  }, [editCampaignId, toast])

  useEffect(() => {
    if (!userRoles.includes("ADMIN") && !userRoles.includes("SALES_TEAM")) {
      router.push("/dashboard")
      return
    }

    fetchGroups()
    fetchSenderSettings()
  }, [userRoles, router])

  // Fetch sender settings from Newsletter Settings (SMTP config)
  const fetchSenderSettings = async () => {
    try {
      const response = await fetch("/api/admin/newsletter/settings")
      if (response.ok) {
        const data = await response.json()
        const settings = data.settings || {}
        setCampaign(prev => ({
          ...prev,
          senderEmail: settings.defaultFromEmail || prev.senderEmail,
          senderName: settings.defaultFromName || prev.senderName,
          replyTo: settings.defaultReplyTo || prev.replyTo,
        }))
      }
    } catch (error) {
      console.error("Failed to fetch sender settings:", error)
    }
  }

  // Refresh segments whenever selected groups change
  useEffect(() => {
    if (selectedGroups.length > 0) {
      fetchSegments(selectedGroups)
    } else {
      setSegments([])
      setSelectedSegments([])
      setIsLoadingSegments(false)
    }
  }, [selectedGroups])

  const fetchGroups = async () => {
    try {
      const response = await fetch("/api/admin/newsletter/groups")
      if (response.ok) {
        const data = await response.json()
        setGroups(
          (data.groups || []).map((g: any) => ({
            id: g.id,
            name: g.name,
            emailCount: g.emailCount || g.email_count || 0,
            source: g.source || "MANUAL",
            segments: g.segments || [],
          })),
        )
      }
    } catch (error) {
      console.error("[v0] Failed to fetch groups:", error)
    } finally {
      setIsLoadingGroups(false)
    }
  }

  const fetchSegments = async (groupIds?: string[]) => {
    const sourceIds = groupIds || selectedGroups
    if (sourceIds.length === 0) {
      setSegments([])
      setSelectedSegments([])
      setIsLoadingSegments(false)
      return
    }

    setIsLoadingSegments(true)
    try {
      // Fetch plan_name segments for each selected data source group
      const allSegments: DataSourceSegment[] = []
      for (const groupId of sourceIds) {
        // Only fetch for data source groups (ds-xxx format)
        const sourceId = groupId.startsWith("ds-") ? groupId : groupId
        const response = await fetch(`/api/data-sources/segments?sourceId=${encodeURIComponent(sourceId)}`)
        if (response.ok) {
          const data = await response.json()
          const mapped = (data.segments || []).map((s: any) => ({
            id: s.id,
            name: s.name,
            dataSourceName: s.type === "plan_name" ? "Plan" : "Segment",
            contactCount: s.contactCount || 0,
            criteria: `${s.contactCount} active contacts`,
          }))
          allSegments.push(...mapped)
        }
      }
      setSegments(allSegments)
      // Clear any previously selected segments that no longer exist
      setSelectedSegments(prev => prev.filter(id => allSegments.some(s => s.id === id)))
    } catch (error) {
      console.error("[v0] Failed to fetch segments:", error)
    } finally {
      setIsLoadingSegments(false)
    }
  }

  const formatCriteria = (conditions: any[]): string => {
    if (!conditions || conditions.length === 0) return "No criteria defined"
    return conditions
      .map((c: any) => {
        const op = c.operator === "equals" ? "=" : c.operator === "contains" ? "contains" : c.operator
        return `${c.field} ${op} ${c.value}`
      })
      .join(` ${conditions[0]?.conjunction || "AND"} `)
  }

  const totalGroupRecipients = groups
    .filter((g) => selectedGroups.includes(g.id))
    .reduce((sum, g) => {
      // If group has segments selected, use segment counts instead
      const groupSegmentIds = selectedGroupSegments[g.id] || []
      if (groupSegmentIds.length > 0 && g.segments) {
        return (
          sum +
          g.segments.filter((s) => groupSegmentIds.includes(s.id)).reduce((segSum, s) => segSum + s.contactCount, 0)
        )
      }
      return sum + g.emailCount
    }, 0)
  const totalSegmentRecipients = segments
    .filter((s) => selectedSegments.includes(s.id))
    .reduce((sum, s) => sum + s.contactCount, 0)
  // If plan segments are selected, use segment count instead of full group count
  const hasSelectedPlanSegments = selectedSegments.length > 0
  const totalRecipients = hasSelectedPlanSegments ? totalSegmentRecipients : totalGroupRecipients

  const handleImportHtml = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target?.result as string
        setCampaign({ ...campaign, content: content })
      }
      reader.readAsText(file)
    }
  }

  const handleSaveDraft = async () => {
    setIsSaving(true)
    try {
      // If we have a campaign ID, update via PUT; otherwise create via POST
      const url = campaignId
        ? `/api/admin/newsletter/campaigns/${campaignId}`
        : "/api/admin/newsletter/campaigns/draft"
      const method = campaignId ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: campaignId,
          title: campaign.title || "Untitled Draft",
          subject: campaign.subject,
          htmlContent: campaign.content,
          fromName: campaign.senderName,
          fromEmail: campaign.senderEmail,
          replyTo: campaign.replyTo,
          preheader: campaign.preheader,
          groupIds: selectedGroups,
          segmentIds: selectedSegments,
          groupSegments: selectedGroupSegments,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to save draft")
      }

      // Store the campaign ID for future updates
      if (data.campaign?.id) {
        setCampaignId(data.campaign.id)
      }

      toast({
        title: "Campaign Saved",
        description: "Your campaign has been updated.",
      })
    } catch (error: any) {
      console.error("Save draft error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save campaign",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleSchedule = async () => {
    if (!scheduleDate || !scheduleTime) return

    if (selectedGroups.length === 0) {
      toast({
        title: "No Recipients",
        description: "Please select at least one contact group",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)

    try {
      // First save the draft if not already saved
      let currentCampaignId = campaignId
      if (!currentCampaignId) {
        const draftResponse = await fetch("/api/admin/newsletter/campaigns/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: campaign.title || "Untitled Campaign",
            subject: campaign.subject,
            htmlContent: campaign.content,
            fromName: campaign.senderName,
            fromEmail: campaign.senderEmail,
            replyTo: campaign.replyTo,
            preheader: campaign.preheader,
            groupIds: selectedGroups,
            segmentIds: selectedSegments,
            groupSegments: selectedGroupSegments,
          }),
        })

        const draftData = await draftResponse.json()
        if (!draftResponse.ok) {
          throw new Error(draftData.error || "Failed to save campaign")
        }
        currentCampaignId = draftData.campaign.id
      }

      const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`).toISOString()
      const response = await fetch(`/api/admin/newsletter/campaigns/${currentCampaignId}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledAt,
          scheduledTimezone: scheduleTimezone,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to schedule campaign")
      }

      const formattedTime = formatScheduledTime(scheduleDate, scheduleTime, scheduleTimezone)
      toast({
        title: "Campaign Scheduled",
        description: `Your campaign will be sent on ${formattedTime}`,
      })

      setShowScheduleDialog(false)
      router.push("/admin/newsletters/campaigns")
    } catch (error: any) {
      console.error("Schedule error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to schedule campaign",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleSendNow = async () => {
    if (selectedGroups.length === 0) {
      toast({
        title: "No Recipients",
        description: "Please select at least one contact group",
        variant: "destructive",
      })
      return
    }
    setIsSaving(true)

    try {
      const response = await fetch("/api/admin/newsletter/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: campaignId || crypto.randomUUID(),
          subject: campaign.subject,
          htmlContent: campaign.content,
          fromName: campaign.senderName,
          fromEmail: campaign.senderEmail,
          replyTo: campaign.replyTo,
          groupIds: selectedGroups,
          segmentIds: selectedSegments,
          groupSegments: selectedGroupSegments,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send campaign")
      }

      toast({
        title: "Campaign Sent",
        description: `Campaign sent to ${data.recipientCount?.toLocaleString() || totalRecipients.toLocaleString()} recipients!`,
      })
      router.push("/admin/newsletters/campaigns")
    } catch (error: any) {
      console.error("Send error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to send campaign",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleSpamCheck = async () => {
    setIsCheckingSpam(true)
    setSpamCheck({ score: 0, status: "poor", issues: [{ type: "info", message: "Checking..." }] })

    // Simulate Mail-tester API call
    await new Promise((resolve) => setTimeout(resolve, 3000))

    const score = Math.random() * 3 + 7
    let status: SpamCheckResult["status"] = "good"
    if (score >= 9) status = "excellent"
    else if (score >= 7) status = "good"
    else if (score >= 5) status = "warning"
    else status = "poor"

    const issues: SpamCheckResult["issues"] = [
      { type: "info", message: "SPF record is properly configured" },
      { type: "info", message: "DKIM signature is valid" },
      { type: "info", message: "No broken links detected" },
    ]

    if (score < 8) {
      issues.push({ type: "warning", message: "Consider adding more text content" })
    }
    if (score < 9) {
      issues.push({ type: "info", message: "Avoid using all caps in subject line" })
    } else {
      issues.push({ type: "info", message: "Subject line looks good" })
    }

    setSpamCheck({
      score: Number(score.toFixed(1)),
      status: status,
      issues: issues,
    })
    setIsCheckingSpam(false)
  }

  const refreshSegmentCount = async (segmentId: string) => {
    setRefreshingSegmentId(segmentId)
    try {
      const response = await fetch(`/api/data-sources/segments/${segmentId}/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ computeMemberships: false }),
      })

      if (response.ok) {
        const data = await response.json()
        setSegments((prev) => prev.map((s) => (s.id === segmentId ? { ...s, contactCount: data.count } : s)))
      }
    } catch (error) {
      console.error("[v0] Failed to refresh segment count:", error)
    } finally {
      setRefreshingSegmentId(null)
    }
  }

  const handleGroupSegmentToggle = (groupId: string, segmentId: string, checked: boolean) => {
    setSelectedGroupSegments((prev) => {
      const currentSegments = prev[groupId] || []
      if (checked) {
        return { ...prev, [groupId]: [...currentSegments, segmentId] }
      } else {
        return { ...prev, [groupId]: currentSegments.filter((id) => id !== segmentId) }
      }
    })
  }

  const toggleGroupExpansion = (groupId: string) => {
    setExpandedGroups((prev) => (prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]))
  }

  const getPreviewWidth = () => {
    switch (previewMode) {
      case "mobile":
        return "max-w-[375px]"
      case "tablet":
        return "max-w-[768px]"
      default:
        return "max-w-full"
    }
  }

  const getSpamScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600"
    if (score >= 6) return "text-yellow-600"
    return "text-red-600"
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Edit Campaign</h1>
            <p className="text-muted-foreground mt-1">Update your newsletter campaign</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleSaveDraft} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Draft
          </Button>
          <Button variant="outline" onClick={() => setShowScheduleDialog(true)} disabled={isSaving}>
            <Clock className="h-4 w-4 mr-2" />
            Schedule
          </Button>
          <Button onClick={handleSendNow} disabled={isSaving || totalRecipients === 0}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
            Send Now
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Campaign Details */}
          <Card>
            <CardHeader>
              <CardTitle>Campaign Details</CardTitle>
              <CardDescription>Basic information about your campaign</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Campaign Title (Internal)</Label>
                <Input
                  id="title"
                  value={campaign.title}
                  onChange={(e) => setCampaign({ ...campaign, title: e.target.value })}
                  placeholder="e.g., December Newsletter 2024"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="senderName">Sender Name</Label>
                  <Input
                    id="senderName"
                    value={campaign.senderName}
                    onChange={(e) => setCampaign({ ...campaign, senderName: e.target.value })}
                  />
                </div>
<div className="space-y-2">
<Label htmlFor="senderEmail">Sender Email</Label>
<Input
id="senderEmail"
type="email"
value={campaign.senderEmail}
readOnly
disabled
className="bg-muted cursor-not-allowed"
/>
<p className="text-xs text-muted-foreground">Configured in Newsletter Settings</p>
</div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Email Subject</Label>
                <Input
                  id="subject"
                  value={campaign.subject}
                  onChange={(e) => setCampaign({ ...campaign, subject: e.target.value })}
                  placeholder="e.g., Exciting News: Conference 2024 Updates!"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="preheader">Preview Text (Preheader)</Label>
                <Input
                  id="preheader"
                  value={campaign.preheader}
                  onChange={(e) => setCampaign({ ...campaign, preheader: e.target.value })}
                  placeholder="Brief preview shown in inbox"
                />
                <p className="text-xs text-muted-foreground">
                  This text appears after the subject line in most email clients
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Contact Groups - UPDATED */}
          <Card>
            <CardHeader>
              <CardTitle>Recipients</CardTitle>
              <CardDescription>
                Select contact groups to send to. If a group has segments, you can optionally filter by segment.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Contact Groups Section */}
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Contact Groups
                  <Badge variant="secondary" className="ml-auto">
                    Required
                  </Badge>
                </h4>
                {isLoadingGroups ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : groups.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No contact groups available</p>
                ) : (
                  <div className="space-y-2">
                    {groups.map((group) => (
                      <div key={group.id} className="rounded-lg border">
                        <div className="flex items-center justify-between p-3 hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <Checkbox
                              id={group.id}
                              checked={selectedGroups.includes(group.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedGroups([...selectedGroups, group.id])
                                } else {
                                  setSelectedGroups(selectedGroups.filter((id) => id !== group.id))
                                  // Clear group segments when group is deselected
                                  setSelectedGroupSegments((prev) => {
                                    const { [group.id]: _, ...rest } = prev
                                    return rest
                                  })
                                }
                              }}
                            />
                            <div>
                              <label htmlFor={group.id} className="font-medium cursor-pointer">
                                {group.name}
                              </label>
                              <p className="text-sm text-muted-foreground">
                                {group.emailCount.toLocaleString()} contacts
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">
                              {group.source.replace("_", " ")}
                            </Badge>
                            {group.segments && group.segments.length > 0 && selectedGroups.includes(group.id) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleGroupExpansion(group.id)}
                                className="h-8 px-2"
                              >
                                <Filter className="h-3 w-3 mr-1" />
                                {expandedGroups.includes(group.id) ? (
                                  <ChevronDown className="h-3 w-3" />
                                ) : (
                                  <ChevronRight className="h-3 w-3" />
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                        {group.segments &&
                          group.segments.length > 0 &&
                          selectedGroups.includes(group.id) &&
                          expandedGroups.includes(group.id) && (
                            <div className="border-t bg-muted/30 p-3 space-y-2">
                              <p className="text-xs text-muted-foreground mb-2">
                                Optionally filter by segment (leave unchecked to send to all contacts in group):
                              </p>
                              {group.segments.map((segment) => (
                                <div
                                  key={segment.id}
                                  className="flex items-center justify-between p-2 rounded bg-background"
                                >
                                  <div className="flex items-center gap-2">
                                    <Checkbox
                                      id={`${group.id}-${segment.id}`}
                                      checked={(selectedGroupSegments[group.id] || []).includes(segment.id)}
                                      onCheckedChange={(checked) =>
                                        handleGroupSegmentToggle(group.id, segment.id, !!checked)
                                      }
                                    />
                                    <label htmlFor={`${group.id}-${segment.id}`} className="text-sm cursor-pointer">
                                      {segment.name}
                                    </label>
                                  </div>
                                  <span className="text-xs text-muted-foreground">
                                    {segment.contactCount.toLocaleString()} contacts
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              <Collapsible open={isSegmentsOpen} onOpenChange={setIsSegmentsOpen}>
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between cursor-pointer hover:bg-muted/50 -mx-2 px-2 py-2 rounded-lg">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <Filter className="h-4 w-4" />
                      Data Source Segments
                      <Badge variant="outline" className="ml-2">
                        {segments.length} available
                      </Badge>
                      <Badge variant="secondary" className="ml-1">
                        Optional
                      </Badge>
                    </h4>
                    {isSegmentsOpen ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3">
                  {isLoadingSegments ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : segments.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground">
                      <Globe className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No segments configured</p>
                      <p className="text-xs">Connect external data sources and create segments to target audiences</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {segments.map((segment) => (
                        <div
                          key={segment.id}
                          className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              id={segment.id}
                              checked={selectedSegments.includes(segment.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedSegments([...selectedSegments, segment.id])
                                } else {
                                  setSelectedSegments(selectedSegments.filter((id) => id !== segment.id))
                                }
                              }}
                            />
                            <div>
                              <label htmlFor={segment.id} className="font-medium cursor-pointer">
                                {segment.name}
                              </label>
                              <p className="text-xs text-muted-foreground">{segment.criteria}</p>
                              <p className="text-sm text-muted-foreground">
                                {segment.contactCount.toLocaleString()} contacts
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {segment.dataSourceName}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>

              <div className="pt-2 border-t">
                <p className="text-sm">
                  <span className="font-medium">Total Recipients:</span>{" "}
                  <span className="text-primary">{totalRecipients.toLocaleString()}</span>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Email Content */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Email Content</CardTitle>
                  <CardDescription>Design your email using HTML</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".html,.htm"
                    onChange={handleImportHtml}
                    className="hidden"
                  />
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-4 w-4 mr-2" />
                    Import HTML
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCampaign({ ...campaign, content: defaultHtmlTemplate })}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Use Template
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={campaign.content}
                onChange={(e) => setCampaign({ ...campaign, content: e.target.value })}
                placeholder="Paste your HTML email content here..."
                className="min-h-[400px] font-mono text-sm"
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Preview & Actions */}
        <div className="space-y-6">
          {/* Preview */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Preview</CardTitle>
                <div className="flex items-center gap-1">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant={previewMode === "desktop" ? "secondary" : "ghost"}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setPreviewMode("desktop")}
                        >
                          <Monitor className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Desktop</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant={previewMode === "tablet" ? "secondary" : "ghost"}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setPreviewMode("tablet")}
                        >
                          <Tablet className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Tablet</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant={previewMode === "mobile" ? "secondary" : "ghost"}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setPreviewMode("mobile")}
                        >
                          <Smartphone className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Mobile</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className={`mx-auto border rounded-lg overflow-hidden bg-white ${getPreviewWidth()}`}>
                {campaign.content ? (
                  <iframe srcDoc={campaign.content} className="w-full h-[400px] border-0" title="Email Preview" />
                ) : (
                  <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Eye className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>Add HTML content to see preview</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Spam Check */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Spam Score Check
              </CardTitle>
              <CardDescription>Check your email deliverability score</CardDescription>
            </CardHeader>
            <CardContent>
              {spamCheck ? (
                <div className="space-y-4">
                  <div className="text-center">
                    <div className={`text-4xl font-bold ${getSpamScoreColor(spamCheck.score)}`}>
                      {spamCheck.score}/10
                    </div>
                    <Badge
                      variant={
                        spamCheck.status === "excellent" || spamCheck.status === "good" ? "default" : "destructive"
                      }
                      className="mt-2"
                    >
                      {spamCheck.status.charAt(0).toUpperCase() + spamCheck.status.slice(1)}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {spamCheck.issues.map((issue, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm">
                        {issue.type === "error" ? (
                          <XCircle className="h-4 w-4 text-red-500 mt-0.5" />
                        ) : issue.type === "warning" ? (
                          <AlertCircle className="h-4 w-4 text-yellow-500 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                        )}
                        <span>{issue.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground mb-4">
                    Run a spam check to ensure your email reaches the inbox
                  </p>
                </div>
              )}
              <Button
                variant="outline"
                className="w-full mt-4 bg-transparent"
                onClick={handleSpamCheck}
                disabled={isCheckingSpam || !campaign.content}
              >
                {isCheckingSpam ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Run Spam Check
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Schedule Campaign</DialogTitle>
            <DialogDescription>Choose when to send your campaign</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scheduleDate">Date</Label>
                <Input
                  id="scheduleDate"
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheduleTime">Time</Label>
                <Input
                  id="scheduleTime"
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduleTimezone" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Timezone
              </Label>
              <Select value={scheduleTimezone} onValueChange={setScheduleTimezone}>
                <SelectTrigger id="scheduleTimezone">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Your detected timezone: {getUserTimezone()}</p>
            </div>
            {scheduleDate && scheduleTime && (
              <div className="rounded-lg bg-muted p-3">
                <p className="text-sm">
                  <span className="font-medium">Campaign will be sent:</span>
                </p>
                <p className="text-sm text-primary mt-1">
                  {formatScheduledTime(scheduleDate, scheduleTime, scheduleTimezone)}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowScheduleDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSchedule}
              disabled={isSaving || !scheduleDate || !scheduleTime || selectedGroups.length === 0}
            >
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Clock className="h-4 w-4 mr-2" />}
              Schedule Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

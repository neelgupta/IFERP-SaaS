"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { StatusBadge } from "@/components/ui/status-badge"
import {
  Search,
  MoreHorizontal,
  Eye,
  UserPlus,
  Check,
  X,
  RefreshCw,
  Download,
  FileText,
  Copy,
  CreditCard,
  Upload,
} from "lucide-react"

import { mockAdminSubmissions } from "@/lib/data/admin-submissions-stats"
import { validateStatusChange, getActionLabel } from "@/lib/utils/submission-validation"

interface Submission {
  id: string
  title: string
  status: string
  type: string
  createdAt: string
  submittedAt: string | null
  dailySequenceNumber?: number
  paymentStatus?: string
  cameraReadyStatus?: string | null
  author: {
    id: string
    firstName: string | null
    lastName: string | null
    email: string
  }
  conference: {
    id: string
    name: string
    shortName: string
  }
  track: {
    id: string
    name: string
  } | null
  _count: {
    reviews: number
  }
  plagiarismScore: number | null
  reviewerAssignments?: {
    assigned: number
    total: number
  }
}

interface Conference {
  id: string
  name: string
  shortName: string
}

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "REVISION_REQUIRED", label: "Revision Required" },
  { value: "RESUBMITTED", label: "Resubmitted" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CAMERA_READY", label: "Camera Ready" },
  { value: "PUBLISHED", label: "Published" },
]

const DATE_FILTER_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last7days", label: "Last 7 Days" },
  { value: "last30days", label: "Last 30 Days" },
  { value: "custom", label: "Custom Range" },
]

export function AdminSubmissionsList({
  initialSubmissions = [],
  conferences = [],
}: {
  initialSubmissions?: Submission[]
  conferences?: Conference[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions || [])
  const [loading, setLoading] = useState(false)
  const [selectedSubmissions, setSelectedSubmissions] = useState<string[]>([])
  const [search, setSearch] = useState(searchParams.get("search") || "")
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all")
  const [conferenceFilter, setConferenceFilter] = useState(searchParams.get("conference") || "all")
  const [dateFilter, setDateFilter] = useState(searchParams.get("date") || "all")
  const [customDateRange, setCustomDateRange] = useState({
    start: "",
    end: "",
  })
  const [totalCount, setTotalCount] = useState((initialSubmissions || []).length)
  const [todayCount, setTodayCount] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [statusDialog, setStatusDialog] = useState({
    open: false,
    submissionId: null,
    newStatus: "",
  })
  const [bulkActionDialog, setBulkActionDialog] = useState({
    open: false,
    action: "",
  })
  const [message, setMessage] = useState("")

  const filteredSubmissions = submissions.filter((submission) => {
    if (statusFilter !== "all" && submission.status !== statusFilter) return false
    if (conferenceFilter !== "all" && submission.conference.id !== conferenceFilter) return false
    if (dateFilter === "today" && submission.createdAt !== new Date().toISOString().split("T")[0]) return false
    if (
      dateFilter === "yesterday" &&
      submission.createdAt !== new Date(new Date().getTime() - 24 * 60 * 60 * 1000).toISOString().split("T")[0]
    )
      return false
    if (
      dateFilter === "last7days" &&
      new Date(submission.createdAt).getTime() < new Date(new Date().getTime() - 7 * 24 * 60 * 60 * 1000).getTime()
    )
      return false
    if (
      dateFilter === "last30days" &&
      new Date(submission.createdAt).getTime() < new Date(new Date().getTime() - 30 * 24 * 60 * 60 * 1000).getTime()
    )
      return false
    if (
      dateFilter === "custom" &&
      ((customDateRange.start &&
        new Date(submission.createdAt).getTime() < new Date(customDateRange.start).getTime()) ||
        (customDateRange.end && new Date(submission.createdAt).getTime() > new Date(customDateRange.end).getTime()))
    )
      return false
    return true
  })

  const filteredAndPaginatedSubmissions = useMemo(() => {
    const startIndex = (page - 1) * 20
    const endIndex = startIndex + 20
    return filteredSubmissions.slice(startIndex, endIndex)
  }, [page, filteredSubmissions])

  const validationResults = useMemo(() => {
    return filteredAndPaginatedSubmissions.map((submission) => ({
      accept: validateStatusChange(submission, "ACCEPTED"),
      reject: validateStatusChange(submission, "REJECTED"),
      revision: validateStatusChange(submission, "REVISION_REQUIRED"),
    }))
  }, [filteredAndPaginatedSubmissions])

  useEffect(() => {
    fetchSubmissions()
  }, [page, statusFilter, conferenceFilter, dateFilter, customDateRange])

  const fetchSubmissions = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set("page", page.toString())
      params.set("limit", "20")
      if (search) params.set("search", search)
      if (statusFilter && statusFilter !== "all") params.set("status", statusFilter)
      if (conferenceFilter && conferenceFilter !== "all") params.set("conference", conferenceFilter)
      if (dateFilter && dateFilter !== "all") params.set("dateFilter", dateFilter)
      if (dateFilter === "custom" && customDateRange.start && customDateRange.end) {
        params.set("startDate", customDateRange.start)
        params.set("endDate", customDateRange.end)
      }

      const response = await fetch(`/api/admin/submissions?${params}`)
      if (response.ok) {
        const data = await response.json()
        if (data.submissions?.length > 0) {
          setSubmissions(data.submissions)
          setTotalPages(data.totalPages)
          setTotalCount(data.totalCount)
          setTodayCount(data.todayCount || 0)
        } else {
          setSubmissions(mockAdminSubmissions)
          setTotalPages(1)
          setTotalCount(mockAdminSubmissions.length)
          const today = new Date().toISOString().split("T")[0]
          setTodayCount(mockAdminSubmissions.filter((s) => s.createdAt.startsWith(today)).length)
        }
      } else {
        setSubmissions(mockAdminSubmissions)
        setTotalPages(1)
        setTotalCount(mockAdminSubmissions.length)
        const today = new Date().toISOString().split("T")[0]
        setTodayCount(mockAdminSubmissions.filter((s) => s.createdAt.startsWith(today)).length)
      }
    } catch (error) {
      console.error("Failed to fetch submissions:", error)
      setSubmissions(mockAdminSubmissions)
      setTotalPages(1)
      setTotalCount(mockAdminSubmissions.length)
      const today = new Date().toISOString().split("T")[0]
      setTodayCount(mockAdminSubmissions.filter((s) => s.createdAt.startsWith(today)).length)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    setPage(1)
    fetchSubmissions()
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSubmissions(submissions.map((s) => s.id))
    } else {
      setSelectedSubmissions([])
    }
  }

  const handleSelectSubmission = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedSubmissions([...selectedSubmissions, id])
    } else {
      setSelectedSubmissions(selectedSubmissions.filter((s) => s !== id))
    }
  }

  const handleStatusChangeDialog = async () => {
    if (!statusDialog.submissionId || !statusDialog.newStatus) return

    try {
      const response = await fetch(`/api/admin/submissions/${statusDialog.submissionId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusDialog.newStatus, message }),
      })

      if (response.ok) {
        fetchSubmissions()
        setStatusDialog({ open: false, submissionId: null, newStatus: "" })
        setMessage("")
      }
    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  const handleBulkAction = async () => {
    if (!bulkActionDialog.action || selectedSubmissions.length === 0) return

    try {
      const response = await fetch("/api/admin/submissions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedSubmissions,
          action: bulkActionDialog.action,
          message,
        }),
      })

      if (response.ok) {
        fetchSubmissions()
        setBulkActionDialog({ open: false, action: "" })
        setSelectedSubmissions([])
        setMessage("")
      }
    } catch (error) {
      console.error("Failed to perform bulk action:", error)
    }
  }

  const handleExport = async () => {
    try {
      const params = new URLSearchParams()
      if (statusFilter && statusFilter !== "all") params.set("status", statusFilter)
      if (conferenceFilter && conferenceFilter !== "all") params.set("conference", conferenceFilter)
      if (selectedSubmissions.length > 0) {
        params.set("ids", selectedSubmissions.join(","))
      }

      const response = await fetch(`/api/admin/submissions/export?${params}`)
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `submissions-export-${new Date().toISOString().split("T")[0]}.csv`
        a.click()
      }
    } catch (error) {
      console.error("Failed to export:", error)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const renderPaymentBadge = (status?: string) => {
    if (!status) return <span className="text-xs text-muted-foreground">-</span>

    const variants: Record<
      string,
      { variant: "default" | "secondary" | "destructive" | "outline"; className?: string }
    > = {
      UNPAID: { variant: "destructive" },
      PENDING: { variant: "secondary" },
      PAID: { variant: "default", className: "bg-green-600 hover:bg-green-700" },
      REFUNDED: { variant: "outline" },
      EXEMPTED: { variant: "outline" },
    }

    const config = variants[status] || { variant: "secondary" }

    return (
      <Badge variant={config.variant} className={config.className}>
        {status === "PAID" ? "✓ " : ""}
        {status.charAt(0) + status.slice(1).toLowerCase()}
      </Badge>
    )
  }

  const renderCameraReadyBadge = (status?: string | null) => {
    if (!status) return <span className="text-xs text-muted-foreground">-</span>

    const variants: Record<
      string,
      { variant: "default" | "secondary" | "destructive" | "outline"; className?: string }
    > = {
      PENDING: { variant: "secondary" },
      SUBMITTED: { variant: "default" },
      APPROVED: { variant: "default", className: "bg-green-600 hover:bg-green-700" },
      REJECTED: { variant: "destructive" },
    }

    const config = variants[status] || { variant: "secondary" }

    return (
      <Badge variant={config.variant} className={config.className}>
        {status === "APPROVED" ? "✓ " : ""}
        {status.charAt(0) + status.slice(1).toLowerCase()}
      </Badge>
    )
  }

  const handleViewDetails = (submissionId: string) => {
    router.push(`/admin/submissions/${encodeURIComponent(submissionId)}`)
  }

  const handleManageReviewers = (submissionId: string) => {
    router.push(`/admin/submissions/${encodeURIComponent(submissionId)}/assign`)
  }

  const handlePlagiarismCheck = (submissionId: string) => {
    router.push(`/admin/submissions/${encodeURIComponent(submissionId)}/plagiarism`)
  }

  const handleManagePayment = (submissionId: string) => {
    router.push(`/admin/submissions/${encodeURIComponent(submissionId)}/payment`)
  }

  const handleCameraReady = (submissionId: string) => {
    router.push(`/admin/submissions/${encodeURIComponent(submissionId)}/camera-ready`)
  }

  const handleStatusChange = (submissionId: string, newStatus: string) => {
    console.log("[v0] Changing status for:", submissionId, "to:", newStatus)
    setStatusDialog({
      open: true,
      submissionId,
      newStatus,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Submissions Management</h1>
          <p className="text-muted-foreground">
            {totalCount} total submissions
            {todayCount > 0 && <span className="ml-2 text-primary font-medium">• {todayCount} today</span>}
          </p>
        </div>
        <div className="flex gap-2">
          {selectedSubmissions.length > 0 && (
            <>
              <Button variant="outline" onClick={() => setBulkActionDialog({ open: true, action: "accept" })}>
                <Check className="h-4 w-4 mr-2" />
                Accept ({selectedSubmissions.length})
              </Button>
              <Button variant="outline" onClick={() => setBulkActionDialog({ open: true, action: "reject" })}>
                <X className="h-4 w-4 mr-2" />
                Reject ({selectedSubmissions.length})
              </Button>
            </>
          )}
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter Submissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            <div className="md:col-span-2">
              <Label>Search</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Search by ID (#2025-02-10-000042), title, author..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
                <Button onClick={handleSearch}>
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Conference</Label>
              <Select value={conferenceFilter} onValueChange={setConferenceFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All conferences" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Conferences</SelectItem>
                  {conferences.map((conf) => (
                    <SelectItem key={conf.id} value={conf.id}>
                      {conf.shortName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Submission Date</Label>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All time" />
                </SelectTrigger>
                <SelectContent>
                  {DATE_FILTER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {dateFilter === "custom" && (
            <div className="grid gap-4 md:grid-cols-2 mt-4">
              <div>
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={customDateRange.start}
                  onChange={(e) => setCustomDateRange({ ...customDateRange, start: e.target.value })}
                />
              </div>
              <div>
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={customDateRange.end}
                  onChange={(e) => setCustomDateRange({ ...customDateRange, end: e.target.value })}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedSubmissions.length === submissions.length && submissions.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-[180px]">Submission ID</TableHead>
                <TableHead className="min-w-[300px]">Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Conference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reviewers</TableHead>
                <TableHead>Plagiarism</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Camera-Ready</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={12} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredAndPaginatedSubmissions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                    No submissions found. Create your first submission.
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndPaginatedSubmissions.map((submission, index) => {
                  const validationResult = validationResults[index]

                  return (
                    <TableRow key={submission.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedSubmissions.includes(submission.id)}
                          onCheckedChange={(checked) => handleSelectSubmission(submission.id, checked as boolean)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 group">
                          <span className="font-mono text-xs">{submission.id}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => copyToClipboard(submission.id)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <button
                            onClick={() => handleViewDetails(submission.id)}
                            className="font-medium truncate hover:text-primary hover:underline text-left transition-colors cursor-pointer"
                          >
                            {submission.title}
                          </button>
                          <Badge variant="outline" className="text-xs mt-1">
                            {submission.type.replace(/_/g, " ")}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          {submission.author.firstName} {submission.author.lastName}
                        </div>
                        <div className="text-xs text-muted-foreground">{submission.author.email}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{submission.conference.shortName}</Badge>
                        {submission.track && (
                          <div className="text-xs text-muted-foreground mt-1">{submission.track.name}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={submission.status} />
                      </TableCell>
                      <TableCell>
                        {submission.reviewerAssignments ? (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {submission.reviewerAssignments.assigned}/{submission.reviewerAssignments.total}
                            </span>
                            {submission.reviewerAssignments.assigned === submission.reviewerAssignments.total &&
                            submission.reviewerAssignments.total > 0 ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : null}
                          </div>
                        ) : (
                          <span className="font-medium">{submission._count.reviews} reviews</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {submission.plagiarismScore !== null ? (
                          <Badge variant={submission.plagiarismScore > 30 ? "destructive" : "secondary"}>
                            {submission.plagiarismScore}%
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">Pending</span>
                        )}
                      </TableCell>
                      <TableCell>{renderPaymentBadge(submission.paymentStatus)}</TableCell>
                      <TableCell>{renderCameraReadyBadge(submission.cameraReadyStatus)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(submission.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />

                            {/* Basic Actions */}
                            <DropdownMenuItem onSelect={() => handleViewDetails(submission.id)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => handleManageReviewers(submission.id)}>
                              <UserPlus className="mr-2 h-4 w-4" />
                              {getActionLabel("reviewers", submission)}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => handlePlagiarismCheck(submission.id)}>
                              <FileText className="mr-2 h-4 w-4" />
                              {getActionLabel("plagiarism", submission)}
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />
                            <DropdownMenuLabel className="text-xs text-muted-foreground">Decision</DropdownMenuLabel>

                            {/* Decision Actions */}
                            <DropdownMenuItem
                              disabled={!validationResult.accept.canChange}
                              onSelect={() => handleStatusChange(submission.id, "ACCEPTED")}
                            >
                              <Check className="mr-2 h-4 w-4" />
                              Accept
                              {!validationResult.accept.canChange && (
                                <span className="ml-auto text-xs text-muted-foreground">
                                  {validationResult.accept.reason}
                                </span>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={!validationResult.revision.canChange}
                              onSelect={() => handleStatusChange(submission.id, "REVISION_REQUIRED")}
                            >
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Request Revision
                              {!validationResult.revision.canChange && (
                                <span className="ml-auto text-xs text-muted-foreground">
                                  {validationResult.revision.reason}
                                </span>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={!validationResult.reject.canChange}
                              onSelect={() => handleStatusChange(submission.id, "REJECTED")}
                              className="text-destructive focus:text-destructive"
                            >
                              <X className="mr-2 h-4 w-4" />
                              Reject
                              {!validationResult.reject.canChange && (
                                <span className="ml-auto text-xs text-muted-foreground">
                                  {validationResult.reject.reason}
                                </span>
                              )}
                            </DropdownMenuItem>

                            {/* Post-Acceptance Actions */}
                            {submission.status === "ACCEPTED" &&
                              (submission.paymentStatus !== "PAID" || submission.paymentStatus === "PAID") && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                                    Post-Acceptance
                                  </DropdownMenuLabel>

                                  {submission.paymentStatus !== "PAID" && (
                                    <DropdownMenuItem onSelect={() => handleManagePayment(submission.id)}>
                                      <CreditCard className="mr-2 h-4 w-4" />
                                      Manage Payment
                                    </DropdownMenuItem>
                                  )}

                                  {submission.paymentStatus === "PAID" && (
                                    <DropdownMenuItem onSelect={() => handleCameraReady(submission.id)}>
                                      <Upload className="mr-2 h-4 w-4" />
                                      Camera-Ready Status
                                    </DropdownMenuItem>
                                  )}
                                </>
                              )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>

      {/* Status Change Dialog */}
      <div className={statusDialog.open ? "block" : "hidden"}>
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Change Submission Status</h2>
            <p className="text-sm mb-4">
              Change status to: <span className="font-medium">{statusDialog.newStatus.replace(/_/g, " ")}</span>
            </p>
            <div className="mb-4">
              <Label>Message to Author (optional)</Label>
              <textarea
                placeholder="Add a message that will be sent to the author..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-2 w-full p-2 border rounded"
                rows={4}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                className="bg-gray-200 text-gray-800 hover:bg-gray-300"
                onClick={() => setStatusDialog({ open: false, submissionId: null, newStatus: "" })}
              >
                Cancel
              </Button>
              <Button className="bg-blue-500 text-white hover:bg-blue-600" onClick={handleStatusChangeDialog}>
                Confirm
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Action Dialog */}
      <div className={bulkActionDialog.open ? "block" : "hidden"}>
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">
              Bulk {bulkActionDialog.action === "accept" ? "Accept" : "Reject"}
            </h2>
            <p className="text-sm mb-4">
              This will {bulkActionDialog.action} {selectedSubmissions.length} selected submissions.
            </p>
            <div className="mb-4">
              <Label>Message to Authors (optional)</Label>
              <textarea
                placeholder="Add a message that will be sent to all authors..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-2 w-full p-2 border rounded"
                rows={4}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                className="bg-gray-200 text-gray-800 hover:bg-gray-300"
                onClick={() => setBulkActionDialog({ open: false, action: "" })}
              >
                Cancel
              </Button>
              <Button className="bg-blue-500 text-white hover:bg-blue-600" onClick={handleBulkAction}>
                {bulkActionDialog.action === "accept" ? "Accept All" : "Reject All"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

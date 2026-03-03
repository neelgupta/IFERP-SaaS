"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Eye, UserPlus, FileText, Check, Download, TableIcon } from "lucide-react"
import { mockAdminSubmissions } from "@/lib/data/admin-submissions-stats"

interface Submission {
  id: string
  title: string
  status: string
  type: string
  createdAt: string
  author: {
    firstName: string | null
    lastName: string | null
    email: string
  }
  conference: {
    shortName: string
  }
  track: {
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
  paymentStatus?: string
}

const STATUS_COLUMNS = [
  {
    id: "SUBMITTED",
    label: "Submitted",
    color: "bg-[oklch(0.556_0.1_240)]",
    borderColor: "border-[oklch(0.556_0.1_240)]",
  },
  {
    id: "UNDER_REVIEW",
    label: "Under Review",
    color: "bg-[oklch(0.7_0.15_85)]",
    borderColor: "border-[oklch(0.7_0.15_85)]",
  },
  {
    id: "REVISION_REQUIRED",
    label: "Revision Required",
    color: "bg-[oklch(0.65_0.18_45)]",
    borderColor: "border-[oklch(0.65_0.18_45)]",
  },
  { id: "ACCEPTED", label: "Accepted", color: "bg-[oklch(0.6_0.15_145)]", borderColor: "border-[oklch(0.6_0.15_145)]" },
  { id: "REJECTED", label: "Rejected", color: "bg-[oklch(0.55_0.2_25)]", borderColor: "border-[oklch(0.55_0.2_25)]" },
]

export function AdminSubmissionsKanban({ initialSubmissions = [] }: { initialSubmissions?: Submission[] }) {
  const router = useRouter()
  const [submissions] = useState<Submission[]>(
    initialSubmissions.length > 0 ? initialSubmissions : mockAdminSubmissions,
  )
  const [search, setSearch] = useState("")
  const [conferenceFilter, setConferenceFilter] = useState("all")

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((submission) => {
      const matchesSearch =
        search === "" ||
        submission.title.toLowerCase().includes(search.toLowerCase()) ||
        submission.id.toLowerCase().includes(search.toLowerCase()) ||
        submission.author.email.toLowerCase().includes(search.toLowerCase())

      const matchesConference = conferenceFilter === "all" || submission.conference.shortName === conferenceFilter

      return matchesSearch && matchesConference
    })
  }, [submissions, search, conferenceFilter])

  const getSubmissionsByStatus = (status: string) => {
    return filteredSubmissions.filter((s) => s.status === status)
  }

  const handleExport = () => {
    console.log("Export functionality")
  }

  const handleViewDetails = (submissionId: string) => {
    router.push(`/admin/submissions/${encodeURIComponent(submissionId)}`)
  }

  return (
    <div className="space-y-6 h-full">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Submissions Management</h1>
          <p className="text-sm text-muted-foreground mt-1">{submissions.length} total submissions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" onClick={() => router.push("/admin/submissions?view=table")}>
            <TableIcon className="h-4 w-4 mr-2" />
            Table View
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search by ID, title, author..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="w-full md:w-[200px]">
              <Select value={conferenceFilter} onValueChange={setConferenceFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Conferences" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Conferences</SelectItem>
                  <SelectItem value="ICML 2025">ICML 2025</SelectItem>
                  <SelectItem value="ACL 2025">ACL 2025</SelectItem>
                  <SelectItem value="NeurIPS 2025">NeurIPS 2025</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STATUS_COLUMNS.map((column) => {
          const columnSubmissions = getSubmissionsByStatus(column.id)
          const count = columnSubmissions.length

          return (
            <div key={column.id} className="flex-shrink-0 w-[320px]">
              {/* Column Header */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${column.color}`} />
                    <h3 className="font-semibold text-sm uppercase tracking-wide text-foreground/90">{column.label}</h3>
                  </div>
                  <Badge variant="secondary" className="text-xs font-semibold">
                    {count}
                  </Badge>
                </div>
              </div>

              {/* Cards Container */}
              <div className="space-y-3 min-h-[200px]">
                {columnSubmissions.slice(0, 5).map((submission) => (
                  <Card
                    key={submission.id}
                    className={`cursor-pointer hover:shadow-lg transition-all duration-200 border-l-4 hover:scale-[1.02] ${column.borderColor}`}
                    onClick={() => handleViewDetails(submission.id)}
                  >
                    <CardContent className="p-4 space-y-3">
                      {/* Submission ID */}
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{submission.id}</span>
                        <Badge variant="outline" className="text-xs shrink-0">
                          {submission.type.replace(/_/g, " ")}
                        </Badge>
                      </div>

                      {/* Title */}
                      <h4 className="font-semibold text-sm line-clamp-2 leading-tight">{submission.title}</h4>

                      {/* Author */}
                      <p className="text-xs text-muted-foreground">
                        {submission.author.firstName} {submission.author.lastName}
                      </p>

                      {/* Conference */}
                      <Badge variant="secondary" className="text-xs font-medium">
                        {submission.conference.shortName}
                      </Badge>

                      {/* Metrics */}
                      <div className="flex items-center gap-3 pt-2 border-t">
                        {/* Reviewers */}
                        <div className="flex items-center gap-1.5 text-xs">
                          <UserPlus className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-medium">
                            {submission.reviewerAssignments?.assigned || 0}/{submission.reviewerAssignments?.total || 3}
                          </span>
                          {submission.reviewerAssignments?.assigned === submission.reviewerAssignments?.total &&
                            submission.reviewerAssignments.total > 0 && (
                              <Check className="h-3.5 w-3.5 text-green-600" />
                            )}
                        </div>

                        {/* Plagiarism */}
                        {submission.plagiarismScore !== null && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                            <span
                              className={
                                submission.plagiarismScore > 30
                                  ? "text-destructive font-semibold"
                                  : "text-muted-foreground font-medium"
                              }
                            >
                              {submission.plagiarismScore}%
                            </span>
                          </div>
                        )}

                        {/* Payment (for accepted) */}
                        {column.id === "ACCEPTED" && submission.paymentStatus && (
                          <Badge
                            variant={submission.paymentStatus === "PAID" ? "default" : "secondary"}
                            className="text-xs ml-auto font-medium"
                          >
                            {submission.paymentStatus === "PAID" ? "✓ Paid" : "Pending"}
                          </Badge>
                        )}
                      </div>

                      {/* Quick Actions */}
                      <div className="flex gap-1 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs flex-1 hover:bg-primary/10"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleViewDetails(submission.id)
                          }}
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Show more indicator */}
                {columnSubmissions.length > 5 && (
                  <Card className="border-dashed bg-muted/20 hover:bg-muted/30 transition-colors cursor-pointer">
                    <CardContent className="p-3 text-center">
                      <p className="text-xs text-muted-foreground font-medium">+ {columnSubmissions.length - 5} more</p>
                    </CardContent>
                  </Card>
                )}

                {/* Empty state */}
                {columnSubmissions.length === 0 && (
                  <Card className="border-dashed bg-muted/10">
                    <CardContent className="p-8 text-center">
                      <p className="text-xs text-muted-foreground">No submissions</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

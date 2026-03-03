"use client"

import type React from "react"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Eye, Users, Check, Download, List, Loader2 } from "lucide-react"
import useSWR from "swr"

interface Submission {
  id: string
  submissionNumber: string
  title: string
  status: string
  paperType: string
  submittedAt: string
  author: {
    name: string
    email: string
    additionalCount: number
  }
  conference: {
    id: string
    name: string
    shortName: string
  }
  track: string
  reviews: {
    total: number
    completed: number
    pending: number
    allCompleted: boolean
    avgScore: string | null
  }
  reviewers: Array<{
    id: string
    name: string
    status: string
    score: number | null
  }>
}

interface Conference {
  id: string
  name: string
  shortName: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

const STATUS_COLUMNS = [
  {
    id: "UNDER_REVIEW",
    label: "Under Review",
    color: "bg-[oklch(0.7_0.15_85)]",
    borderColor: "border-[oklch(0.7_0.15_85)]",
  },
  {
    id: "AWAITING_DECISION",
    label: "Awaiting Decision",
    color: "bg-[oklch(0.65_0.18_45)]",
    borderColor: "border-[oklch(0.65_0.18_45)]",
  },
  {
    id: "REVISION_REQUIRED",
    label: "Revision Required",
    color: "bg-[oklch(0.65_0.18_30)]",
    borderColor: "border-[oklch(0.65_0.18_30)]",
  },
  {
    id: "ACCEPTED",
    label: "Accepted",
    color: "bg-[oklch(0.6_0.15_145)]",
    borderColor: "border-[oklch(0.6_0.15_145)]",
  },
  {
    id: "REJECTED",
    label: "Rejected",
    color: "bg-[oklch(0.55_0.2_25)]",
    borderColor: "border-[oklch(0.55_0.2_25)]",
  },
]

export function EditorialSubmissionsKanban() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [conferenceFilter, setConferenceFilter] = useState("all")

  // Fetch submissions from API
  const { data, error, isLoading } = useSWR<{
    submissions: Submission[]
    grouped: Record<string, Submission[]>
    total: number
  }>("/api/editorial/submissions", fetcher, {
    refreshInterval: 30000, // Refresh every 30 seconds
  })

  const submissions = data?.submissions || []
  const conferences: Conference[] = useMemo(() => {
    const uniqueConferences = new Map<string, Conference>()
    for (const s of submissions) {
      if (s.conference?.id && !uniqueConferences.has(s.conference.id)) {
        uniqueConferences.set(s.conference.id, s.conference)
      }
    }
    return Array.from(uniqueConferences.values())
  }, [submissions])

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((submission) => {
      const matchesSearch =
        search === "" ||
        submission.title.toLowerCase().includes(search.toLowerCase()) ||
        (submission.submissionNumber || submission.id).toLowerCase().includes(search.toLowerCase()) ||
        submission.author?.name?.toLowerCase().includes(search.toLowerCase())

      const matchesConference = 
        conferenceFilter === "all" || 
        submission.conference?.id === conferenceFilter

      return matchesSearch && matchesConference
    })
  }, [submissions, search, conferenceFilter])

  // Map API status to Kanban status
  const getKanbanStatus = (submission: Submission): string => {
    // If all reviews are completed, show in AWAITING_DECISION
    if (submission.status === "UNDER_REVIEW" && submission.reviews?.allCompleted) {
      return "AWAITING_DECISION"
    }
    // Map database statuses to Kanban columns
    // SUBMITTED now maps to UNDER_REVIEW (no separate pending column)
    const statusMap: Record<string, string> = {
      SUBMITTED: "UNDER_REVIEW",
      UNDER_REVIEW: "UNDER_REVIEW",
      REVIEWS_COMPLETE: "AWAITING_DECISION",
      REVISION_REQUESTED: "REVISION_REQUIRED",
      ACCEPTED: "ACCEPTED",
      REJECTED: "REJECTED",
      CAMERA_READY: "ACCEPTED",
      PUBLISHED: "ACCEPTED",
    }
    return statusMap[submission.status] || submission.status
  }

  const getSubmissionsByStatus = (status: string) => {
    return filteredSubmissions.filter((s) => getKanbanStatus(s) === status)
  }

  const handleExport = () => {
    console.log("Export functionality")
  }

  const handleViewDetails = (submissionId: string) => {
    router.push(`/editorial/submissions/${encodeURIComponent(submissionId)}`)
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
          <Button variant="outline" onClick={() => router.push("/editorial/submissions?view=list")}>
            <List className="h-4 w-4 mr-2" />
            List View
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
                  {conferences.map((conf) => (
                    <SelectItem key={conf.id} value={conf.id}>
                      {conf.shortName || conf.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading submissions...</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="p-6">
          <p className="text-destructive">Failed to load submissions. Please try again later.</p>
        </Card>
      )}

      {/* Kanban Board */}
      {!isLoading && !error && (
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
                      onClick={() => handleViewDetails(submission.submissionNumber || submission.id)}
                    >
                      <CardContent className="p-4 space-y-3">
                        {/* Submission ID */}
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-mono text-xs text-muted-foreground">#{submission.submissionNumber || submission.id}</span>
                          <Badge variant="outline" className="text-xs shrink-0">
                            {submission.paperType === "conference-publication" ? "Conference & Publication" : (submission.paperType || "FULL_PAPER").replace(/_/g, " ")}
                          </Badge>
                        </div>

                        {/* Title */}
                        <h4 className="font-semibold text-sm line-clamp-2 leading-tight">{submission.title}</h4>

                        {/* Authors */}
                        <p className="text-xs text-muted-foreground">
                          {submission.author?.name || "Unknown Author"}
                          {submission.author?.additionalCount > 0 && <span> +{submission.author.additionalCount} more</span>}
                        </p>

                        {/* Conference & Track */}
                        <div className="flex gap-2">
                          <Badge variant="secondary" className="text-xs font-medium">
                            {submission.conference?.shortName || submission.conference?.name || "No Conference"}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {submission.track || "General"}
                          </Badge>
                        </div>

                        {/* Metrics */}
                        <div className="flex items-center gap-3 pt-2 border-t">
                          {/* Reviewers */}
                          <div className="flex items-center gap-1.5 text-xs">
                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="font-medium">
                              {submission.reviews?.completed || 0}/
                              {submission.reviews?.total || 3}
                            </span>
                            {submission.reviews?.allCompleted && <Check className="h-3.5 w-3.5 text-green-600" />}
                          </div>

                          {/* Average Score */}
                          {submission.reviews?.avgScore && (
                            <div className="ml-auto">
                              <Badge
                                variant={Number.parseFloat(submission.reviews.avgScore) >= 7 ? "default" : "secondary"}
                                className="text-xs font-semibold"
                              >
                                {submission.reviews.avgScore}
                              </Badge>
                            </div>
                          )}
                        </div>

                        {/* Quick Actions */}
                        <div className="pt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs w-full hover:bg-primary/10"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleViewDetails(submission.id)
                            }}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View Details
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
      )}
    </div>
  )
}

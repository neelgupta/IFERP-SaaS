"use client"

import type React from "react"
import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { Submission } from "@/lib/data/submissions"
import { CameraReadyUploadModal } from "@/components/submissions/camera-ready-upload-modal"
import { Users, Award, Check, ChevronDown, Search, SlidersHorizontal } from "lucide-react"
import { ServicesBadge } from "@/components/submissions/services-badge"
import { cn } from "@/lib/utils"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface SubmissionsListProps {
  submissions: Submission[]
  searchQuery?: string
  statusFilter?: string
  conferenceFilter?: string
}

interface StatusOption {
  value: string
  label: string
}

const statusOptions: StatusOption[] = [
  { value: "all", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "REVISION_REQUESTED", label: "Revision Required" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
]

const SearchIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
)

const FileTextIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14,2 14,8 20,8" />
    <line x1="16" x2="8" y1="13" y2="13" />
    <line x1="16" x2="8" y1="17" y2="17" />
    <line x1="10" x2="8" y1="9" y2="9" />
  </svg>
)

const LargeFileIcon = () => (
  <svg className="h-16 w-16 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14,2 14,8 20,8" />
  </svg>
)

const ShieldCheckIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
)

const FileEditIcon = () => (
  <svg
    className="h-3.5 w-3.5"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <path d="m18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
  </svg>
)

const LoaderIcon = () => (
  <svg className="h-3.5 w-3.5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    <circle cx="12" cy="12" r="9" />
  </svg>
)

const ClockIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12,6 12,12 16,14" />
  </svg>
)

const CheckCircleIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22,4 12,14.01 9,11.01" />
  </svg>
)

const AlertTriangleIcon = () => (
  <svg
    className="h-3.5 w-3.5"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
  >
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
    <line x1="12" x2="12" y1="9" y2="13" />
    <line x1="12" x2="12.01" y1="17" y2="17" />
  </svg>
)

const TicketIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
    <path d="M13 5v2" />
    <path d="M13 17v2" />
    <path d="M13 11v2" />
  </svg>
)

const CalendarIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
    <line x1="16" x2="16" y1="2" y2="6" />
    <line x1="8" x2="8" y1="2" y2="6" />
    <line x1="3" x2="21" y1="10" y2="10" />
  </svg>
)

const ExternalLinkIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7,10 12,15 17,10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
)

const AwardIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path d="M12 2L2 22h20L12 2z" />
    <circle cx="12" cy="18" r="4" />
  </svg>
)

function formatDate(date: Date): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  const d = new Date(date)
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
}

const statusConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  DRAFT: { label: "Draft", color: "bg-gray-500", bgColor: "bg-gray-100 text-gray-800" },
  UNDER_REVIEW: { label: "Under Review", color: "bg-yellow-500", bgColor: "bg-yellow-100 text-yellow-800" },
  REVISION_REQUESTED: { label: "Revision Required", color: "bg-orange-500", bgColor: "bg-orange-100 text-orange-800" },
  ACCEPTED: { label: "Accepted", color: "bg-green-500", bgColor: "bg-green-100 text-green-800" },
  REJECTED: { label: "Rejected", color: "bg-red-500", bgColor: "bg-red-100 text-red-800" },
  WITHDRAWN: { label: "Withdrawn", color: "bg-slate-500", bgColor: "bg-slate-100 text-slate-800" },
}

function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, bgColor: "bg-gray-100 text-gray-800" }

  // Map status to border colors
  const borderColors: Record<string, string> = {
    DRAFT: "border-gray-300",
    UNDER_REVIEW: "border-yellow-300",
    REVISION_REQUESTED: "border-orange-300",
    RESUBMITTED: "border-purple-300",
    ACCEPTED: "border-green-300",
    REJECTED: "border-red-300",
    WITHDRAWN: "border-gray-300",
  }

  const borderColor = borderColors[status] || "border-gray-300"

  return (
    <span
      className={`inline-flex items-center px-2 py-1 rounded-md border text-xs font-medium ${config.bgColor} ${borderColor}`}
    >
      {config.label}
    </span>
  )
}

interface CameraReady {
  status: "pending" | "approved" | "rejected" | "submitted"
  version?: number
  submittedAt?: Date
  feedback?: string
  reviewedBy?: string
  deadline?: Date
  approvedAt?: Date
}

interface Publication {
  isPublished: boolean
  publishedDate?: Date
  doi?: string
  publicationUrl?: string
  proceedingsName?: string
}

interface Service {
  id: string
  name: string
  status: "pending" | "in-progress" | "completed"
  score?: number
}

function CameraReadyBadge({ status, stage }: { status: string; stage?: string }) {
  // Show "Participated" badge when stage is "participated"
  if (status === "approved" && stage === "participated") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
        Participated
      </span>
    )
  }
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700 border border-green-200">
        Camera-Ready Approved
      </span>
    )
  }
  if (status === "pending" || status === "submitted") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-yellow-50 text-yellow-700 border border-yellow-200">
        Camera-Ready Under Review
      </span>
    )
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
        Revision Required
      </span>
    )
  }
  return null
}

function RegistrationBadge({ passNumber }: { passNumber: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700 border border-green-200">
      Registered
    </span>
  )
}

function PublicationBadge({ publication }: { publication: Publication }) {
  if (publication.isPublished) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        Published
      </span>
    )
  }
  return null
}

export function SubmissionsList({ submissions, searchQuery, statusFilter, conferenceFilter }: SubmissionsListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [search, setSearch] = useState("")
  const [cameraReadyModal, setCameraReadyModal] = useState<{
    open: boolean
    submission: Submission | null
  }>({ open: false, submission: null })
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [expandedAuthors, setExpandedAuthors] = useState<Record<string, boolean>>({})
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [topicFilter, setTopicFilter] = useState<string>("all")
  const [conferenceSearch, setConferenceSearch] = useState("")
  const [topicSearch, setTopicSearch] = useState("")
  const totalPages = Math.ceil(submissions.length / itemsPerPage)

  const toggleAuthorsExpanded = (submissionId: string) => {
    setExpandedAuthors((prev) => ({
      ...prev,
      [submissionId]: !prev[submissionId],
    }))
  }

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== "all") {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    router.push(`/submissions?${params.toString()}`)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateFilters("search", search)
  }

  const openCameraReadyModal = (submission: Submission) => {
    setCameraReadyModal({ open: true, submission })
  }

  const paperIdOrder = [
    "2024-01-20-000001",
    "2024-01-15-000001",
    "2024-01-05-000001",
    "2023-12-01-000001",
    "2024-01-05-000002",
    "2024-01-10-000001",
    "2024-01-08-000001",
    "2024-01-12-000001",
    "2024-01-18-000001",
    "2024-01-18-000002",
    "2024-01-19-000003",
  ]

  const activeAdvancedFilters = [typeFilter, topicFilter].filter((f) => f !== "all").length
  const activeFilters = [statusFilter, conferenceFilter, typeFilter, topicFilter, search].filter(
    (f) => f && f !== "all",
  ).length

  const clearAllFilters = () => {
    setTypeFilter("all")
    setTopicFilter("all")
    setSearch("") // Clear search as well
    updateFilters("status", "all") // Reset status filter via router
    updateFilters("conference", "all") // Reset conference filter via router
    updateFilters("search", "") // Clear search query from URL
    router.push(`/submissions`) // Navigate to base submissions page
  }

  const conferences = [...new Set(submissions.map((s) => s.conference.shortName))].sort()
  const types = [...new Set(submissions.map((s) => s.submissionType).filter(Boolean))].sort()
  const topics = [
    ...new Set(submissions.map((s) => (typeof s.track === "object" ? s.track?.name : s.track)).filter(Boolean)),
  ].sort()

  const filteredConferences = conferences.filter((conf) => conf.toLowerCase().includes(conferenceSearch.toLowerCase()))
  const filteredTopics = topics.filter((topic) => topic.toLowerCase().includes(topicSearch.toLowerCase()))

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(Number(value))
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const getPageNumbers = () => {
    const pageNumbers: (number | "ellipsis")[] = []
    const maxPagesToShow = 5
    const startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2))
    const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1)

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i)
    }

    if (startPage > 2) {
      pageNumbers.unshift("ellipsis")
    }

    if (endPage < totalPages - 1) {
      pageNumbers.push("ellipsis")
    }

    return pageNumbers
  }

  const formatPaperType = (type: string) =>
    type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())

  const filteredSubmissions = submissions.filter((submission) => {
    // Search filter
    const searchTerm = search.toLowerCase()
    const matchesSearch =
      submission.title.toLowerCase().includes(searchTerm) ||
      (submission.paperId || submission.id.replace("sub-", "")).toLowerCase().includes(searchTerm) ||
      submission.authors.some((a) => a.name.toLowerCase().includes(searchTerm)) ||
      submission.conference.shortName.toLowerCase().includes(searchTerm)

    if (!matchesSearch) return false

    // Type filter
    if (typeFilter !== "all" && submission.submissionType !== typeFilter) return false

    // Topic filter
    if (topicFilter !== "all") {
      const trackName = typeof submission.track === "object" ? submission.track?.name : submission.track
      if (trackName !== topicFilter) return false
    }

    // Status filter (from URL params)
    if (statusFilter && statusFilter !== "all" && submission.status !== statusFilter) return false

    // Conference filter (from URL params)
    if (conferenceFilter && conferenceFilter !== "all" && submission.conference.shortName !== conferenceFilter)
      return false

    return true
  })

  const paginatedSubmissions = filteredSubmissions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <SearchIcon />
                </span>
                <Input
                  placeholder="Search by title, paper ID, author, or conference..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </form>

            <div className="flex flex-wrap sm:flex-nowrap gap-3">
              {/* Status Filter */}
              <Select value={statusFilter || "all"} onValueChange={(value) => updateFilters("status", value)}>
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="REVISION_REQUIRED">Revision Required</SelectItem>
                  <SelectItem value="ACCEPTED">Accepted</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>

              {/* Conference Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-[160px] justify-between bg-transparent">
                    <span className="truncate">
                      {conferenceFilter && conferenceFilter !== "all" ? conferenceFilter : "All Conferences"}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[200px] p-0" align="start">
                  <div className="p-2 border-b">
                    <div className="flex items-center gap-2 px-2 py-1 rounded-md border bg-background">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder="Search conferences..."
                        value={conferenceSearch}
                        onChange={(e) => setConferenceSearch(e.target.value)}
                        className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                      />
                    </div>
                  </div>
                  <div className="max-h-[200px] overflow-y-auto p-1">
                    <button
                      onClick={() => {
                        updateFilters("conference", "all")
                        setConferenceSearch("")
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                        (!conferenceFilter || conferenceFilter === "all") && "bg-accent",
                      )}
                    >
                      {(!conferenceFilter || conferenceFilter === "all") && <Check className="h-4 w-4" />}
                      <span className={cn(!conferenceFilter || conferenceFilter === "all" ? "" : "pl-6")}>
                        All Conferences
                      </span>
                    </button>
                    {filteredConferences.map((conf) => (
                      <button
                        key={conf}
                        onClick={() => {
                          updateFilters("conference", conf)
                          setConferenceSearch("")
                        }}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                          conferenceFilter === conf && "bg-accent",
                        )}
                      >
                        {conferenceFilter === conf && <Check className="h-4 w-4" />}
                        <span className={cn(conferenceFilter === conf ? "" : "pl-6")}>{conf}</span>
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              {/* Advanced Filters Button */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="gap-2 bg-transparent">
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {activeAdvancedFilters > 0 && (
                      <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                        {activeAdvancedFilters}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[280px] p-4" align="end">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Advanced Filters</h4>
                      {activeAdvancedFilters > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            setTypeFilter("all")
                            setTopicFilter("all")
                          }}
                        >
                          Clear all
                        </Button>
                      )}
                    </div>

                    {/* Paper Type Filter */}
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Paper Type</label>
                      <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          {types.map((type) => (
                            <SelectItem key={type} value={type}>
                              {formatPaperType(type)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Topic Filter */}
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Topic</label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-between bg-transparent">
                            <span className="truncate">
                              {topicFilter && topicFilter !== "all" ? topicFilter : "All Topics"}
                            </span>
                            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[250px] p-0" align="start">
                          <div className="p-2 border-b">
                            <div className="flex items-center gap-2 px-2 py-1 rounded-md border bg-background">
                              <Search className="h-4 w-4 text-muted-foreground" />
                              <input
                                type="text"
                                placeholder="Search topics..."
                                value={topicSearch}
                                onChange={(e) => setTopicSearch(e.target.value)}
                                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                              />
                            </div>
                          </div>
                          <div className="max-h-[200px] overflow-y-auto p-1">
                            <button
                              onClick={() => {
                                setTopicFilter("all")
                                setTopicSearch("")
                              }}
                              className={cn(
                                "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                                topicFilter === "all" && "bg-accent",
                              )}
                            >
                              {topicFilter === "all" && <Check className="h-4 w-4" />}
                              <span className={cn(topicFilter === "all" ? "" : "pl-6")}>All Topics</span>
                            </button>
                            {filteredTopics.map((topic) => (
                              <button
                                key={topic}
                                onClick={() => {
                                  setTopicFilter(topic)
                                  setTopicSearch("")
                                }}
                                className={cn(
                                  "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                                  topicFilter === topic && "bg-accent",
                                )}
                              >
                                {topicFilter === topic && <Check className="h-4 w-4" />}
                                <span className={cn(topicFilter === topic ? "" : "pl-6")}>{topic}</span>
                              </button>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        {paginatedSubmissions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <LargeFileIcon />
              <h3 className="text-lg font-semibold mb-2 mt-4">No submissions found</h3>
              <p className="text-muted-foreground text-center mb-4">
                {activeFilters > 0
                  ? "No submissions match your current filters."
                  : "Start by submitting your first paper"}
              </p>
              {activeFilters === 0 && (
                <Link href="/submissions/new">
                  <Button className="gap-2">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                      <path d="M22 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    New Submission
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {paginatedSubmissions.map((submission) => (
              <Card key={submission.id} className="hover:shadow-md transition-shadow py-0">
                <CardContent className="py-3 px-4">
                  <div className="flex flex-col gap-2">
                    {/* Row 1: Status Badge + Camera-Ready Badge (left) | Quick Actions (right) */}
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={submission.status} />
                        {submission.status === "ACCEPTED" && submission.cameraReady && (
                          <CameraReadyBadge status={submission.cameraReady.status} stage={submission.stage} />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Link
                              href={submission.status === "DRAFT" 
                                ? `/submissions/new?draftId=${(submission as any).draftId || submission.id}&conferenceId=${submission.conference?.id || ''}&conferenceName=${encodeURIComponent(submission.conference?.shortName || '')}&submissionType=${submission.submissionType?.toLowerCase().includes("full") ? "full-paper" : "abstract"}`
                                : `/submissions/${submission.paperId || submission.id.replace("sub-", "").padStart(4, "0")}`
                              }
                            >
                              <Button variant="outline" size="sm" className="gap-1.5 h-7 px-2 text-xs bg-transparent">
                                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <circle cx="12" cy="12" r="10" />
                                  <line x1="12" x2="12" y1="16" y2="12" />
                                  <circle cx="12" cy="8" r="0.5" fill="currentColor" />
                                </svg>
                                {submission.status === "DRAFT" ? "Edit" : "Details"}
                              </Button>
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent>{submission.status === "DRAFT" ? "Continue editing your draft" : "View submission details, reviews, and history"}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="outline" size="sm" className="gap-1.5 h-7 px-2 text-xs bg-transparent">
                              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7,10 12,15 17,10" />
                                <line x1="12" x2="12" y1="15" y2="3" />
                              </svg>
                              Download
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Download your submitted manuscript</TooltipContent>
                        </Tooltip>
                        {submission.isAwarded && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="outline" size="sm" className="gap-1.5 h-7 px-2 text-xs bg-transparent">
                                <AwardIcon />
                                Download Certificate
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Download your award certificate</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Title */}
                    <Link
                      href={submission.status === "DRAFT"
                        ? `/submissions/new?draftId=${(submission as any).draftId || submission.id}&conferenceId=${submission.conference?.id || ''}&conferenceName=${encodeURIComponent(submission.conference?.shortName || '')}&submissionType=${submission.submissionType?.toLowerCase().includes("full") ? "full-paper" : "abstract"}`
                        : `/submissions/${submission.paperId || submission.id.replace("sub-", "").padStart(4, "0")}`
                      }
                      className="text-sm sm:text-base font-semibold hover:text-primary transition-colors line-clamp-2"
                    >
                      {submission.title}
                    </Link>

                    {/* Row 3: Authors with icon and expand/collapse */}
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-muted-foreground/70 flex-shrink-0" />
                      {submission.authors && submission.authors.length > 0 ? (
                        <>
                          {expandedAuthors[submission.id] ? (
                            <>
                              {submission.authors.map((a) => a.name).join(", ")}
                              <button
                                onClick={(e) => {
                                  e.preventDefault()
                                  toggleAuthorsExpanded(submission.id)
                                }}
                                className="text-primary hover:underline ml-1 font-medium"
                              >
                                Show less
                              </button>
                            </>
                          ) : (
                            <>
                              {submission.authors
                                .slice(0, 2)
                                .map((a) => a.name)
                                .join(", ")}
                              {submission.authors.length > 2 && (
                                <button
                                  onClick={(e) => {
                                    e.preventDefault()
                                    toggleAuthorsExpanded(submission.id)
                                  }}
                                  className="text-muted-foreground/70 hover:text-primary hover:underline"
                                >
                                  • +{submission.authors.length - 2} more
                                </button>
                              )}
                            </>
                          )}
                        </>
                      ) : (
                        <span>
                          {submission._count.coAuthors + 1} author{submission._count.coAuthors > 0 ? "s" : ""}
                        </span>
                      )}
                    </div>

                    {/* Row 4: Metadata (left) | Contextual Actions (right) */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{submission.conference.shortName}</span>
                        {submission.track && (
                          <>
                            <span>•</span>
                            <span>
                              {typeof submission.track === "string" ? submission.track : submission.track.name}
                            </span>
                          </>
                        )}
                        <span>•</span>
                        <span className="font-medium uppercase">
                          {formatPaperType(submission.submissionType || "FULL_PAPER")}
                        </span>
                        <span>•</span>
                        <span>{formatDate(new Date(submission.createdAt))}</span>
                        <span>•</span>
                        <Badge variant="outline" className="text-[10px] font-mono px-1 py-0">
                          #{submission.paperId || submission.id.replace("sub-", "").padStart(4, "0")}
                        </Badge>
                        {submission.services && submission.services.length > 0 && (
                          <>
                            <span>•</span>
                            <ServicesBadge services={submission.services} />
                          </>
                        )}
                      </div>

                      {/* Contextual action buttons */}
                      <div className="flex items-center gap-1.5">
                        {submission.status === "DRAFT" && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Link
                                href={`/submissions/new?draftId=${(submission as any).draftId || submission.id}&conferenceId=${submission.conference?.id || ''}&conferenceName=${encodeURIComponent(submission.conference?.shortName || '')}&submissionType=${submission.submissionType?.toLowerCase().includes("full") ? "full-paper" : "abstract"}`}
                              >
                                <Button size="sm" className="h-7 px-2 text-xs">
                                  Continue
                                </Button>
                              </Link>
                            </TooltipTrigger>
                            <TooltipContent>Continue editing draft</TooltipContent>
                          </Tooltip>
                        )}
                        {submission.status === "REVISION_REQUESTED" && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Link
                                href={`/submissions/${submission.paperId || submission.id.replace("sub-", "").padStart(4, "0")}`}
                              >
                                <Button size="sm" className="h-7 px-2 text-xs">
                                  Revise
                                </Button>
                              </Link>
                            </TooltipTrigger>
                            <TooltipContent>Upload revised manuscript addressing reviewer feedback</TooltipContent>
                          </Tooltip>
                        )}
                        {submission.status === "ACCEPTED" && (
                          <>
                            {submission.cameraReady?.status === "rejected" ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    className="bg-orange-500 hover:bg-orange-600 text-white gap-1 h-7 px-2 text-xs"
                                    onClick={() => openCameraReadyModal(submission)}
                                  >
                                    Re-upload
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Upload a new camera-ready version</TooltipContent>
                              </Tooltip>
                            ) : !submission.cameraReady?.status ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    className="bg-primary hover:bg-primary/90 text-white gap-1 h-7 px-2 text-xs"
                                    onClick={() => openCameraReadyModal(submission)}
                                  >
                                    Camera-Ready
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Upload final camera-ready manuscript for presentation</TooltipContent>
                              </Tooltip>
                            ) : null}
                            {submission.cameraReady?.status === "approved" &&
                              (submission.isRegistered ? (
                                submission.stage === "participated" ? (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Link href="/certificates">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="gap-1 h-7 px-2 text-xs bg-transparent"
                                        >
                                          <Award className="h-3 w-3" />
                                          Download Certificate
                                        </Button>
                                      </Link>
                                    </TooltipTrigger>
                                    <TooltipContent>Download your participation certificate</TooltipContent>
                                  </Tooltip>
                                ) : (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Link href="/conference-passes">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="gap-1 h-7 px-2 text-xs bg-transparent"
                                        >
                                          <TicketIcon />
                                          View Pass
                                        </Button>
                                      </Link>
                                    </TooltipTrigger>
                                    <TooltipContent>View your conference attendance pass and QR code</TooltipContent>
                                  </Tooltip>
                                )
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Link
                                      href={`/checkout?submission=${submission.paperId || submission.id.replace("sub-", "").padStart(4, "0")}`}
                                    >
                                      <Button size="sm" className="h-7 px-2 text-xs">
                                        Register
                                      </Button>
                                    </Link>
                                  </TooltipTrigger>
                                  <TooltipContent>Register for conference attendance</TooltipContent>
                                </Tooltip>
                              ))}
                          </>
                        )}
                        {submission.status === "PUBLISHED" && submission.publication?.doi && (
                          <a
                            href={`https://doi.org/${submission.publication.doi}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="outline" size="sm" className="gap-1 h-7 px-2 text-xs bg-transparent">
                              <ExternalLinkIcon />
                              DOI
                            </Button>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {totalPages > 0 && (
          <div className="mt-6 rounded-lg border bg-card p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Left: Showing count */}
              <p className="text-sm text-muted-foreground order-2 sm:order-1">
                Showing <span className="font-medium text-foreground">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-medium text-foreground">
                  {Math.min(currentPage * itemsPerPage, filteredSubmissions.length)}
                </span>{" "}
                of <span className="font-medium text-foreground">{filteredSubmissions.length}</span> submissions
              </p>

              {/* Center: Items per page selector */}
              <div className="flex items-center gap-2 order-3 sm:order-2">
                <span className="text-sm text-muted-foreground">Show</span>
                <Select value={itemsPerPage.toString()} onValueChange={handleItemsPerPageChange}>
                  <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue placeholder={itemsPerPage.toString()} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-sm text-muted-foreground">per page</span>
              </div>

              {/* Right: Pagination controls */}
              {totalPages > 1 && (
                <Pagination className="order-1 sm:order-3 mx-0 w-auto">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          if (currentPage > 1) handlePageChange(currentPage - 1)
                        }}
                        className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      />
                    </PaginationItem>
                    {getPageNumbers().map((page, index) => (
                      <PaginationItem key={index}>
                        {page === "ellipsis" ? (
                          <PaginationEllipsis />
                        ) : (
                          <PaginationLink
                            href="#"
                            isActive={page === currentPage}
                            onClick={(e) => {
                              e.preventDefault()
                              handlePageChange(page as number)
                            }}
                            className="cursor-pointer min-w-[36px]"
                          >
                            {page}
                          </PaginationLink>
                        )}
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          if (currentPage < totalPages) handlePageChange(currentPage + 1)
                        }}
                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </div>
          </div>
        )}

        {cameraReadyModal.submission && (
          <CameraReadyUploadModal
            open={cameraReadyModal.open}
            onOpenChange={(open) => setCameraReadyModal({ ...cameraReadyModal, open })}
            submissionId={cameraReadyModal.submission.id}
            paperTitle={cameraReadyModal.submission.title}
            conferenceShortName={cameraReadyModal.submission.conference.shortName}
            deadline={
              cameraReadyModal.submission.conference.cameraReadyDeadline?.toString() ||
              new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
            }
          />
        )}
      </div>
    </TooltipProvider>
  )
}

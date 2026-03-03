"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { StatusBadge } from "@/components/ui/status-badge"
import { Search, Eye, UserPlus, MoreHorizontal, Filter, Users, Kanban, Loader2, Ticket } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useRouter } from "next/navigation"
import useSWR from "swr"

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error("Failed to fetch")
  return res.json()
})

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "REVISION_REQUESTED", label: "Revision Requested" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
]

function RegistrationBadge({ status }: { status: string | null }) {
  if (!status) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="gap-1 text-muted-foreground border-dashed">
              <Ticket className="h-3 w-3" />
              Not Registered
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Author has not registered for this conference</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  if (status === "CONFIRMED") {
    return (
      <Badge className="gap-1 bg-emerald-600 text-white hover:bg-emerald-700">
        <Ticket className="h-3 w-3" />
        Registered
      </Badge>
    )
  }

  if (status === "PENDING") {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-800 border-amber-200">
              <Ticket className="h-3 w-3" />
              Payment Pending
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Author registered but payment is pending</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return (
    <Badge variant="outline" className="gap-1">
      <Ticket className="h-3 w-3" />
      {status}
    </Badge>
  )
}

export function EditorialSubmissionsList() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [conferenceFilter, setConferenceFilter] = useState("all")

  const { data, error, isLoading } = useSWR(
    "/api/editorial/submissions?limit=200",
    fetcher
  )

  const submissions = data?.submissions || []

  // Get unique conferences for filter
  const conferences = Array.from(
    new Set(submissions.map((s: any) => s.conference?.name).filter(Boolean))
  ) as string[]

  const filteredSubmissions = submissions.filter((sub: any) => {
    const matchesSearch =
      !search ||
      sub.title?.toLowerCase().includes(search.toLowerCase()) ||
      sub.author?.name?.toLowerCase().includes(search.toLowerCase()) ||
      sub.submissionNumber?.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === "all" || sub.status === statusFilter
    const matchesConference = conferenceFilter === "all" || sub.conference?.name === conferenceFilter
    return matchesSearch && matchesStatus && matchesConference
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-destructive">Failed to load submissions</p>
        <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">All Submissions</h1>
          <p className="text-muted-foreground">{filteredSubmissions.length} submissions</p>
        </div>
        <Button variant="outline" onClick={() => router.push("/editorial/submissions")}>
          <Kanban className="h-4 w-4 mr-2" />
          Kanban View
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <Label>Search</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Search by title, author, or paper ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Button variant="secondary">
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
                    <SelectItem key={conf} value={conf}>{conf}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paper ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Conference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registration</TableHead>
                <TableHead>Reviewers</TableHead>
                <TableHead>Score</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSubmissions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No submissions found
                  </TableCell>
                </TableRow>
              ) : (
                filteredSubmissions.map((submission: any) => (
                  <TableRow key={submission.id}>
                    <TableCell className="font-mono text-xs">
                      #{submission.submissionNumber || submission.id.slice(0, 8)}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="font-medium truncate">{submission.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {submission.paperType === "conference-publication" ? "Conference & Publication" : (submission.paperType?.replace(/_/g, " ") || "Paper")} | {submission.track || "General"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {submission.author?.name || "Unknown"}
                        {submission.author?.additionalCount > 0 && (
                          <span className="text-muted-foreground"> +{submission.author.additionalCount} more</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{submission.conference?.name || "N/A"}</Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={submission.status} />
                    </TableCell>
                    <TableCell>
                      <RegistrationBadge status={submission.registrationStatus || null} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm">
                          {submission.reviews?.completed || 0}/{submission.reviews?.total || 0}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {submission.reviews?.avgScore !== null && submission.reviews?.avgScore !== undefined ? (
                        <Badge variant={Number(submission.reviews.avgScore) >= 7 ? "default" : "secondary"}>
                          {Number(submission.reviews.avgScore).toFixed(1)}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/editorial/submissions/${submission.id}`}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/editorial/submissions/${submission.id}/assign`}>
                              <UserPlus className="h-4 w-4 mr-2" />
                              Assign Reviewers
                            </Link>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

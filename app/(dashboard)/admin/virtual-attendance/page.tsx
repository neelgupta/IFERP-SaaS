"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

// Icons
const VideoIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
    />
  </svg>
)

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const XCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const ClockIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const UserIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
    />
  </svg>
)

const SearchIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  </svg>
)

const AwardIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" strokeWidth="2" />
    <path strokeWidth="2" d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

const DownloadIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
    />
  </svg>
)

// Demo virtual attendees data
const demoVirtualAttendees = [
  {
    id: "va-1",
    recipientName: "Demo User",
    recipientEmail: "demo@example.com",
    ticketNumber: "TIS-2024-VRT-001234",
    conference: "TIS 2024",
    paper: "Blockchain Technology in Supply Chain Management",
    currentSession: "Opening Keynote: The Future of Blockchain",
    joinedAt: new Date("2024-03-15T09:02:00"),
    watchTime: 78, // percentage
    attentionChecksPassed: 4,
    attentionChecksFailed: 0,
    status: "watching" as const,
    certificateStatus: "pending" as const,
  },
  {
    id: "va-2",
    recipientName: "Alice Johnson",
    recipientEmail: "alice@university.edu",
    ticketNumber: "TIS-2024-VRT-001235",
    conference: "TIS 2024",
    paper: "Blockchain Technology in Supply Chain Management",
    currentSession: "Opening Keynote: The Future of Blockchain",
    joinedAt: new Date("2024-03-15T09:00:00"),
    watchTime: 92,
    attentionChecksPassed: 5,
    attentionChecksFailed: 1,
    status: "completed" as const,
    certificateStatus: "generated" as const,
    certificateCode: "TIS-2024-VPART-AJ001235",
  },
  {
    id: "va-3",
    recipientName: "Bob Williams",
    recipientEmail: "bob@tech.io",
    ticketNumber: "TIS-2024-VRT-001236",
    conference: "TIS 2024",
    paper: "IoT Security Challenges in Smart Cities",
    currentSession: null,
    joinedAt: new Date("2024-03-15T09:15:00"),
    watchTime: 45,
    attentionChecksPassed: 2,
    attentionChecksFailed: 3,
    status: "disconnected" as const,
    certificateStatus: "failed" as const,
  },
  {
    id: "va-4",
    recipientName: "Carol Martinez",
    recipientEmail: "carol@research.org",
    ticketNumber: "ICML-2025-VRT-002001",
    conference: "ICML 2025",
    paper: "Machine Learning Approaches for NLP",
    currentSession: "Workshop: Hands-on Smart Contracts",
    joinedAt: new Date("2024-03-16T14:05:00"),
    watchTime: 65,
    attentionChecksPassed: 3,
    attentionChecksFailed: 0,
    status: "watching" as const,
    certificateStatus: "pending" as const,
  },
  {
    id: "va-5",
    recipientName: "David Chen",
    recipientEmail: "david@startup.com",
    ticketNumber: "TIS-2024-VRT-001237",
    conference: "TIS 2024",
    paper: "Edge Computing in Industrial IoT",
    currentSession: null,
    joinedAt: new Date("2024-03-15T11:00:00"),
    watchTime: 85,
    attentionChecksPassed: 4,
    attentionChecksFailed: 1,
    status: "completed" as const,
    certificateStatus: "generated" as const,
    certificateCode: "TIS-2024-VPART-DC001237",
  },
]

const statusConfig = {
  watching: { label: "Watching", color: "bg-green-100 text-green-700" },
  completed: { label: "Completed", color: "bg-blue-100 text-blue-700" },
  disconnected: { label: "Disconnected", color: "bg-gray-100 text-gray-700" },
}

const certStatusConfig = {
  pending: { label: "Pending", color: "bg-yellow-100 text-yellow-700" },
  generated: { label: "Generated", color: "bg-green-100 text-green-700" },
  failed: { label: "Failed", color: "bg-red-100 text-red-700" },
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
}

export default function VirtualAttendancePage() {
  const [attendees] = useState(demoVirtualAttendees)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [conferenceFilter, setConferenceFilter] = useState("all")

  // Get unique conferences
  const conferences = [...new Set(attendees.map((a) => a.conference))]

  // Filter attendees
  const filteredAttendees = attendees.filter((attendee) => {
    const matchesSearch =
      attendee.recipientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      attendee.recipientEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      attendee.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || attendee.status === statusFilter
    const matchesConference = conferenceFilter === "all" || attendee.conference === conferenceFilter
    return matchesSearch && matchesStatus && matchesConference
  })

  // Stats
  const totalWatching = attendees.filter((a) => a.status === "watching").length
  const totalCompleted = attendees.filter((a) => a.status === "completed").length
  const totalCertificates = attendees.filter((a) => a.certificateStatus === "generated").length
  const avgWatchTime = Math.round(attendees.reduce((sum, a) => sum + a.watchTime, 0) / attendees.length)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Virtual Attendance</h1>
        <p className="text-muted-foreground">Monitor and manage virtual conference attendees</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100">
                <VideoIcon className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalWatching}</p>
                <p className="text-sm text-muted-foreground">Currently Watching</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <CheckCircleIcon className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalCompleted}</p>
                <p className="text-sm text-muted-foreground">Sessions Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100">
                <AwardIcon className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalCertificates}</p>
                <p className="text-sm text-muted-foreground">Certificates Issued</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-100">
                <ClockIcon className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{avgWatchTime}%</p>
                <p className="text-sm text-muted-foreground">Avg. Watch Time</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or ticket..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="watching">Watching</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="disconnected">Disconnected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={conferenceFilter} onValueChange={setConferenceFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Conference" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Conferences</SelectItem>
                {conferences.map((conf) => (
                  <SelectItem key={conf} value={conf}>
                    {conf}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline">
              <DownloadIcon className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Attendees List */}
      <Card>
        <CardHeader>
          <CardTitle>Virtual Attendees</CardTitle>
          <CardDescription>
            {filteredAttendees.length} attendee{filteredAttendees.length !== 1 ? "s" : ""} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredAttendees.map((attendee) => (
              <div key={attendee.id} className="p-4 border rounded-lg">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Attendee Info */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-full bg-muted">
                      <UserIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium">{attendee.recipientName}</h4>
                        <Badge className={statusConfig[attendee.status].color}>
                          {statusConfig[attendee.status].label}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{attendee.recipientEmail}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {attendee.ticketNumber} • {attendee.conference}
                      </p>
                    </div>
                  </div>

                  <Separator className="lg:hidden" />

                  {/* Session Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">Current Session</p>
                    <p className="text-sm font-medium truncate">{attendee.currentSession || "Not in session"}</p>
                    <p className="text-xs text-muted-foreground mt-1">Joined: {formatTime(attendee.joinedAt)}</p>
                  </div>

                  <Separator className="lg:hidden" />

                  {/* Attendance Stats */}
                  <div className="grid grid-cols-3 gap-4 lg:flex lg:gap-6">
                    <div className="text-center">
                      <p className="text-lg font-bold">{attendee.watchTime}%</p>
                      <p className="text-xs text-muted-foreground">Watch Time</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-green-600">{attendee.attentionChecksPassed}</p>
                      <p className="text-xs text-muted-foreground">Checks Passed</p>
                    </div>
                    <div className="text-center">
                      <p className={`text-lg font-bold ${attendee.attentionChecksFailed >= 3 ? "text-red-600" : ""}`}>
                        {attendee.attentionChecksFailed}
                      </p>
                      <p className="text-xs text-muted-foreground">Checks Failed</p>
                    </div>
                  </div>

                  <Separator className="lg:hidden" />

                  {/* Certificate Status */}
                  <div className="flex items-center gap-2">
                    <Badge className={certStatusConfig[attendee.certificateStatus].color}>
                      {certStatusConfig[attendee.certificateStatus].label}
                    </Badge>
                    {attendee.certificateStatus === "generated" && (
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    )}
                    {attendee.certificateStatus === "failed" && (
                      <Button variant="ghost" size="sm">
                        Override
                      </Button>
                    )}
                  </div>
                </div>

                {/* Paper Info */}
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs text-muted-foreground">Linked Paper</p>
                  <p className="text-sm truncate">{attendee.paper}</p>
                </div>
              </div>
            ))}

            {filteredAttendees.length === 0 && (
              <div className="text-center py-8">
                <UserIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-1">No attendees found</h3>
                <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

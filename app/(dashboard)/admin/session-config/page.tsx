"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

type StreamType = "simulated" | "zoom" | "youtube"

interface SessionConfig {
  id: string
  conferenceName: string
  conferenceShortName: string
  sessionTitle: string
  streamType: StreamType
  youtubeVideoId?: string
  zoomMeetingId?: string
  zoomPasscode?: string
  sessionDuration: number // in minutes
  minimumAttendance: number // percentage
  attentionCheckInterval: number // in minutes
  isLive: boolean
  scheduledStart?: string
}

// Demo sessions
const initialSessions: SessionConfig[] = [
  {
    id: "session-1",
    conferenceName: "Tech Innovation Summit 2024",
    conferenceShortName: "TIS 2024",
    sessionTitle: "Opening Keynote: The Future of Blockchain",
    streamType: "simulated",
    sessionDuration: 90,
    minimumAttendance: 70,
    attentionCheckInterval: 10,
    isLive: true,
    scheduledStart: "2024-03-15T09:00:00",
  },
  {
    id: "session-2",
    conferenceName: "Tech Innovation Summit 2024",
    conferenceShortName: "TIS 2024",
    sessionTitle: "Panel: Supply Chain Innovations",
    streamType: "youtube",
    youtubeVideoId: "dQw4w9WgXcQ",
    sessionDuration: 60,
    minimumAttendance: 70,
    attentionCheckInterval: 10,
    isLive: false,
    scheduledStart: "2024-03-15T11:00:00",
  },
  {
    id: "session-3",
    conferenceName: "ICML 2025",
    conferenceShortName: "ICML 2025",
    sessionTitle: "Keynote: Future of AI",
    streamType: "zoom",
    zoomMeetingId: "123-456-7890",
    zoomPasscode: "icml2025",
    sessionDuration: 120,
    minimumAttendance: 70,
    attentionCheckInterval: 15,
    isLive: true,
    scheduledStart: "2025-01-20T10:00:00",
  },
]

const PlusIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
)

const SettingsIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
    />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)

const EditIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
    />
  </svg>
)

const TrashIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
    />
  </svg>
)

export default function SessionConfigPage() {
  const [sessions, setSessions] = useState<SessionConfig[]>(initialSessions)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSession, setEditingSession] = useState<SessionConfig | null>(null)
  const [filterConference, setFilterConference] = useState<string>("all")

  // Form state
  const [formData, setFormData] = useState<Partial<SessionConfig>>({
    streamType: "simulated",
    sessionDuration: 90,
    minimumAttendance: 70,
    attentionCheckInterval: 10,
    isLive: false,
  })

  const conferences = [...new Set(sessions.map((s) => s.conferenceShortName))]

  const filteredSessions =
    filterConference === "all" ? sessions : sessions.filter((s) => s.conferenceShortName === filterConference)

  const handleOpenDialog = (session?: SessionConfig) => {
    if (session) {
      setEditingSession(session)
      setFormData(session)
    } else {
      setEditingSession(null)
      setFormData({
        streamType: "simulated",
        sessionDuration: 90,
        minimumAttendance: 70,
        attentionCheckInterval: 10,
        isLive: false,
      })
    }
    setIsDialogOpen(true)
  }

  const handleSaveSession = () => {
    if (editingSession) {
      // Update existing
      setSessions((prev) =>
        prev.map((s) => (s.id === editingSession.id ? ({ ...s, ...formData } as SessionConfig) : s)),
      )
    } else {
      // Create new
      const newSession: SessionConfig = {
        id: `session-${Date.now()}`,
        conferenceName: formData.conferenceName || "",
        conferenceShortName: formData.conferenceShortName || "",
        sessionTitle: formData.sessionTitle || "",
        streamType: formData.streamType || "simulated",
        youtubeVideoId: formData.youtubeVideoId,
        zoomMeetingId: formData.zoomMeetingId,
        zoomPasscode: formData.zoomPasscode,
        sessionDuration: formData.sessionDuration || 90,
        minimumAttendance: formData.minimumAttendance || 70,
        attentionCheckInterval: formData.attentionCheckInterval || 10,
        isLive: formData.isLive || false,
        scheduledStart: formData.scheduledStart,
      }
      setSessions((prev) => [...prev, newSession])
    }
    setIsDialogOpen(false)
  }

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id))
  }

  const handleToggleLive = (id: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, isLive: !s.isLive } : s)))
  }

  const getStreamBadgeColor = (streamType: StreamType) => {
    switch (streamType) {
      case "zoom":
        return "bg-blue-100 text-blue-700 border-blue-200"
      case "youtube":
        return "bg-red-100 text-red-700 border-red-200"
      default:
        return "bg-gray-100 text-gray-700 border-gray-200"
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <SettingsIcon className="w-6 h-6" />
            Virtual Session Configuration
          </h1>
          <p className="text-muted-foreground">Configure stream settings for virtual conference attendance</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <PlusIcon className="w-4 h-4 mr-2" />
              Add Session
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSession ? "Edit Session" : "Add New Session"}</DialogTitle>
              <DialogDescription>Configure the streaming platform and attendance requirements</DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Conference Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="conferenceName">Conference Name</Label>
                  <Input
                    id="conferenceName"
                    value={formData.conferenceName || ""}
                    onChange={(e) => setFormData((prev) => ({ ...prev, conferenceName: e.target.value }))}
                    placeholder="Tech Innovation Summit 2024"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="conferenceShortName">Short Name</Label>
                  <Input
                    id="conferenceShortName"
                    value={formData.conferenceShortName || ""}
                    onChange={(e) => setFormData((prev) => ({ ...prev, conferenceShortName: e.target.value }))}
                    placeholder="TIS 2024"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sessionTitle">Session Title</Label>
                <Input
                  id="sessionTitle"
                  value={formData.sessionTitle || ""}
                  onChange={(e) => setFormData((prev) => ({ ...prev, sessionTitle: e.target.value }))}
                  placeholder="Opening Keynote: The Future of Technology"
                />
              </div>

              {/* Stream Type */}
              <div className="space-y-2">
                <Label>Stream Type</Label>
                <Select
                  value={formData.streamType}
                  onValueChange={(value: StreamType) => setFormData((prev) => ({ ...prev, streamType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select stream type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simulated">Simulated (Demo)</SelectItem>
                    <SelectItem value="youtube">YouTube Live</SelectItem>
                    <SelectItem value="zoom">Zoom Meeting</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* YouTube Settings */}
              {formData.streamType === "youtube" && (
                <Card className="border-red-200 bg-red-50/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-red-900">YouTube Settings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Label htmlFor="youtubeVideoId">Video/Stream ID</Label>
                      <Input
                        id="youtubeVideoId"
                        value={formData.youtubeVideoId || ""}
                        onChange={(e) => setFormData((prev) => ({ ...prev, youtubeVideoId: e.target.value }))}
                        placeholder="dQw4w9WgXcQ"
                      />
                      <p className="text-xs text-muted-foreground">
                        The video ID from the YouTube URL (e.g., youtube.com/watch?v=<strong>dQw4w9WgXcQ</strong>)
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Zoom Settings */}
              {formData.streamType === "zoom" && (
                <Card className="border-blue-200 bg-blue-50/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-blue-900">Zoom Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="zoomMeetingId">Meeting ID</Label>
                      <Input
                        id="zoomMeetingId"
                        value={formData.zoomMeetingId || ""}
                        onChange={(e) => setFormData((prev) => ({ ...prev, zoomMeetingId: e.target.value }))}
                        placeholder="123-456-7890"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zoomPasscode">Passcode (Optional)</Label>
                      <Input
                        id="zoomPasscode"
                        value={formData.zoomPasscode || ""}
                        onChange={(e) => setFormData((prev) => ({ ...prev, zoomPasscode: e.target.value }))}
                        placeholder="Enter passcode"
                      />
                    </div>
                    <div className="p-3 bg-blue-100 rounded-lg text-sm text-blue-800">
                      <strong>Note:</strong> Zoom integration requires SDK credentials configured in environment
                      variables.
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Attendance Settings */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Attendance Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="sessionDuration">Duration (min)</Label>
                      <Input
                        id="sessionDuration"
                        type="number"
                        value={formData.sessionDuration || 90}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            sessionDuration: Number.parseInt(e.target.value) || 90,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="minimumAttendance">Min Attendance (%)</Label>
                      <Input
                        id="minimumAttendance"
                        type="number"
                        min={0}
                        max={100}
                        value={formData.minimumAttendance || 70}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            minimumAttendance: Number.parseInt(e.target.value) || 70,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="attentionCheckInterval">Check Interval (min)</Label>
                      <Input
                        id="attentionCheckInterval"
                        type="number"
                        value={formData.attentionCheckInterval || 10}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            attentionCheckInterval: Number.parseInt(e.target.value) || 10,
                          }))
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Schedule */}
              <div className="space-y-2">
                <Label htmlFor="scheduledStart">Scheduled Start</Label>
                <Input
                  id="scheduledStart"
                  type="datetime-local"
                  value={formData.scheduledStart?.slice(0, 16) || ""}
                  onChange={(e) => setFormData((prev) => ({ ...prev, scheduledStart: e.target.value }))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveSession}>{editingSession ? "Save Changes" : "Create Session"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Sessions</p>
            <p className="text-2xl font-bold">{sessions.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Live Now</p>
            <p className="text-2xl font-bold text-red-600">{sessions.filter((s) => s.isLive).length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">YouTube Streams</p>
            <p className="text-2xl font-bold text-red-600">
              {sessions.filter((s) => s.streamType === "youtube").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Zoom Meetings</p>
            <p className="text-2xl font-bold text-blue-600">{sessions.filter((s) => s.streamType === "zoom").length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <Label>Filter by Conference:</Label>
        <Select value={filterConference} onValueChange={setFilterConference}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Conferences" />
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
      </div>

      {/* Sessions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Configured Sessions</CardTitle>
          <CardDescription>Manage virtual session streaming configurations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead className="hidden sm:table-cell">Conference</TableHead>
                  <TableHead className="hidden md:table-cell">Stream Type</TableHead>
                  <TableHead className="hidden lg:table-cell">Duration</TableHead>
                  <TableHead className="hidden lg:table-cell">Min. Attendance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{session.sessionTitle}</p>
                        {session.scheduledStart && (
                          <p className="text-xs text-muted-foreground">
                            {new Date(session.scheduledStart).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline">{session.conferenceShortName}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge className={getStreamBadgeColor(session.streamType)}>
                        {session.streamType.charAt(0).toUpperCase() + session.streamType.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{session.sessionDuration} min</TableCell>
                    <TableCell className="hidden lg:table-cell">{session.minimumAttendance}%</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleLive(session.id)}
                        className={session.isLive ? "text-red-600 hover:text-red-700" : ""}
                      >
                        {session.isLive ? (
                          <Badge className="bg-red-600">Live</Badge>
                        ) : (
                          <Badge variant="secondary">Offline</Badge>
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(session)}>
                          <EditIcon className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteSession(session.id)}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Integration Guide</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Badge className="bg-gray-100 text-gray-700">Simulated</Badge>
              </h4>
              <p className="text-sm text-muted-foreground">
                Demo mode for testing. No external service required. Simulates video playback and attendance tracking.
              </p>
            </div>
            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Badge className="bg-red-100 text-red-700">YouTube Live</Badge>
              </h4>
              <p className="text-sm text-muted-foreground">
                Embed YouTube Live streams. Requires the video/stream ID from the YouTube URL. Supports live and
                pre-recorded videos.
              </p>
            </div>
            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Badge className="bg-blue-100 text-blue-700">Zoom</Badge>
              </h4>
              <p className="text-sm text-muted-foreground">
                Integrate Zoom meetings directly. Requires Zoom SDK credentials (ZOOM_SDK_KEY, ZOOM_SDK_SECRET) in
                environment.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

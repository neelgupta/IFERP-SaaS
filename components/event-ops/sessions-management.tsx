"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Plus,
  Search,
  MoreHorizontal,
  Play,
  Square,
  Edit,
  Trash2,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Presentation,
  User,
  Bell,
} from "lucide-react"

// Mock data for sessions
const mockSessions = [
  {
    id: "1",
    title: "Opening Keynote: Future of AI",
    track: "Main",
    room: "Hall A",
    date: "2025-01-15",
    startTime: "09:00",
    endTime: "10:30",
    status: "live",
    speaker: "Dr. Sarah Chen",
    speakerEmail: "sarah.chen@university.edu",
    capacity: 500,
    registered: 487,
    checkedIn: 423,
    papers: [],
    description: "Exploring the future directions of artificial intelligence research and applications.",
  },
  {
    id: "2",
    title: "Workshop: Deep Learning Fundamentals",
    track: "Track 1",
    room: "Room B",
    date: "2025-01-15",
    startTime: "10:45",
    endTime: "12:15",
    status: "upcoming",
    speaker: "Prof. Michael Brown",
    speakerEmail: "m.brown@tech.edu",
    capacity: 100,
    registered: 98,
    checkedIn: 0,
    papers: [],
    description: "Hands-on workshop covering deep learning fundamentals with practical exercises.",
  },
  {
    id: "3",
    title: "Paper Session: NLP Advances",
    track: "Track 2",
    room: "Room C",
    date: "2025-01-15",
    startTime: "14:00",
    endTime: "15:30",
    status: "upcoming",
    speaker: "Session Chair: Dr. Emily Wang",
    speakerEmail: "emily.wang@research.org",
    capacity: 80,
    registered: 72,
    checkedIn: 0,
    papers: [
      { title: "Transformer Architectures for Low-Resource Languages", presenter: "John Smith" },
      { title: "Cross-lingual Transfer Learning", presenter: "Maria Garcia" },
      { title: "Efficient Fine-tuning Methods", presenter: "Alex Johnson" },
    ],
    description: "Paper presentations on recent advances in natural language processing.",
  },
  {
    id: "4",
    title: "Panel: Ethics in AI",
    track: "Main",
    room: "Hall A",
    date: "2025-01-15",
    startTime: "15:45",
    endTime: "17:00",
    status: "upcoming",
    speaker: "Multiple Panelists",
    speakerEmail: "panel@conference.org",
    capacity: 500,
    registered: 312,
    checkedIn: 0,
    papers: [],
    description: "Discussion on ethical considerations in AI development and deployment.",
  },
  {
    id: "5",
    title: "Tutorial: Computer Vision",
    track: "Track 1",
    room: "Room B",
    date: "2025-01-16",
    startTime: "09:00",
    endTime: "12:00",
    status: "scheduled",
    speaker: "Dr. James Lee",
    speakerEmail: "james.lee@vision.ai",
    capacity: 100,
    registered: 85,
    checkedIn: 0,
    papers: [],
    description: "Comprehensive tutorial on modern computer vision techniques.",
  },
  {
    id: "6",
    title: "Paper Session: Reinforcement Learning",
    track: "Track 2",
    room: "Room C",
    date: "2025-01-16",
    startTime: "14:00",
    endTime: "15:30",
    status: "scheduled",
    speaker: "Session Chair: Prof. Lisa Park",
    speakerEmail: "l.park@university.edu",
    capacity: 80,
    registered: 65,
    checkedIn: 0,
    papers: [
      { title: "Multi-Agent Cooperation", presenter: "David Chen" },
      { title: "Safe Exploration Methods", presenter: "Anna Kim" },
    ],
    description: "Paper presentations on reinforcement learning research.",
  },
  {
    id: "7",
    title: "Closing Ceremony",
    track: "Main",
    room: "Hall A",
    date: "2025-01-16",
    startTime: "17:00",
    endTime: "18:00",
    status: "scheduled",
    speaker: "Conference Organizers",
    speakerEmail: "organizers@conference.org",
    capacity: 500,
    registered: 450,
    checkedIn: 0,
    papers: [],
    description: "Awards presentation and closing remarks.",
  },
  {
    id: "8",
    title: "Poster Session A",
    track: "Posters",
    room: "Exhibition Hall",
    date: "2025-01-15",
    startTime: "12:30",
    endTime: "14:00",
    status: "completed",
    speaker: "Multiple Presenters",
    speakerEmail: "posters@conference.org",
    capacity: 200,
    registered: 156,
    checkedIn: 142,
    papers: [],
    description: "Poster presentations from accepted submissions.",
  },
]

const rooms = ["Hall A", "Room B", "Room C", "Room D", "Exhibition Hall", "Meeting Room 1", "Meeting Room 2"]
const tracks = ["Main", "Track 1", "Track 2", "Track 3", "Posters", "Workshops"]

export function SessionsManagement() {
  const [sessions, setSessions] = useState(mockSessions)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTrack, setSelectedTrack] = useState<string>("all")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [selectedDate, setSelectedDate] = useState("2025-01-15")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [selectedSession, setSelectedSession] = useState<(typeof mockSessions)[0] | null>(null)
  const [viewMode, setViewMode] = useState<"list" | "calendar" | "timeline">("list")

  // Form state for new session
  const [newSession, setNewSession] = useState({
    title: "",
    track: "",
    room: "",
    date: "",
    startTime: "",
    endTime: "",
    speaker: "",
    speakerEmail: "",
    capacity: "",
    description: "",
  })

  // Filter sessions
  const filteredSessions = sessions.filter((session) => {
    const matchesSearch =
      session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.speaker.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.room.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesTrack = selectedTrack === "all" || session.track === selectedTrack
    const matchesStatus = selectedStatus === "all" || session.status === selectedStatus
    const matchesDate = session.date === selectedDate
    return matchesSearch && matchesTrack && matchesStatus && matchesDate
  })

  // Calculate stats
  const stats = {
    total: sessions.length,
    today: sessions.filter((s) => s.date === selectedDate).length,
    live: sessions.filter((s) => s.status === "live").length,
    upcoming: sessions.filter((s) => s.status === "upcoming" || s.status === "scheduled").length,
    completed: sessions.filter((s) => s.status === "completed").length,
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "live":
        return <Badge className="bg-red-500 text-white animate-pulse">Live</Badge>
      case "upcoming":
        return <Badge className="bg-yellow-500 text-white">Upcoming</Badge>
      case "scheduled":
        return <Badge variant="outline">Scheduled</Badge>
      case "completed":
        return <Badge className="bg-green-500 text-white">Completed</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  const handleCreateSession = () => {
    const session = {
      id: String(sessions.length + 1),
      ...newSession,
      capacity: Number.parseInt(newSession.capacity) || 100,
      status: "scheduled",
      registered: 0,
      checkedIn: 0,
      papers: [],
    }
    setSessions([...sessions, session])
    setNewSession({
      title: "",
      track: "",
      room: "",
      date: "",
      startTime: "",
      endTime: "",
      speaker: "",
      speakerEmail: "",
      capacity: "",
      description: "",
    })
    setIsCreateDialogOpen(false)
  }

  const handleStartSession = (sessionId: string) => {
    setSessions(sessions.map((s) => (s.id === sessionId ? { ...s, status: "live" } : s)))
  }

  const handleEndSession = (sessionId: string) => {
    setSessions(sessions.map((s) => (s.id === sessionId ? { ...s, status: "completed" } : s)))
  }

  const handleDeleteSession = (sessionId: string) => {
    setSessions(sessions.filter((s) => s.id !== sessionId))
  }

  // Group sessions by time for timeline view
  const timeSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"]
  const sessionsByRoom = rooms.reduce(
    (acc, room) => {
      acc[room] = filteredSessions.filter((s) => s.room === room)
      return acc
    },
    {} as Record<string, typeof mockSessions>,
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Session Management</h1>
          <p className="text-muted-foreground mt-1">Schedule and manage conference sessions and presentation slots</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Session
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Session</DialogTitle>
              <DialogDescription>Add a new session to the conference schedule</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Session Title</Label>
                <Input
                  id="title"
                  value={newSession.title}
                  onChange={(e) => setNewSession({ ...newSession, title: e.target.value })}
                  placeholder="e.g., Keynote: Future of AI"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="track">Track</Label>
                  <Select
                    value={newSession.track}
                    onValueChange={(value) => setNewSession({ ...newSession, track: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select track" />
                    </SelectTrigger>
                    <SelectContent>
                      {tracks.map((track) => (
                        <SelectItem key={track} value={track}>
                          {track}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="room">Room</Label>
                  <Select
                    value={newSession.room}
                    onValueChange={(value) => setNewSession({ ...newSession, room: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select room" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.map((room) => (
                        <SelectItem key={room} value={room}>
                          {room}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newSession.date}
                    onChange={(e) => setNewSession({ ...newSession, date: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={newSession.startTime}
                    onChange={(e) => setNewSession({ ...newSession, startTime: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="endTime">End Time</Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={newSession.endTime}
                    onChange={(e) => setNewSession({ ...newSession, endTime: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="speaker">Speaker/Chair</Label>
                  <Input
                    id="speaker"
                    value={newSession.speaker}
                    onChange={(e) => setNewSession({ ...newSession, speaker: e.target.value })}
                    placeholder="e.g., Dr. Sarah Chen"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="capacity">Capacity</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={newSession.capacity}
                    onChange={(e) => setNewSession({ ...newSession, capacity: e.target.value })}
                    placeholder="e.g., 100"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newSession.description}
                  onChange={(e) => setNewSession({ ...newSession, description: e.target.value })}
                  placeholder="Brief description of the session..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateSession}>Create Session</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.today}</div>
          </CardContent>
        </Card>
        <Card className="border-red-200 bg-red-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-700">Live Now</CardTitle>
            <Play className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-700">{stats.live}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.upcoming}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  const date = new Date(selectedDate)
                  date.setDate(date.getDate() - 1)
                  setSelectedDate(date.toISOString().split("T")[0])
                }}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-40"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  const date = new Date(selectedDate)
                  date.setDate(date.getDate() + 1)
                  setSelectedDate(date.toISOString().split("T")[0])
                }}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-1 items-center gap-4 md:justify-end">
              <div className="relative flex-1 md:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search sessions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={selectedTrack} onValueChange={setSelectedTrack}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Track" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tracks</SelectItem>
                  {tracks.map((track) => (
                    <SelectItem key={track} value={track}>
                      {track}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="live">Live</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* View Tabs */}
      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as typeof viewMode)}>
        <TabsList>
          <TabsTrigger value="list">List View</TabsTrigger>
          <TabsTrigger value="timeline">Timeline View</TabsTrigger>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
        </TabsList>

        {/* List View */}
        <TabsContent value="list" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Track</TableHead>
                    <TableHead>Room</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Speaker</TableHead>
                    <TableHead>Attendance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSessions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No sessions found for the selected filters
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSessions.map((session) => (
                      <TableRow key={session.id} className={session.status === "live" ? "bg-red-50" : ""}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{session.title}</div>
                            {session.papers.length > 0 && (
                              <div className="text-xs text-muted-foreground">{session.papers.length} paper(s)</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{session.track}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            {session.room}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            {session.startTime} - {session.endTime}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">{session.speaker}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">
                              {session.checkedIn}/{session.registered}/{session.capacity}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(session.status)}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setSelectedSession(session)}>
                                <Edit className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              {session.status === "upcoming" || session.status === "scheduled" ? (
                                <DropdownMenuItem onClick={() => handleStartSession(session.id)}>
                                  <Play className="mr-2 h-4 w-4" />
                                  Start Session
                                </DropdownMenuItem>
                              ) : session.status === "live" ? (
                                <DropdownMenuItem onClick={() => handleEndSession(session.id)}>
                                  <Square className="mr-2 h-4 w-4" />
                                  End Session
                                </DropdownMenuItem>
                              ) : null}
                              <DropdownMenuItem>
                                <Bell className="mr-2 h-4 w-4" />
                                Notify Attendees
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => handleDeleteSession(session.id)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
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
        </TabsContent>

        {/* Timeline View */}
        <TabsContent value="timeline" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>
                Timeline -{" "}
                {new Date(selectedDate).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <div className="min-w-[800px]">
                  {/* Time header */}
                  <div className="flex border-b">
                    <div className="w-32 flex-shrink-0 p-2 font-medium">Room</div>
                    {timeSlots.map((time) => (
                      <div key={time} className="flex-1 p-2 text-center text-sm text-muted-foreground border-l">
                        {time}
                      </div>
                    ))}
                  </div>
                  {/* Room rows */}
                  {rooms.slice(0, 5).map((room) => (
                    <div key={room} className="flex border-b min-h-[60px]">
                      <div className="w-32 flex-shrink-0 p-2 font-medium bg-muted/50">{room}</div>
                      <div className="flex-1 relative">
                        {sessionsByRoom[room]?.map((session) => {
                          const startHour = Number.parseInt(session.startTime.split(":")[0])
                          const endHour = Number.parseInt(session.endTime.split(":")[0])
                          const startMinute = Number.parseInt(session.startTime.split(":")[1])
                          const endMinute = Number.parseInt(session.endTime.split(":")[1])
                          const left = (startHour - 9 + startMinute / 60) * (100 / 10)
                          const width = (endHour - startHour + (endMinute - startMinute) / 60) * (100 / 10)

                          return (
                            <div
                              key={session.id}
                              className={`absolute top-1 bottom-1 rounded px-2 py-1 text-xs overflow-hidden cursor-pointer ${
                                session.status === "live"
                                  ? "bg-red-500 text-white"
                                  : session.status === "completed"
                                    ? "bg-green-100 text-green-800 border border-green-300"
                                    : "bg-blue-100 text-blue-800 border border-blue-300"
                              }`}
                              style={{
                                left: `${Math.max(0, left)}%`,
                                width: `${Math.min(100 - left, width)}%`,
                              }}
                              onClick={() => setSelectedSession(session)}
                            >
                              <div className="font-medium truncate">{session.title}</div>
                              <div className="truncate opacity-75">
                                {session.startTime}-{session.endTime}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Calendar View */}
        <TabsContent value="calendar" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Calendar View</CardTitle>
              <CardDescription>Sessions organized by track</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {tracks.map((track) => {
                  const trackSessions = filteredSessions.filter((s) => s.track === track)
                  if (trackSessions.length === 0) return null
                  return (
                    <Card key={track}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg">{track}</CardTitle>
                        <CardDescription>{trackSessions.length} session(s)</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {trackSessions.map((session) => (
                          <div
                            key={session.id}
                            className={`p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors ${
                              session.status === "live" ? "border-red-300 bg-red-50" : ""
                            }`}
                            onClick={() => setSelectedSession(session)}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm truncate">{session.title}</div>
                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  {session.startTime} - {session.endTime}
                                </div>
                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                  <MapPin className="h-3 w-3" />
                                  {session.room}
                                </div>
                              </div>
                              {getStatusBadge(session.status)}
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Session Details Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={(open) => !open && setSelectedSession(null)}>
        <DialogContent className="max-w-2xl">
          {selectedSession && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <DialogTitle>{selectedSession.title}</DialogTitle>
                  {getStatusBadge(selectedSession.status)}
                </div>
                <DialogDescription>{selectedSession.description}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Track</Label>
                    <p className="font-medium">{selectedSession.track}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Room</Label>
                    <p className="font-medium">{selectedSession.room}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Date & Time</Label>
                    <p className="font-medium">
                      {new Date(selectedSession.date).toLocaleDateString()} | {selectedSession.startTime} -{" "}
                      {selectedSession.endTime}
                    </p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Speaker/Chair</Label>
                    <p className="font-medium">{selectedSession.speaker}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Capacity</Label>
                    <p className="font-medium">{selectedSession.capacity}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Registered</Label>
                    <p className="font-medium">{selectedSession.registered}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Checked In</Label>
                    <p className="font-medium">{selectedSession.checkedIn}</p>
                  </div>
                </div>
                {selectedSession.papers.length > 0 && (
                  <div>
                    <Label className="text-muted-foreground">Assigned Papers</Label>
                    <div className="mt-2 space-y-2">
                      {selectedSession.papers.map((paper, idx) => (
                        <div key={idx} className="flex items-center gap-2 p-2 rounded border">
                          <Presentation className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium text-sm">{paper.title}</p>
                            <p className="text-xs text-muted-foreground">{paper.presenter}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                {selectedSession.status === "upcoming" || selectedSession.status === "scheduled" ? (
                  <Button
                    onClick={() => {
                      handleStartSession(selectedSession.id)
                      setSelectedSession(null)
                    }}
                  >
                    <Play className="mr-2 h-4 w-4" />
                    Start Session
                  </Button>
                ) : selectedSession.status === "live" ? (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      handleEndSession(selectedSession.id)
                      setSelectedSession(null)
                    }}
                  >
                    <Square className="mr-2 h-4 w-4" />
                    End Session
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setSelectedSession(null)}>
                    Close
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

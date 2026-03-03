"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Clock, MapPin, Plus, Users } from "lucide-react"
import { format } from "date-fns"

interface Session {
  id: string
  name: string
  type: string
  room: string
  capacity: number
  startTime: string
  endTime: string
  conference: {
    id: string
    shortName: string
  }
  track: {
    id: string
    name: string
  } | null
  _count: {
    presentations: number
  }
}

interface Conference {
  id: string
  name: string
  shortName: string
  sessions?: Session[]
}

interface Submission {
  id: string
  title: string
  type: string
  status: string
  author: {
    firstName: string
    lastName: string
    email: string
  }
  conference: {
    id: string
    shortName: string
  }
  track: {
    id: string
    name: string
  } | null
}

interface SessionManagementProps {
  conferences: Conference[]
  sessions: Session[]
  unassignedSubmissions?: Submission[]
}

export function SessionManagement({ conferences, sessions, unassignedSubmissions = [] }: SessionManagementProps) {
  const { toast } = useToast()
  const [selectedConference, setSelectedConference] = useState<string>(
    conferences && conferences.length > 0 ? conferences[0].id : "",
  )
  const [newSession, setNewSession] = useState({
    name: "",
    room: "",
    date: "",
    startTime: "",
    endTime: "",
    chairName: "",
  })

  const currentSessions = sessions?.filter((s) => s.conference.id === selectedConference) || []

  const currentUnassigned = unassignedSubmissions.filter((sub) => sub.conference.id === selectedConference)

  const handleCreateSession = async () => {
    try {
      const response = await fetch("/api/admin/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conferenceId: selectedConference,
          ...newSession,
        }),
      })

      if (!response.ok) throw new Error("Failed to create session")

      toast({ title: "Session created", description: "New session has been added" })
      setNewSession({ name: "", room: "", date: "", startTime: "", endTime: "", chairName: "" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to create session", variant: "destructive" })
    }
  }

  if (!conferences || conferences.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Session Management</h1>
          <p className="text-muted-foreground">Manage conference sessions and presentation schedules</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No conferences available</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Session Management</h1>
          <p className="text-muted-foreground">Manage conference sessions and presentation schedules</p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={selectedConference} onValueChange={setSelectedConference}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select conference" />
            </SelectTrigger>
            <SelectContent>
              {conferences.map((conf) => (
                <SelectItem key={conf.id} value={conf.id}>
                  {conf.shortName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Session
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Session</DialogTitle>
                <DialogDescription>Add a new session to the conference schedule</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Session Name</Label>
                  <Input
                    value={newSession.name}
                    onChange={(e) => setNewSession({ ...newSession, name: e.target.value })}
                    placeholder="e.g., AI & Machine Learning Track"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Room</Label>
                    <Input
                      value={newSession.room}
                      onChange={(e) => setNewSession({ ...newSession, room: e.target.value })}
                      placeholder="e.g., Hall A"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Chair Name</Label>
                    <Input
                      value={newSession.chairName}
                      onChange={(e) => setNewSession({ ...newSession, chairName: e.target.value })}
                      placeholder="Session chair"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={newSession.date}
                    onChange={(e) => setNewSession({ ...newSession, date: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Input
                      type="time"
                      value={newSession.startTime}
                      onChange={(e) => setNewSession({ ...newSession, startTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Input
                      type="time"
                      value={newSession.endTime}
                      onChange={(e) => setNewSession({ ...newSession, endTime: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreateSession}>Create Session</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="sessions">
        <TabsList>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="unassigned">Unassigned ({currentUnassigned.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="space-y-4">
          {currentSessions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No sessions created yet</p>
              </CardContent>
            </Card>
          ) : (
            currentSessions.map((session) => (
              <Card key={session.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle>{session.name}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {session.type}
                        </Badge>
                        {session.track && (
                          <Badge variant="outline" className="text-xs">
                            {session.track.name}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="flex items-center gap-4 mt-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {format(new Date(session.startTime), "MMM d, yyyy")}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {format(new Date(session.startTime), "HH:mm")} - {format(new Date(session.endTime), "HH:mm")}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {session.room}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          Capacity: {session.capacity}
                        </span>
                      </CardDescription>
                    </div>
                    <Badge variant="outline">
                      {session._count.presentations}{" "}
                      {session._count.presentations === 1 ? "presentation" : "presentations"}
                    </Badge>
                  </div>
                </CardHeader>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="unassigned" className="space-y-4">
          {currentUnassigned.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <p className="text-muted-foreground">No unassigned submissions</p>
              </CardContent>
            </Card>
          ) : (
            currentUnassigned.map((submission) => (
              <Card key={submission.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <CardTitle className="text-lg">{submission.title}</CardTitle>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="secondary" className="text-xs">
                          {submission.type}
                        </Badge>
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                          {submission.status}
                        </Badge>
                        {submission.track && (
                          <Badge variant="outline" className="text-xs">
                            {submission.track.name}
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="mt-2">
                        <span className="font-medium">
                          {submission.author.firstName} {submission.author.lastName}
                        </span>
                        <span className="text-muted-foreground ml-1">({submission.author.email})</span>
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm">
                      Assign to Session
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

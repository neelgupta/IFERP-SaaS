"use client"

import { useState, useMemo, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDate, formatDateFull } from "@/lib/date-utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useConferences } from "@/hooks/use-conferences"

const demoSubmissions = [
  {
    id: "1",
    title: "Machine Learning Approaches for Climate Prediction",
    status: "UNDER_REVIEW",
    conference: { shortName: "ICML 2025" },
    revisionRequests: [{ deadline: new Date("2025-03-01") }],
  },
]

interface CalendarEvent {
  id: string
  title: string
  date: Date
  type: "deadline" | "conference" | "review" | "revision" | "notification"
  description?: string
  link?: string
}

// Icons as inline SVGs
const ChevronLeftIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
)

const ChevronRightIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
)

const ClockIcon = () => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" strokeWidth={2} />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2" />
  </svg>
)

const ExportIcon = () => (
  <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2z"
    />
    <path d="M14 4h6m0 0v6m0-6L10 14" stroke="currentColor" strokeWidth={2} />
  </svg>
)

const GoogleCalendarIcon = () => (
  <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none">
    <path
      d="M18 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2z"
      stroke="currentColor"
      strokeWidth={2}
    />
    <path d="M16 2v4M8 2v4M4 10h16" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    <path d="M8 14l2 2 4-4" stroke="#34A853" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const CheckIcon = () => (
  <svg className="h-4 w-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
)

const XIcon = () => (
  <svg className="h-4 w-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const SyncIcon = () => (
  <svg className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
)

// Date utility functions
function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

function eachDayOfInterval(start: Date, end: Date): Date[] {
  const days: Date[] = []
  const current = new Date(start)
  while (current <= end) {
    days.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }
  return days
}

function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  )
}

function isSameMonth(date1: Date, date2: Date): boolean {
  return date1.getFullYear() === date2.getFullYear() && date1.getMonth() === date2.getMonth()
}

function isToday(date: Date): boolean {
  return isSameDay(date, new Date())
}

function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

function subMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() - months, 1)
}

function formatMonthYear(date: Date): string {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ]
  return `${months[date.getMonth()]} ${date.getFullYear()}`
}

function getDayNumber(date: Date): string {
  return String(date.getDate())
}

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [filter, setFilter] = useState("all")
  const { conferences: rawConferences } = useConferences()
  const calendarConferences = useMemo(() => rawConferences.map((c) => ({
    id: c.id,
    name: c.name,
    shortName: c.acronym,
    startDate: c.startDate ? new Date(c.startDate) : null,
    endDate: c.endDate ? new Date(c.endDate) : null,
    submissionDeadline: c.submissionDeadline ? new Date(c.submissionDeadline) : null,
    reviewDeadline: c.reviewDeadline ? new Date(c.reviewDeadline) : null,
    cameraReadyDeadline: c.cameraReadyDeadline ? new Date(c.cameraReadyDeadline) : null,
    notificationDate: c.notificationDate ? new Date(c.notificationDate) : null,
    registrationDeadline: c.registrationDeadline ? new Date(c.registrationDeadline) : null,
  })), [rawConferences])
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)
  const [showSyncDialog, setShowSyncDialog] = useState(false)
  const [syncedEvents, setSyncedEvents] = useState<Set<string>>(new Set())
  const [selectedEventsToSync, setSelectedEventsToSync] = useState<Set<string>>(new Set())
  const [syncProgress, setSyncProgress] = useState(0)
  const [currentSyncingEvent, setCurrentSyncingEvent] = useState<string | null>(null)
  const [syncResults, setSyncResults] = useState<
    { id: string; title: string; status: "success" | "skipped" | "pending" }[]
  >([])

  useEffect(() => {
    const stored = localStorage.getItem("syncedGoogleCalendarEvents")
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setSyncedEvents(new Set(parsed))
      } catch (e) {
        console.error("Failed to parse synced events from localStorage")
      }
    }
  }, [])

  const saveSyncedEvents = (events: Set<string>) => {
    localStorage.setItem("syncedGoogleCalendarEvents", JSON.stringify([...events]))
    setSyncedEvents(events)
  }

  const events = useMemo(() => {
    const allEvents: CalendarEvent[] = []

    calendarConferences.forEach((conf) => {
      if (conf.startDate) {
        allEvents.push({
          id: `conf-start-${conf.id}`,
          title: `${conf.shortName} Starts`,
          date: new Date(conf.startDate),
          type: "conference",
          description: conf.name,
        })
      }
      if (conf.endDate) {
        allEvents.push({
          id: `conf-end-${conf.id}`,
          title: `${conf.shortName} Ends`,
          date: new Date(conf.endDate),
          type: "conference",
          description: conf.name,
        })
      }
      if (conf.submissionDeadline) {
        allEvents.push({
          id: `sub-deadline-${conf.id}`,
          title: `Submission Deadline`,
          date: new Date(conf.submissionDeadline),
          type: "deadline",
          description: conf.shortName,
        })
      }
      if (conf.reviewDeadline) {
        allEvents.push({
          id: `review-deadline-${conf.id}`,
          title: `Review Deadline`,
          date: new Date(conf.reviewDeadline),
          type: "deadline",
          description: conf.shortName,
        })
      }
      if (conf.cameraReadyDeadline) {
        allEvents.push({
          id: `camera-deadline-${conf.id}`,
          title: `Camera-Ready Deadline`,
          date: new Date(conf.cameraReadyDeadline),
          type: "deadline",
          description: conf.shortName,
        })
      }
      if (conf.notificationDate) {
        allEvents.push({
          id: `notification-${conf.id}`,
          title: `Notification Date`,
          date: new Date(conf.notificationDate),
          type: "notification",
          description: conf.shortName,
        })
      }
      if (conf.registrationDeadline) {
        allEvents.push({
          id: `reg-deadline-${conf.id}`,
          title: `Registration Deadline`,
          date: new Date(conf.registrationDeadline),
          type: "deadline",
          description: conf.shortName,
        })
      }
    })

    demoSubmissions.forEach((sub) => {
      sub.revisionRequests.forEach((rev, idx) => {
        if (rev.deadline) {
          allEvents.push({
            id: `revision-${sub.id}-${idx}`,
            title: `Revision Due`,
            date: new Date(rev.deadline),
            type: "revision",
            description: sub.title,
            link: `/submissions/${sub.id}`,
          })
        }
      })
    })

    return allEvents
  }, [])

  const filteredEvents = useMemo(() => {
    if (filter === "all") return events
    return events.filter((e) => e.type === filter)
  }, [events, filter])

  const getEventsForDate = (date: Date) => {
    return filteredEvents.filter((event) => isSameDay(event.date, date))
  }

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarDays = eachDayOfInterval(monthStart, monthEnd)
  const startDayOfWeek = monthStart.getDay()
  const paddedDays = Array(startDayOfWeek).fill(null)

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : []

  const upcomingEvents = filteredEvents
    .filter((e) => e.date >= new Date() && e.date <= new Date(Date.now() + 14 * 24 * 60 * 60 * 1000))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 5)

  const getEventColor = (type: string) => {
    switch (type) {
      case "deadline":
        return "bg-red-500"
      case "conference":
        return "bg-blue-500"
      case "review":
        return "bg-yellow-500"
      case "revision":
        return "bg-orange-500"
      case "notification":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  const getEventBadgeVariant = (type: string) => {
    switch (type) {
      case "deadline":
        return "destructive" as const
      case "conference":
        return "default" as const
      case "review":
        return "secondary" as const
      default:
        return "outline" as const
    }
  }

  const generateGoogleCalendarUrl = (event: CalendarEvent) => {
    const startDate = event.date
    const endDate = new Date(startDate)
    endDate.setHours(endDate.getHours() + 1) // 1 hour duration by default

    const formatGoogleDate = (date: Date) => {
      return date.toISOString().replace(/-|:|\.\d\d\d/g, "")
    }

    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: `${formatGoogleDate(startDate)}/${formatGoogleDate(endDate)}`,
      details: event.description || "",
      sf: "true",
      output: "xml",
    })

    return `https://calendar.google.com/calendar/render?${params.toString()}`
  }

  const openSyncDialog = () => {
    const unsynced = new Set(filteredEvents.filter((event) => !syncedEvents.has(event.id)).map((event) => event.id))
    setSelectedEventsToSync(unsynced)
    setSyncProgress(0)
    setCurrentSyncingEvent(null)
    setSyncResults([])
    setShowSyncDialog(true)
  }

  const toggleEventSelection = (eventId: string) => {
    const newSelected = new Set(selectedEventsToSync)
    if (newSelected.has(eventId)) {
      newSelected.delete(eventId)
    } else {
      newSelected.add(eventId)
    }
    setSelectedEventsToSync(newSelected)
  }

  const selectAllUnsynced = () => {
    const unsynced = new Set(filteredEvents.filter((event) => !syncedEvents.has(event.id)).map((event) => event.id))
    setSelectedEventsToSync(unsynced)
  }

  const deselectAll = () => {
    setSelectedEventsToSync(new Set())
  }

  const syncSelectedEvents = async () => {
    const eventsToSync = filteredEvents.filter((event) => selectedEventsToSync.has(event.id))

    if (eventsToSync.length === 0) {
      setSyncMessage("No events selected to sync")
      setShowSyncDialog(false)
      return
    }

    setIsSyncing(true)
    setSyncProgress(0)

    const results = eventsToSync.map((event) => ({
      id: event.id,
      title: event.title,
      status: syncedEvents.has(event.id) ? ("skipped" as const) : ("pending" as const),
    }))
    setSyncResults(results)

    const newSyncedEvents = new Set(syncedEvents)
    let syncedCount = 0

    for (let i = 0; i < eventsToSync.length; i++) {
      const event = eventsToSync[i]
      setCurrentSyncingEvent(event.id)

      if (syncedEvents.has(event.id)) {
        setSyncResults((prev) => prev.map((r) => (r.id === event.id ? { ...r, status: "skipped" as const } : r)))
        setSyncProgress(((i + 1) / eventsToSync.length) * 100)
        continue
      }

      const url = generateGoogleCalendarUrl(event)
      window.open(url, "_blank")

      newSyncedEvents.add(event.id)
      syncedCount++

      setSyncResults((prev) => prev.map((r) => (r.id === event.id ? { ...r, status: "success" as const } : r)))

      setSyncProgress(((i + 1) / eventsToSync.length) * 100)

      if (i < eventsToSync.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500))
      }
    }

    saveSyncedEvents(newSyncedEvents)

    setCurrentSyncingEvent(null)
    setIsSyncing(false)
    setSyncMessage(`Successfully synced ${syncedCount} event(s) to Google Calendar`)

    setTimeout(() => {
      setShowSyncDialog(false)
    }, 2000)
  }

  const clearSyncHistory = () => {
    localStorage.removeItem("syncedGoogleCalendarEvents")
    setSyncedEvents(new Set())
    setSyncMessage("Sync history cleared. All events can be synced again.")
  }

  const syncEventToGoogleCalendar = (event: CalendarEvent) => {
    const url = generateGoogleCalendarUrl(event)
    window.open(url, "_blank")
    const newSyncedEvents = new Set(syncedEvents)
    newSyncedEvents.add(event.id)
    saveSyncedEvents(newSyncedEvents)
  }

  const unsyncedCount = useMemo(() => {
    return filteredEvents.filter((event) => !syncedEvents.has(event.id)).length
  }, [filteredEvents, syncedEvents])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground text-sm sm:text-base">View important dates and deadlines</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter events" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Events</SelectItem>
              <SelectItem value="deadline">Deadlines</SelectItem>
              <SelectItem value="conference">Conference Dates</SelectItem>
              <SelectItem value="review">Review Due</SelectItem>
              <SelectItem value="revision">Revisions Due</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="w-full sm:w-auto bg-transparent"
            onClick={openSyncDialog}
            disabled={isSyncing}
          >
            <GoogleCalendarIcon />
            Sync to Google
            {unsyncedCount > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {unsyncedCount} new
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {syncMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{syncMessage}</span>
          <button onClick={() => setSyncMessage(null)} className="text-green-600 hover:text-green-800">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <Dialog open={showSyncDialog} onOpenChange={setShowSyncDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Sync Events to Google Calendar</DialogTitle>
            <DialogDescription>
              Select events to sync. Already synced events are marked and will be skipped to avoid duplicates.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-muted-foreground">
                {selectedEventsToSync.size} of {filteredEvents.length} events selected
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={selectAllUnsynced}>
                  Select Unsynced
                </Button>
                <Button variant="outline" size="sm" onClick={deselectAll}>
                  Deselect All
                </Button>
                <Button variant="ghost" size="sm" onClick={clearSyncHistory} className="text-muted-foreground">
                  Clear History
                </Button>
              </div>
            </div>

            {isSyncing && (
              <div className="mb-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Syncing events...</span>
                  <span>{Math.round(syncProgress)}%</span>
                </div>
                <Progress value={syncProgress} className="h-2" />
              </div>
            )}

            <ScrollArea className="h-[300px] rounded-md border p-4">
              <div className="space-y-3">
                {filteredEvents.map((event) => {
                  const isSynced = syncedEvents.has(event.id)
                  const isSelected = selectedEventsToSync.has(event.id)
                  const syncResult = syncResults.find((r) => r.id === event.id)
                  const isCurrentlySyncing = currentSyncingEvent === event.id

                  return (
                    <div
                      key={event.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border ${
                        isSynced ? "bg-muted/50" : "bg-background"
                      } ${isCurrentlySyncing ? "ring-2 ring-primary" : ""}`}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleEventSelection(event.id)}
                        disabled={isSyncing}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{event.title}</span>
                          {isSynced && !syncResult && (
                            <Badge variant="secondary" className="text-xs">
                              Already synced
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">{formatDateFull(event.date)}</div>
                      </div>
                      <Badge variant={getEventBadgeVariant(event.type)} className="shrink-0">
                        {event.type}
                      </Badge>
                      {syncResult && (
                        <div className="shrink-0">
                          {syncResult.status === "success" && <CheckIcon />}
                          {syncResult.status === "skipped" && (
                            <span className="text-xs text-muted-foreground">Skipped</span>
                          )}
                          {syncResult.status === "pending" && isCurrentlySyncing && <SyncIcon />}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSyncDialog(false)} disabled={isSyncing}>
              Cancel
            </Button>
            <Button onClick={syncSelectedEvents} disabled={isSyncing || selectedEventsToSync.size === 0}>
              {isSyncing ? (
                <>
                  <SyncIcon />
                  <span className="ml-2">Syncing...</span>
                </>
              ) : (
                <>
                  <GoogleCalendarIcon />
                  Sync {selectedEventsToSync.size} Event{selectedEventsToSync.size !== 1 ? "s" : ""}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg sm:text-xl">{formatMonthYear(currentMonth)}</CardTitle>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeftIcon />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date())}>
                Today
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRightIcon />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="grid grid-cols-7 mb-2 min-w-[320px]">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="text-center text-xs sm:text-sm font-medium text-muted-foreground py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 min-w-[320px]">
              {paddedDays.map((_, i) => (
                <div key={`pad-${i}`} className="h-16 sm:h-24" />
              ))}
              {calendarDays.map((day) => {
                const dayEvents = getEventsForDate(day)
                const isSelected = selectedDate && isSameDay(day, selectedDate)

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className={`h-16 sm:h-24 p-1 rounded-lg border text-left transition-colors ${
                      isSelected ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted"
                    } ${!isSameMonth(day, currentMonth) ? "opacity-50" : ""}`}
                  >
                    <div
                      className={`text-xs sm:text-sm font-medium mb-1 w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center rounded-full ${
                        isToday(day) ? "bg-primary text-primary-foreground" : ""
                      }`}
                    >
                      {getDayNumber(day)}
                    </div>
                    <div className="space-y-0.5 overflow-hidden hidden sm:block">
                      {dayEvents.slice(0, 2).map((event) => (
                        <div
                          key={event.id}
                          className={`text-xs truncate px-1 py-0.5 rounded text-white ${getEventColor(event.type)}`}
                        >
                          {event.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-xs text-muted-foreground px-1">+{dayEvents.length - 2} more</div>
                      )}
                    </div>
                    <div className="flex gap-0.5 sm:hidden">
                      {dayEvents.slice(0, 3).map((event) => (
                        <div key={event.id} className={`w-1.5 h-1.5 rounded-full ${getEventColor(event.type)}`} />
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ClockIcon />
                Upcoming
              </CardTitle>
              <CardDescription>Next 14 days</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No upcoming events</p>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((event) => (
                    <div key={event.id} className="flex items-start gap-3 group">
                      <div className={`w-2 h-2 mt-2 rounded-full ${getEventColor(event.type)}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{event.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{event.description}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(event.date)}</p>
                      </div>
                      <button
                        onClick={() => syncEventToGoogleCalendar(event)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded"
                        title="Add to Google Calendar"
                      >
                        <svg
                          className="h-4 w-4 text-muted-foreground"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {selectedDate && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{formatDateFull(selectedDate)}</CardTitle>
                <CardDescription>{selectedDateEvents.length} event(s)</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedDateEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No events on this date</p>
                ) : (
                  <div className="space-y-3">
                    {selectedDateEvents.map((event) => (
                      <div key={event.id} className="p-3 rounded-lg border">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <Badge variant={getEventBadgeVariant(event.type)}>{event.type}</Badge>
                          <button
                            onClick={() => syncEventToGoogleCalendar(event)}
                            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                          >
                            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add to Calendar
                          </button>
                        </div>
                        <p className="font-medium">{event.title}</p>
                        {event.description && <p className="text-sm text-muted-foreground">{event.description}</p>}
                        {event.link && (
                          <Button variant="link" size="sm" className="p-0 h-auto mt-1" asChild>
                            <a href={event.link}>View Details</a>
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Legend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span>Deadlines</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span>Conference Dates</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span>Review Due</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span>Revision Due</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span>Notification Date</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

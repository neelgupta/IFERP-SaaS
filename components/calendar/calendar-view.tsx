"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight, Clock, ExternalLink } from "lucide-react"
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
} from "date-fns"
import { formatDate, formatDateFull } from "@/lib/date-utils"

interface Conference {
  id: string
  name: string
  shortName: string
  startDate: Date | null
  endDate: Date | null
  submissionDeadline: Date | null
  reviewDeadline: Date | null
  cameraReadyDeadline: Date | null
  notificationDate: Date | null
  registrationDeadline: Date | null
}

interface Submission {
  id: string
  title: string
  status: string
  conference: { shortName: string }
  revisionRequests: Array<{ deadline: Date | null }>
}

interface Review {
  id: string
  deadline: Date | null
  submission: { title: string }
}

interface CalendarEvent {
  id: string
  title: string
  date: Date
  type: "deadline" | "conference" | "review" | "revision" | "notification"
  description?: string
  link?: string
}

interface CalendarViewProps {
  conferences: Conference[]
  submissions: Submission[]
  reviews: Review[]
}

export function CalendarView({ conferences, submissions, reviews }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [filter, setFilter] = useState<string>("all")

  // Build events from all sources
  const events = useMemo(() => {
    const allEvents: CalendarEvent[] = []

    // Conference dates and deadlines
    conferences.forEach((conf) => {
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

    // Revision deadlines
    submissions.forEach((sub) => {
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

    // Review deadlines
    reviews.forEach((review) => {
      if (review.deadline) {
        allEvents.push({
          id: `review-${review.id}`,
          title: `Review Due`,
          date: new Date(review.deadline),
          type: "review",
          description: review.submission.title,
          link: `/reviewer/assignments/${review.id}`,
        })
      }
    })

    return allEvents
  }, [conferences, submissions, reviews])

  // Filter events
  const filteredEvents = useMemo(() => {
    if (filter === "all") return events
    return events.filter((e) => e.type === filter)
  }, [events, filter])

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    return filteredEvents.filter((event) => isSameDay(event.date, date))
  }

  // Calendar days
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Pad start of month to Sunday
  const startDayOfWeek = monthStart.getDay()
  const paddedDays = Array(startDayOfWeek).fill(null)

  // Selected date events
  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : []

  // Upcoming events (next 14 days)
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

  // Helper functions for calendar display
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendar</h1>
          <p className="text-muted-foreground">View important dates and deadlines</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[180px]">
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
          <Button variant="outline" onClick={() => window.open("/api/calendar/export", "_blank")}>
            <ExternalLink className="h-4 w-4 mr-2" />
            Export to Google Calendar
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Calendar Grid */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>{formatMonthYear(currentMonth)}</CardTitle>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date())}>
                Today
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Day headers */}
            <div className="grid grid-cols-7 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {paddedDays.map((_, i) => (
                <div key={`pad-${i}`} className="h-24" />
              ))}
              {calendarDays.map((day) => {
                const dayEvents = getEventsForDate(day)
                const isSelected = selectedDate && isSameDay(day, selectedDate)

                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className={`h-24 p-1 rounded-lg border text-left transition-colors ${
                      isSelected ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted"
                    } ${!isSameMonth(day, currentMonth) ? "opacity-50" : ""}`}
                  >
                    <div
                      className={`text-sm font-medium mb-1 w-7 h-7 flex items-center justify-center rounded-full ${
                        isToday(day) ? "bg-primary text-primary-foreground" : ""
                      }`}
                    >
                      {getDayNumber(day)}
                    </div>
                    <div className="space-y-0.5 overflow-hidden">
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
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Upcoming Events */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5" />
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
                    <div key={event.id} className="flex items-start gap-3">
                      <div className={`w-2 h-2 mt-2 rounded-full ${getEventColor(event.type)}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{event.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{event.description}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(event.date)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Selected Date Events */}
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
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant={getEventBadgeVariant(event.type)}>{event.type}</Badge>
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

          {/* Legend */}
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

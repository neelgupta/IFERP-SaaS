"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UpgradeModal } from "@/components/campus-partner/upgrade-modal"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface BenefitUsage {
  benefitType: string
  allocated: number
  used: number
  remaining: number
}

export default function EventsPage() {
  const [benefits, setBenefits] = useState<BenefitUsage[]>([])
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [loading, setLoading] = useState(true)

  // Form state
  const [eventTitle, setEventTitle] = useState("")
  const [eventDescription, setEventDescription] = useState("")
  const [eventType, setEventType] = useState("")
  const [eventDate, setEventDate] = useState("")
  const [useBenefit, setUseBenefit] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Mock data - replace with actual fetch
  const currentPlan: "SPARK" | "RISE" | "EXCEL" | "GLOBAL" = "EXCEL"
  const pricingZone: "ZONE_1" | "ZONE_2" | "ZONE_3" = "ZONE_1"

  const events = [
    {
      id: "1",
      title: "Faculty Orientation Session",
      date: "Feb 10, 2025",
      time: "10:00 AM - 12:00 PM",
      type: "Workshop",
      attendees: 15,
      status: "Upcoming",
      benefitUsed: true,
    },
    {
      id: "2",
      title: "Student Paper Presentation",
      date: "Feb 15, 2025",
      time: "2:00 PM - 5:00 PM",
      type: "Presentation",
      attendees: 45,
      status: "Upcoming",
      benefitUsed: false,
    },
    {
      id: "3",
      title: "Partnership Review Meeting",
      date: "Feb 20, 2025",
      time: "3:00 PM - 4:00 PM",
      type: "Meeting",
      attendees: 8,
      status: "Upcoming",
      benefitUsed: true,
    },
  ]

  const pastEvents = [
    {
      id: "1",
      title: "Welcome Session",
      date: "Jan 5, 2025",
      attendees: 25,
      status: "Completed",
      benefitUsed: true,
    },
  ]

  useEffect(() => {
    fetchBenefits()
  }, [])

  async function fetchBenefits() {
    try {
      const res = await fetch("/api/campus-partner/benefits/usage")
      if (res.ok) {
        const data = await res.json()
        setBenefits(data.benefits || [])
      }
    } catch (error) {
      console.error("Failed to fetch benefits:", error)
    } finally {
      setLoading(false)
    }
  }

  const academicEventsBenefit = benefits.find((b) => b.benefitType === "ACADEMIC_EVENTS")
  const canCreateEvent = academicEventsBenefit && academicEventsBenefit.remaining > 0

  function handleCreateClick() {
    if (!canCreateEvent) {
      setShowUpgradeModal(true)
    } else {
      setShowCreateModal(true)
    }
  }

  async function handleCreateEvent() {
    if (!eventTitle || !eventType || !eventDate) {
      setError("Please fill in all required fields")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      // Consume benefit if selected
      if (useBenefit && canCreateEvent) {
        await fetch("/api/campus-partner/benefits/consume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            benefitType: "ACADEMIC_EVENTS",
            quantity: 1,
            description: `Academic event: ${eventTitle}`,
          }),
        })
      }

      // Create the event (mock for now)
      // await fetch("/api/campus-partner/events", { ... })

      setShowCreateModal(false)
      resetForm()
      fetchBenefits() // Refresh benefits
    } catch (err) {
      setError("Failed to create event")
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setEventTitle("")
    setEventDescription("")
    setEventType("")
    setEventDate("")
    setUseBenefit(true)
    setError(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Events</h1>
          <p className="text-muted-foreground mt-1">Manage campus partner events and activities</p>
        </div>
        <Button onClick={handleCreateClick}>
          <Icons.calendar className="mr-2 h-4 w-4" />
          Create Event
          {academicEventsBenefit && (
            <Badge variant="secondary" className="ml-2">
              {academicEventsBenefit.remaining} left
            </Badge>
          )}
        </Button>
      </div>

      {/* Benefit Status Card */}
      {academicEventsBenefit && (
        <Card className={canCreateEvent ? "border-green-200 bg-green-50" : "border-orange-200 bg-orange-50"}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${canCreateEvent ? "bg-green-100" : "bg-orange-100"}`}>
                  <Icons.calendar className={`h-5 w-5 ${canCreateEvent ? "text-green-600" : "text-orange-600"}`} />
                </div>
                <div>
                  <p className="font-medium">Academic Events Benefits</p>
                  <p className="text-sm text-muted-foreground">
                    {academicEventsBenefit.remaining} of {academicEventsBenefit.allocated} events remaining this year
                  </p>
                </div>
              </div>
              {!canCreateEvent && (
                <Button variant="outline" size="sm" onClick={() => setShowUpgradeModal(true)}>
                  Upgrade for More
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming Events</TabsTrigger>
          <TabsTrigger value="past">Past Events</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {events.map((event) => (
            <Card key={event.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle>{event.title}</CardTitle>
                      <Badge variant="outline">{event.type}</Badge>
                      {event.benefitUsed && (
                        <Badge variant="secondary" className="text-xs">
                          <Icons.sparkles className="h-3 w-3 mr-1" />
                          Benefit Used
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Icons.calendar className="h-4 w-4" />
                        {event.date}
                      </div>
                      <div className="flex items-center gap-1">
                        <Icons.history className="h-4 w-4" />
                        {event.time}
                      </div>
                      <div className="flex items-center gap-1">
                        <Icons.users className="h-4 w-4" />
                        {event.attendees} attendees
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="past">
          <Card>
            <CardHeader>
              <CardTitle>Past Events</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pastEvents.map((event) => (
                <div key={event.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="rounded-lg bg-muted p-2">
                      <Icons.calendar className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{event.title}</p>
                        {event.benefitUsed && (
                          <Badge variant="secondary" className="text-xs">
                            <Icons.sparkles className="h-3 w-3 mr-1" />
                            Benefit
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{event.date}</p>
                      <p className="text-xs text-muted-foreground">{event.attendees} attendees</p>
                    </div>
                  </div>
                  <Badge variant="secondary">{event.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Event Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Academic Event</DialogTitle>
            <DialogDescription>Create a new event using your campus partner benefits</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <Icons.alertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div>
              <Label htmlFor="eventTitle">Event Title *</Label>
              <Input
                id="eventTitle"
                placeholder="Enter event title"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="eventDescription">Description</Label>
              <Textarea
                id="eventDescription"
                placeholder="Event description"
                rows={3}
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label>Event Type *</Label>
                <Select value={eventType} onValueChange={setEventType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="workshop">Workshop</SelectItem>
                    <SelectItem value="seminar">Seminar</SelectItem>
                    <SelectItem value="webinar">Webinar</SelectItem>
                    <SelectItem value="conference">Conference</SelectItem>
                    <SelectItem value="presentation">Presentation</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="eventDate">Date *</Label>
                <Input id="eventDate" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
              </div>
            </div>

            {/* Use Benefit Checkbox */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="useEventBenefit"
                checked={useBenefit}
                onChange={(e) => setUseBenefit(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="useEventBenefit" className="text-sm font-normal cursor-pointer">
                Use academic event benefit
                {academicEventsBenefit && (
                  <span className="text-green-600 ml-1">({academicEventsBenefit.remaining} remaining)</span>
                )}
              </Label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateEvent} disabled={submitting}>
                {submitting ? (
                  <>
                    <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Icons.calendar className="mr-2 h-4 w-4" />
                    Create Event
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={currentPlan}
        pricingZone={pricingZone}
      />
    </div>
  )
}

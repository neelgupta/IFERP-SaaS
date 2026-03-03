"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"
import { format } from "date-fns"
import Link from "next/link"

interface Event {
  id: string
  title: string
  date: string
  endDate?: string
  format: "virtual" | "online" | "hybrid" | "in-person"
  status: "registration-open" | "upcoming" | "early-bird"
}

interface UpcomingEventsProps {
  events: Event[]
}

const statusLabels = {
  "registration-open": "Registration Open",
  upcoming: "Upcoming",
  "early-bird": "Early Bird",
}

const statusVariants = {
  "registration-open": "default" as const,
  upcoming: "secondary" as const,
  "early-bird": "destructive" as const,
}

export function UpcomingEvents({ events }: UpcomingEventsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming Events</CardTitle>
        <p className="text-sm text-muted-foreground">Conferences and workshops</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {events.map((event) => (
          <div key={event.id} className="space-y-2">
            <div>
              <h4 className="font-semibold text-sm">{event.title}</h4>
              <p className="text-sm text-muted-foreground">
                {event.endDate
                  ? `${format(new Date(event.date), "MMM d")}-${format(new Date(event.endDate), "d, yyyy")}`
                  : format(new Date(event.date), "MMM d, yyyy")}
              </p>
              <p className="text-xs text-muted-foreground capitalize">{event.format}</p>
            </div>
            <Badge variant={statusVariants[event.status]}>{statusLabels[event.status]}</Badge>
          </div>
        ))}
        <Button asChild variant="outline" className="w-full mt-4 bg-transparent">
          <Link href="/campus-partner/events">
            View All Events
            <Icons.arrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

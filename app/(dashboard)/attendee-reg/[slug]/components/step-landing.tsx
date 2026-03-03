"use client"

import { Users, Calendar, MapPin, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ConferenceData } from "../types"

interface StepLandingProps {
  conference: ConferenceData
  onBegin: () => void
}

export function StepLanding({ conference, onBegin }: StepLandingProps) {
  const formatDateRange = () => {
    const start = new Date(conference.startDate)
    const end = new Date(conference.endDate)
    const opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" }
    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return `${start.toLocaleDateString("en-US", { month: "long", day: "numeric" })}-${end.getDate()}, ${end.getFullYear()}`
    }
    return `${start.toLocaleDateString("en-US", opts)} - ${end.toLocaleDateString("en-US", opts)}`
  }

  const location = [conference.city, conference.country].filter(Boolean).join(", ")

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-background px-6 py-4">
        <h1 className="text-lg font-bold text-foreground">{conference.name}</h1>
        <p className="text-sm text-muted-foreground">{conference.shortDescription || conference.description}</p>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full text-center space-y-8">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary">
            <Users className="h-10 w-10 text-muted-foreground" />
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight text-foreground text-balance">
              {conference.name}
            </h2>
            {conference.description && (
              <p className="text-muted-foreground text-balance">
                {conference.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formatDateRange()}
            </span>
            {location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {location}
              </span>
            )}
          </div>

          <div className="mx-auto max-w-sm rounded-xl border border-border bg-card p-5">
            <p className="font-semibold text-card-foreground mb-3">Registration includes:</p>
            <ul className="text-sm text-muted-foreground space-y-2 text-left">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground flex-shrink-0" />
                Access to all conference sessions and keynotes
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground flex-shrink-0" />
                Conference materials and certificate
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground flex-shrink-0" />
                Networking opportunities with researchers
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground flex-shrink-0" />
                Optional Scopus-indexed publication
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <Button
              size="lg"
              onClick={onBegin}
              className="gap-2 px-8"
            >
              Begin Registration
              <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="text-xs text-muted-foreground">Takes about 3 minutes to complete</p>
          </div>
        </div>
      </main>
    </div>
  )
}

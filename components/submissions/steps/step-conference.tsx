"use client"

import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { SubmissionData } from "../submission-wizard"
import { Calendar } from "lucide-react"
import { formatDate } from "@/lib/date-utils"

interface Conference {
  id: string
  name: string
  shortName: string
  submissionDeadline: Date | null
  tracks: { id: string; name: string; description: string | null }[]
}

interface StepConferenceProps {
  conferences: Conference[]
  data: SubmissionData
  updateData: (updates: Partial<SubmissionData>) => void
}

const submissionTypes = [
  { value: "ABSTRACT", label: "Abstract Only", description: "Submit abstract for initial review" },
  { value: "FULL_PAPER", label: "Full Paper", description: "Submit complete manuscript" },
]

export function StepConference({ conferences, data, updateData }: StepConferenceProps) {
  const selectedConference = conferences.find((c) => c.id === data.conferenceId)

  return (
    <div className="space-y-6">
      {/* Conference Selection */}
      <div className="space-y-3">
        <Label>Select Conference</Label>
        <div className="grid gap-4">
          {conferences.map((conference) => (
            <Card
              key={conference.id}
              className={`cursor-pointer transition-colors ${
                data.conferenceId === conference.id ? "border-primary ring-1 ring-primary" : "hover:border-primary/50"
              }`}
              onClick={() => updateData({ conferenceId: conference.id, trackId: "" })}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 className="font-semibold">{conference.name}</h3>
                    <Badge variant="secondary">{conference.shortName}</Badge>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {conference.submissionDeadline && <span>Due: {formatDate(conference.submissionDeadline)}</span>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {conferences.length === 0 && (
          <p className="text-sm text-muted-foreground">No conferences are currently accepting submissions.</p>
        )}
      </div>

      {/* Track Selection */}
      {selectedConference && selectedConference.tracks.length > 0 && (
        <div className="space-y-3">
          <Label htmlFor="track">Select Track</Label>
          <Select value={data.trackId} onValueChange={(value) => updateData({ trackId: value })}>
            <SelectTrigger id="track">
              <SelectValue placeholder="Choose a track" />
            </SelectTrigger>
            <SelectContent>
              {selectedConference.tracks.map((track) => (
                <SelectItem key={track.id} value={track.id}>
                  <div>
                    <div className="font-medium">{track.name}</div>
                    {track.description && <div className="text-xs text-muted-foreground">{track.description}</div>}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Submission Type */}
      <div className="space-y-3">
        <Label>Submission Type</Label>
        <RadioGroup
          value={data.type}
          onValueChange={(value) => updateData({ type: value as SubmissionData["type"] })}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {submissionTypes.map((type) => (
            <Label
              key={type.value}
              className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                data.type === type.value ? "border-primary bg-primary/5" : "hover:border-primary/50"
              }`}
            >
              <RadioGroupItem value={type.value} className="mt-0.5" />
              <div>
                <div className="font-medium">{type.label}</div>
                <div className="text-sm text-muted-foreground">{type.description}</div>
              </div>
            </Label>
          ))}
        </RadioGroup>
      </div>
    </div>
  )
}

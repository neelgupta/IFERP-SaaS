"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ClipboardList, Calendar, AlertTriangle, X, Save, Check } from "lucide-react"
import { useState } from "react"

const expertiseAreas = [
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Natural Language Processing",
  "Computer Vision",
  "Data Mining",
  "Information Retrieval",
  "Human-Computer Interaction",
  "Software Engineering",
  "Cybersecurity",
  "Distributed Systems",
  "Database Systems",
  "Networks",
  "Algorithms",
  "Theory of Computation",
]

interface ReviewerProfileSectionProps {
  onSave: () => void
  isLoading: boolean
  saveSuccess: boolean
}

export function ReviewerProfileSection({ onSave, isLoading, saveSuccess }: ReviewerProfileSectionProps) {
  const [formData, setFormData] = useState({
    expertiseAreas: ["Machine Learning", "Natural Language Processing"] as string[],
    maxAssignments: "5",
    availabilityStatus: "available",
    reviewPreferences: "",
    conflictOfInterest: "",
    preferredTopics: "",
    unavailableDates: "",
  })

  const [newExpertise, setNewExpertise] = useState("")

  const handleAddExpertise = (area: string) => {
    if (area && !formData.expertiseAreas.includes(area)) {
      setFormData({ ...formData, expertiseAreas: [...formData.expertiseAreas, area] })
    }
    setNewExpertise("")
  }

  const handleRemoveExpertise = (area: string) => {
    setFormData({ ...formData, expertiseAreas: formData.expertiseAreas.filter((e) => e !== area) })
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <ClipboardList className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Reviewer Profile</h3>
      </div>

      <div className="space-y-6">
        {/* Expertise Areas */}
        <div className="space-y-3">
          <Label>Areas of Expertise</Label>
          <div className="flex flex-wrap gap-2 mb-2">
            {formData.expertiseAreas.map((area) => (
              <Badge key={area} variant="secondary" className="px-3 py-1">
                {area}
                <button onClick={() => handleRemoveExpertise(area)} className="ml-2 hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Select value={newExpertise} onValueChange={handleAddExpertise}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Add expertise area..." />
              </SelectTrigger>
              <SelectContent>
                {expertiseAreas
                  .filter((area) => !formData.expertiseAreas.includes(area))
                  .map((area) => (
                    <SelectItem key={area} value={area}>
                      {area}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Select areas where you have expertise to review papers</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Availability Status */}
          <div className="space-y-2">
            <Label htmlFor="availabilityStatus">Availability Status</Label>
            <Select
              value={formData.availabilityStatus}
              onValueChange={(value) => setFormData({ ...formData, availabilityStatus: value })}
            >
              <SelectTrigger id="availabilityStatus">
                <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available for Reviews</SelectItem>
                <SelectItem value="limited">Limited Availability</SelectItem>
                <SelectItem value="unavailable">Currently Unavailable</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Max Assignments */}
          <div className="space-y-2">
            <Label htmlFor="maxAssignments">Maximum Concurrent Assignments</Label>
            <Select
              value={formData.maxAssignments}
              onValueChange={(value) => setFormData({ ...formData, maxAssignments: value })}
            >
              <SelectTrigger id="maxAssignments">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} paper{num > 1 ? "s" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Review Preferences */}
        <div className="space-y-2">
          <Label htmlFor="reviewPreferences">Review Preferences</Label>
          <Textarea
            id="reviewPreferences"
            value={formData.reviewPreferences}
            onChange={(e) => setFormData({ ...formData, reviewPreferences: e.target.value })}
            placeholder="Describe your preferences for paper assignments (e.g., preferred paper length, methodology types, etc.)"
            rows={3}
          />
        </div>

        {/* Conflict of Interest */}
        <div className="space-y-2">
          <Label htmlFor="conflictOfInterest" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            Conflict of Interest Declaration
          </Label>
          <Textarea
            id="conflictOfInterest"
            value={formData.conflictOfInterest}
            onChange={(e) => setFormData({ ...formData, conflictOfInterest: e.target.value })}
            placeholder="List any institutions, companies, or individuals you have conflicts with..."
            rows={3}
          />
          <p className="text-xs text-muted-foreground">
            Papers from these entities will not be assigned to you for review
          </p>
        </div>

        {/* Unavailable Dates */}
        <div className="space-y-2">
          <Label htmlFor="unavailableDates">Unavailable Dates</Label>
          <Input
            id="unavailableDates"
            value={formData.unavailableDates}
            onChange={(e) => setFormData({ ...formData, unavailableDates: e.target.value })}
            placeholder="e.g., Dec 20-Jan 5 (Holiday), Feb 15-20 (Conference)"
          />
          <p className="text-xs text-muted-foreground">Dates when you cannot accept review assignments</p>
        </div>

        {/* Info Box */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Reviewer Guidelines</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Complete reviews within the assigned deadline</li>
            <li>• Provide constructive feedback to help authors improve</li>
            <li>• Maintain confidentiality of submitted papers</li>
            <li>• Declare conflicts of interest promptly</li>
          </ul>
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <Button onClick={onSave} disabled={isLoading}>
          {isLoading ? (
            <span>Saving...</span>
          ) : saveSuccess ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </Card>
  )
}

"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText, BookOpen, Users, Save, Check } from "lucide-react"
import { useState } from "react"

const editorialRoles = [
  "Editor-in-Chief",
  "Managing Editor",
  "Associate Editor",
  "Section Editor",
  "Copy Editor",
  "Technical Editor",
  "Guest Editor",
]

const trackExpertise = [
  "Artificial Intelligence",
  "Machine Learning",
  "Computer Vision",
  "Natural Language Processing",
  "Data Science",
  "Cybersecurity",
  "Software Engineering",
  "Human-Computer Interaction",
]

interface EditorialProfileSectionProps {
  onSave: () => void
  isLoading: boolean
  saveSuccess: boolean
}

export function EditorialProfileSection({ onSave, isLoading, saveSuccess }: EditorialProfileSectionProps) {
  const [formData, setFormData] = useState({
    editorialRole: "",
    managedTracks: [] as string[],
    editorialBio: "",
    previousExperience: "",
    publicationsManaged: "",
  })

  const handleToggleTrack = (track: string) => {
    if (formData.managedTracks.includes(track)) {
      setFormData({ ...formData, managedTracks: formData.managedTracks.filter((t) => t !== track) })
    } else {
      setFormData({ ...formData, managedTracks: [...formData.managedTracks, track] })
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Editorial Profile</h3>
      </div>

      <div className="space-y-6">
        {/* Editorial Role */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="editorialRole">Editorial Role</Label>
            <Select
              value={formData.editorialRole}
              onValueChange={(value) => setFormData({ ...formData, editorialRole: value })}
            >
              <SelectTrigger id="editorialRole">
                <SelectValue placeholder="Select role..." />
              </SelectTrigger>
              <SelectContent>
                {editorialRoles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="publicationsManaged">Publications Managed</Label>
            <Input
              id="publicationsManaged"
              value={formData.publicationsManaged}
              onChange={(e) => setFormData({ ...formData, publicationsManaged: e.target.value })}
              placeholder="e.g., 150+ papers"
            />
          </div>
        </div>

        {/* Track Expertise */}
        <div className="space-y-3">
          <Label>Track Expertise</Label>
          <div className="flex flex-wrap gap-2">
            {trackExpertise.map((track) => (
              <Badge
                key={track}
                variant={formData.managedTracks.includes(track) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => handleToggleTrack(track)}
              >
                {track}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Click to select tracks you can manage</p>
        </div>

        {/* Editorial Bio */}
        <div className="space-y-2">
          <Label htmlFor="editorialBio">Editorial Experience</Label>
          <Textarea
            id="editorialBio"
            value={formData.editorialBio}
            onChange={(e) => setFormData({ ...formData, editorialBio: e.target.value })}
            placeholder="Describe your editorial experience and expertise..."
            rows={4}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="previousExperience">Previous Editorial Positions</Label>
          <Textarea
            id="previousExperience"
            value={formData.previousExperience}
            onChange={(e) => setFormData({ ...formData, previousExperience: e.target.value })}
            placeholder="List previous editorial roles at conferences or journals..."
            rows={3}
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <FileText className="h-5 w-5 text-blue-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-blue-700">45</div>
            <div className="text-xs text-blue-600">Papers Assigned</div>
          </div>
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
            <BookOpen className="h-5 w-5 text-green-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-green-700">38</div>
            <div className="text-xs text-green-600">Decisions Made</div>
          </div>
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg text-center">
            <Users className="h-5 w-5 text-purple-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-purple-700">12</div>
            <div className="text-xs text-purple-600">Reviewers Managed</div>
          </div>
        </div>

        {/* Guidelines */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Editorial Guidelines</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Maintain impartiality in paper assignments</li>
            <li>• Ensure timely reviewer assignments and follow-ups</li>
            <li>• Document all editorial decisions</li>
            <li>• Handle author appeals professionally</li>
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

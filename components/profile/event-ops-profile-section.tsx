"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { CalendarDays, Phone, BadgeCheck, Briefcase, Save, Check } from "lucide-react"
import { useState } from "react"

const onsiteRoles = [
  "Event Coordinator",
  "Registration Desk",
  "Session Manager",
  "Technical Support",
  "Volunteer Coordinator",
  "VIP Liaison",
  "Logistics Manager",
  "Speaker Coordinator",
]

interface EventOpsProfileSectionProps {
  onSave: () => void
  isLoading: boolean
  saveSuccess: boolean
}

export function EventOpsProfileSection({ onSave, isLoading, saveSuccess }: EventOpsProfileSectionProps) {
  const [formData, setFormData] = useState({
    jobTitle: "",
    onsiteRole: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelation: "",
    tshirtSize: "",
    dietaryRestrictions: "",
    specialRequirements: "",
    availableForTravel: false,
    hasDrivingLicense: false,
    languages: "",
  })

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <CalendarDays className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Event Operations Profile</h3>
      </div>

      <div className="space-y-6">
        {/* Work Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="jobTitle">Job Title</Label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="jobTitle"
                value={formData.jobTitle}
                onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                className="pl-10"
                placeholder="e.g., Event Coordinator"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="onsiteRole">Primary On-site Role</Label>
            <Select
              value={formData.onsiteRole}
              onValueChange={(value) => setFormData({ ...formData, onsiteRole: value })}
            >
              <SelectTrigger id="onsiteRole">
                <BadgeCheck className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Select role..." />
              </SelectTrigger>
              <SelectContent>
                {onsiteRoles.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="space-y-3">
          <Label className="text-base font-medium">Emergency Contact</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="space-y-2">
              <Label htmlFor="emergencyContactName">Contact Name</Label>
              <Input
                id="emergencyContactName"
                value={formData.emergencyContactName}
                onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                placeholder="Full name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergencyContactPhone">Phone Number</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="emergencyContactPhone"
                  value={formData.emergencyContactPhone}
                  onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                  className="pl-10"
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergencyContactRelation">Relationship</Label>
              <Input
                id="emergencyContactRelation"
                value={formData.emergencyContactRelation}
                onChange={(e) => setFormData({ ...formData, emergencyContactRelation: e.target.value })}
                placeholder="e.g., Spouse, Parent"
              />
            </div>
          </div>
        </div>

        {/* Event Logistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="tshirtSize">T-Shirt Size (for event uniforms)</Label>
            <Select
              value={formData.tshirtSize}
              onValueChange={(value) => setFormData({ ...formData, tshirtSize: value })}
            >
              <SelectTrigger id="tshirtSize">
                <SelectValue placeholder="Select size..." />
              </SelectTrigger>
              <SelectContent>
                {["XS", "S", "M", "L", "XL", "XXL", "XXXL"].map((size) => (
                  <SelectItem key={size} value={size}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="languages">Languages Spoken</Label>
            <Input
              id="languages"
              value={formData.languages}
              onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
              placeholder="e.g., English, Spanish, Hindi"
            />
          </div>
        </div>

        {/* Dietary and Special Requirements */}
        <div className="space-y-2">
          <Label htmlFor="dietaryRestrictions">Dietary Restrictions</Label>
          <Input
            id="dietaryRestrictions"
            value={formData.dietaryRestrictions}
            onChange={(e) => setFormData({ ...formData, dietaryRestrictions: e.target.value })}
            placeholder="e.g., Vegetarian, Gluten-free, Allergies"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="specialRequirements">Special Requirements or Notes</Label>
          <Textarea
            id="specialRequirements"
            value={formData.specialRequirements}
            onChange={(e) => setFormData({ ...formData, specialRequirements: e.target.value })}
            placeholder="Any accessibility needs or other requirements..."
            rows={3}
          />
        </div>

        {/* Availability Toggles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label>Available for Travel</Label>
              <p className="text-sm text-muted-foreground">Can travel to different conference locations</p>
            </div>
            <Switch
              checked={formData.availableForTravel}
              onCheckedChange={(checked) => setFormData({ ...formData, availableForTravel: checked })}
            />
          </div>

          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label>Has Driving License</Label>
              <p className="text-sm text-muted-foreground">Can assist with transportation if needed</p>
            </div>
            <Switch
              checked={formData.hasDrivingLicense}
              onCheckedChange={(checked) => setFormData({ ...formData, hasDrivingLicense: checked })}
            />
          </div>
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

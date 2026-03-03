"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SearchableCountrySelect } from "@/components/ui/searchable-country-select"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Plus, Trash2, Briefcase } from "lucide-react"
import type { WorkExperience } from "@/lib/types/author-profile"
import { COUNTRIES } from "@/lib/constants/countries"

// Indian states for dropdown
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry", "Chandigarh",
  "Andaman and Nicobar Islands", "Dadra and Nagar Haveli", "Daman and Diu", "Lakshadweep"
]

interface ExperienceFormProps {
  // Current job details
  totalYearsExperience: number | undefined
  currentOrganization: string
  currentDepartment: string
  designation: string
  workCountry: string
  workState: string
  currentJobExperience: number | undefined
  
  // Work history
  workHistory: WorkExperience[]
  
  // Change handlers
  onFieldChange: (field: string, value: string | number) => void
  onWorkHistoryChange: (history: WorkExperience[]) => void
  
  disabled?: boolean
  maxHistoryEntries?: number
}

const experienceYears = Array.from({ length: 51 }, (_, i) => i)

export function ExperienceForm({
  totalYearsExperience,
  currentOrganization,
  currentDepartment,
  designation,
  workCountry,
  workState,
  currentJobExperience,
  workHistory,
  onFieldChange,
  onWorkHistoryChange,
  disabled = false,
  maxHistoryEntries = 10,
}: ExperienceFormProps) {
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const addWorkHistory = () => {
    if (workHistory.length >= maxHistoryEntries) return
    const newEntry: WorkExperience = {
      id: crypto.randomUUID(),
      organization: "",
      designation: "",
      fromYear: undefined,
      toYear: undefined,
      description: "",
    }
    onWorkHistoryChange([...workHistory, newEntry])
  }

  const removeWorkHistory = (id: string) => {
    onWorkHistoryChange(workHistory.filter((e) => e.id !== id))
  }

  const updateWorkHistory = (id: string, updates: Partial<WorkExperience>) => {
    onWorkHistoryChange(
      workHistory.map((e) => (e.id === id ? { ...e, ...updates } : e))
    )
  }

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 50 }, (_, i) => currentYear - i)

  return (
    <div className="space-y-6">
      {/* Current Position */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Briefcase className="h-4 w-4" />
            Current Position
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="totalYearsExperience">
                Total Years of Experience <span className="text-destructive">*</span>
              </Label>
              <Select
                value={totalYearsExperience?.toString() || ""}
                onValueChange={(val) => onFieldChange("totalYearsExperience", parseInt(val))}
                disabled={disabled}
              >
                <SelectTrigger id="totalYearsExperience">
                  <SelectValue placeholder="Select years" />
                </SelectTrigger>
                <SelectContent>
                  {experienceYears.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year === 0 ? "Less than 1 year" : `${year} year${year > 1 ? "s" : ""}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="currentJobExperience">
                Experience in Current Job <span className="text-destructive">*</span>
              </Label>
              <Select
                value={currentJobExperience?.toString() || ""}
                onValueChange={(val) => onFieldChange("currentJobExperience", parseInt(val))}
                disabled={disabled}
              >
                <SelectTrigger id="currentJobExperience">
                  <SelectValue placeholder="Select years" />
                </SelectTrigger>
                <SelectContent>
                  {experienceYears.slice(0, (totalYearsExperience || 0) + 1).map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year === 0 ? "Less than 1 year" : `${year} year${year > 1 ? "s" : ""}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="currentOrganization">
                Current Institution / Organization <span className="text-destructive">*</span>
              </Label>
              <Input
                id="currentOrganization"
                value={currentOrganization}
                onChange={(e) => onFieldChange("currentOrganization", e.target.value)}
                placeholder="e.g., IIT Madras"
                disabled={disabled}
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currentDepartment">Department</Label>
              <Input
                id="currentDepartment"
                value={currentDepartment}
                onChange={(e) => onFieldChange("currentDepartment", e.target.value)}
                placeholder="e.g., Computer Science"
                disabled={disabled}
                maxLength={100}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
<div className="space-y-2">
              <Label htmlFor="workState">
                State <span className="text-destructive">*</span>
              </Label>
              <Input
                id="workState"
                value={workState}
                onChange={(e) => onFieldChange("workState", e.target.value)}
                placeholder="Enter state/province"
                disabled={disabled}
                maxLength={50}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workCountry">
                Country <span className="text-destructive">*</span>
              </Label>
              <SearchableCountrySelect
                value={workCountry}
                onValueChange={(val) => onFieldChange("workCountry", val)}
                disabled={disabled}
                placeholder="Select country"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workState">
                State <span className="text-destructive">*</span>
              </Label>
              {workCountry === "IN" ? (
                <Select
                  value={workState}
                  onValueChange={(val) => onFieldChange("workState", val)}
                  disabled={disabled}
                >
                  <SelectTrigger id="workState">
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((state) => (
                      <SelectItem key={state} value={state}>
                        {state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="workState"
                  value={workState}
                  onChange={(e) => onFieldChange("workState", e.target.value)}
                  placeholder="Enter state/province"
                  disabled={disabled}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Work History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-base font-medium">Previous Experience (Optional)</Label>
        </div>

        {workHistory.map((entry, index) => (
          <Card key={entry.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Previous Position {index + 1}</CardTitle>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteId(entry.id)}
                  disabled={disabled}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`org-${entry.id}`}>Organization</Label>
                  <Input
                    id={`org-${entry.id}`}
                    value={entry.organization}
                    onChange={(e) => updateWorkHistory(entry.id, { organization: e.target.value })}
                    placeholder="Organization name"
                    disabled={disabled}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`desig-${entry.id}`}>Designation</Label>
                  <Input
                    id={`desig-${entry.id}`}
                    value={entry.designation}
                    onChange={(e) => updateWorkHistory(entry.id, { designation: e.target.value })}
                    placeholder="Your role"
                    disabled={disabled}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`from-${entry.id}`}>From Year</Label>
                  <Select
                    value={entry.fromYear?.toString() || ""}
                    onValueChange={(val) => updateWorkHistory(entry.id, { fromYear: parseInt(val) })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`from-${entry.id}`}>
                      <SelectValue placeholder="From" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`to-${entry.id}`}>To Year</Label>
                  <Select
                    value={entry.toYear?.toString() || ""}
                    onValueChange={(val) => updateWorkHistory(entry.id, { toYear: parseInt(val) })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`to-${entry.id}`}>
                      <SelectValue placeholder="To" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.filter((y) => !entry.fromYear || y >= entry.fromYear).map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {workHistory.length < maxHistoryEntries && (
          <Button
            type="button"
            variant="outline"
            onClick={addWorkHistory}
            disabled={disabled}
            className="w-full bg-transparent"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Previous Experience
          </Button>
        )}
      </div>

      {/* Confirmation Dialog for Delete */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Remove Work Experience"
        description="Are you sure you want to remove this work experience? This action cannot be undone."
        confirmText="Remove"
        onConfirm={() => {
          if (deleteId) {
            removeWorkHistory(deleteId)
            setDeleteId(null)
          }
        }}
        variant="destructive"
      />
    </div>
  )
}

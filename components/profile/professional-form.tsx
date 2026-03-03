"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Trash2, Briefcase, Building } from "lucide-react"
import { COUNTRIES } from "@/lib/constants/countries"
import type { ProfessionalDetails, WorkExperience } from "@/lib/types/author-profile"

interface ProfessionalFormProps {
  professional: ProfessionalDetails
  onChange: (professional: ProfessionalDetails) => void
  errors?: Record<string, string>
  disabled?: boolean
}

const experienceYears = Array.from({ length: 51 }, (_, i) => i)

export function ProfessionalForm({
  professional,
  onChange,
  errors = {},
  disabled = false,
}: ProfessionalFormProps) {
  const updateField = <K extends keyof ProfessionalDetails>(
    field: K,
    value: ProfessionalDetails[K]
  ) => {
    onChange({ ...professional, [field]: value })
  }

  const addWorkExperience = () => {
    const newExperience: WorkExperience = {
      id: crypto.randomUUID(),
      organization: "",
      designation: "",
      department: "",
      fromYear: new Date().getFullYear() - 1,
      toYear: new Date().getFullYear(),
      isCurrent: false,
      description: "",
    }
    onChange({
      ...professional,
      workHistory: [...(professional.workHistory || []), newExperience],
    })
  }

  const updateWorkExperience = (id: string, updates: Partial<WorkExperience>) => {
    onChange({
      ...professional,
      workHistory: (professional.workHistory || []).map((w) =>
        w.id === id ? { ...w, ...updates } : w
      ),
    })
  }

  const removeWorkExperience = (id: string) => {
    onChange({
      ...professional,
      workHistory: (professional.workHistory || []).filter((w) => w.id !== id),
    })
  }

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 50 }, (_, i) => currentYear - 49 + i)

  return (
    <div className="space-y-6">
      {/* Current Position */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Briefcase className="h-5 w-5" />
            Current Position
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="totalExperience">
                Total Years of Experience <span className="text-destructive">*</span>
              </Label>
              <Select
                value={professional.totalYearsExperience?.toString() || ""}
                onValueChange={(val) => updateField("totalYearsExperience", parseInt(val))}
                disabled={disabled}
              >
                <SelectTrigger className={errors.totalYearsExperience ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select years" />
                </SelectTrigger>
                <SelectContent>
                  {experienceYears.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year} {year === 1 ? "year" : "years"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.totalYearsExperience && (
                <p className="text-sm text-destructive">{errors.totalYearsExperience}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentJobExperience">
                Experience in Current Job <span className="text-destructive">*</span>
              </Label>
              <Select
                value={professional.currentJobExperience?.toString() || ""}
                onValueChange={(val) => updateField("currentJobExperience", parseInt(val))}
                disabled={disabled}
              >
                <SelectTrigger className={errors.currentJobExperience ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select years" />
                </SelectTrigger>
                <SelectContent>
                  {experienceYears.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year} {year === 1 ? "year" : "years"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.currentJobExperience && (
                <p className="text-sm text-destructive">{errors.currentJobExperience}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="currentOrganization">
                Current Organization <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="currentOrganization"
                  value={professional.currentOrganization || ""}
                  onChange={(e) => updateField("currentOrganization", e.target.value)}
                  placeholder="e.g., ABC University"
                  disabled={disabled}
                  className={`pl-10 ${errors.currentOrganization ? "border-destructive" : ""}`}
                />
              </div>
              {errors.currentOrganization && (
                <p className="text-sm text-destructive">{errors.currentOrganization}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="designation">
                Designation <span className="text-destructive">*</span>
              </Label>
              <Input
                id="designation"
                value={professional.designation || ""}
                onChange={(e) => updateField("designation", e.target.value)}
                placeholder="e.g., Associate Professor"
                disabled={disabled}
                className={errors.designation ? "border-destructive" : ""}
              />
              {errors.designation && (
                <p className="text-sm text-destructive">{errors.designation}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="currentDepartment">Department</Label>
              <Input
                id="currentDepartment"
                value={professional.currentDepartment || ""}
                onChange={(e) => updateField("currentDepartment", e.target.value)}
                placeholder="e.g., Computer Science"
                disabled={disabled}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="workCountry">
                Country <span className="text-destructive">*</span>
              </Label>
              <Select
                value={professional.workCountry || ""}
                onValueChange={(val) => updateField("workCountry", val)}
                disabled={disabled}
              >
                <SelectTrigger className={errors.workCountry ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.workCountry && (
                <p className="text-sm text-destructive">{errors.workCountry}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="workState">
                State / Province <span className="text-destructive">*</span>
              </Label>
              <Input
                id="workState"
                value={professional.workState || ""}
                onChange={(e) => updateField("workState", e.target.value)}
                placeholder="e.g., Tamil Nadu"
                disabled={disabled}
                className={errors.workState ? "border-destructive" : ""}
              />
              {errors.workState && (
                <p className="text-sm text-destructive">{errors.workState}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Work History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Work History</h3>
          <p className="text-sm text-muted-foreground">Optional - Add your previous experience</p>
        </div>

        {(professional.workHistory || []).map((work, index) => (
          <Card key={work.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Previous Position {index + 1}</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeWorkExperience(work.id)}
                disabled={disabled}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Remove
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Organization</Label>
                  <Input
                    value={work.organization || ""}
                    onChange={(e) => updateWorkExperience(work.id, { organization: e.target.value })}
                    placeholder="Organization name"
                    disabled={disabled}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Designation</Label>
                  <Input
                    value={work.designation || ""}
                    onChange={(e) => updateWorkExperience(work.id, { designation: e.target.value })}
                    placeholder="Your role"
                    disabled={disabled}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Input
                    value={work.department || ""}
                    onChange={(e) => updateWorkExperience(work.id, { department: e.target.value })}
                    placeholder="Department"
                    disabled={disabled}
                  />
                </div>

                <div className="space-y-2">
                  <Label>From Year</Label>
                  <Select
                    value={work.fromYear?.toString() || ""}
                    onValueChange={(val) => updateWorkExperience(work.id, { fromYear: parseInt(val) })}
                    disabled={disabled}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Start year" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.reverse().map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>To Year</Label>
                  <Select
                    value={work.toYear?.toString() || ""}
                    onValueChange={(val) => updateWorkExperience(work.id, { toYear: parseInt(val) })}
                    disabled={disabled}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="End year" />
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
              </div>
            </CardContent>
          </Card>
        ))}

        <Button
          type="button"
          variant="outline"
          onClick={addWorkExperience}
          disabled={disabled}
          className="w-full bg-transparent"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Work Experience
        </Button>
      </div>
    </div>
  )
}

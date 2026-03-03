"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Trash2, GraduationCap } from "lucide-react"
import type { StudentEducation, AdditionalDegree, CourseStatus } from "@/lib/types/author-profile"

interface EducationFormProps {
  education: StudentEducation
  onChange: (education: StudentEducation) => void
  errors?: Record<string, string>
  disabled?: boolean
}

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 50 }, (_, i) => currentYear - 25 + i)

export function EducationForm({
  education,
  onChange,
  errors = {},
  disabled = false,
}: EducationFormProps) {
  const updateField = <K extends keyof StudentEducation>(
    field: K,
    value: StudentEducation[K]
  ) => {
    onChange({ ...education, [field]: value })
  }

  const addDegree = () => {
    const newDegree: AdditionalDegree = {
      id: crypto.randomUUID(),
      degreeType: "",
      course: "",
      department: "",
      university: "",
      institution: "",
      status: "COMPLETED",
      completionYear: currentYear,
    }
    onChange({
      ...education,
      additionalDegrees: [...(education.additionalDegrees || []), newDegree],
    })
  }

  const updateDegree = (id: string, updates: Partial<AdditionalDegree>) => {
    onChange({
      ...education,
      additionalDegrees: (education.additionalDegrees || []).map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    })
  }

  const removeDegree = (id: string) => {
    onChange({
      ...education,
      additionalDegrees: (education.additionalDegrees || []).filter((d) => d.id !== id),
    })
  }

  return (
    <div className="space-y-6">
      {/* Primary Education */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <GraduationCap className="h-5 w-5" />
            Current/Recent Education
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="course">
                Course / Degree <span className="text-destructive">*</span>
              </Label>
              <Input
                id="course"
                value={education.course || ""}
                onChange={(e) => updateField("course", e.target.value)}
                placeholder="e.g., B.Tech, M.Sc, PhD"
                disabled={disabled}
                className={errors.course ? "border-destructive" : ""}
              />
              {errors.course && <p className="text-sm text-destructive">{errors.course}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">
                Department <span className="text-destructive">*</span>
              </Label>
              <Input
                id="department"
                value={education.department || ""}
                onChange={(e) => updateField("department", e.target.value)}
                placeholder="e.g., Computer Science"
                disabled={disabled}
                className={errors.department ? "border-destructive" : ""}
              />
              {errors.department && <p className="text-sm text-destructive">{errors.department}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="university">
                University <span className="text-destructive">*</span>
              </Label>
              <Input
                id="university"
                value={education.university || ""}
                onChange={(e) => updateField("university", e.target.value)}
                placeholder="e.g., Anna University"
                disabled={disabled}
                className={errors.university ? "border-destructive" : ""}
              />
              {errors.university && <p className="text-sm text-destructive">{errors.university}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="institution">
                Institution / College <span className="text-destructive">*</span>
              </Label>
              <Input
                id="institution"
                value={education.institution || ""}
                onChange={(e) => updateField("institution", e.target.value)}
                placeholder="e.g., ABC Engineering College"
                disabled={disabled}
                className={errors.institution ? "border-destructive" : ""}
              />
              {errors.institution && <p className="text-sm text-destructive">{errors.institution}</p>}
            </div>
          </div>

          <div className="space-y-3">
            <Label>
              Course Status <span className="text-destructive">*</span>
            </Label>
            <RadioGroup
              value={education.courseStatus || "PURSUING"}
              onValueChange={(val) => updateField("courseStatus", val as CourseStatus)}
              className="flex gap-6"
              disabled={disabled}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="PURSUING" id="pursuing" />
                <Label htmlFor="pursuing" className="font-normal cursor-pointer">
                  Pursuing
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="COMPLETED" id="completed" />
                <Label htmlFor="completed" className="font-normal cursor-pointer">
                  Completed
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="w-full md:w-1/2">
            {education.courseStatus === "PURSUING" ? (
              <div className="space-y-2">
                <Label htmlFor="expectedYear">
                  Expected Year of Completion <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={education.expectedCompletionYear?.toString() || ""}
                  onValueChange={(val) => updateField("expectedCompletionYear", parseInt(val))}
                  disabled={disabled}
                >
                  <SelectTrigger className={errors.expectedCompletionYear ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.filter((y) => y >= currentYear).map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.expectedCompletionYear && (
                  <p className="text-sm text-destructive">{errors.expectedCompletionYear}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="completionYear">
                  Year of Completion <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={education.completionYear?.toString() || ""}
                  onValueChange={(val) => updateField("completionYear", parseInt(val))}
                  disabled={disabled}
                >
                  <SelectTrigger className={errors.completionYear ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.filter((y) => y <= currentYear).reverse().map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.completionYear && (
                  <p className="text-sm text-destructive">{errors.completionYear}</p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Additional Degrees */}
      {(education.additionalDegrees || []).map((degree, index) => (
        <Card key={degree.id}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg">Additional Degree {index + 1}</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeDegree(degree.id)}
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
                <Label>Degree Type</Label>
                <Select
                  value={degree.degreeType || ""}
                  onValueChange={(val) => updateDegree(degree.id, { degreeType: val })}
                  disabled={disabled}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select degree type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bachelors">Bachelor's Degree</SelectItem>
                    <SelectItem value="masters">Master's Degree</SelectItem>
                    <SelectItem value="phd">Ph.D.</SelectItem>
                    <SelectItem value="diploma">Diploma</SelectItem>
                    <SelectItem value="certificate">Certificate</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Course / Degree</Label>
                <Input
                  value={degree.course || ""}
                  onChange={(e) => updateDegree(degree.id, { course: e.target.value })}
                  placeholder="e.g., M.Tech"
                  disabled={disabled}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>University</Label>
                <Input
                  value={degree.university || ""}
                  onChange={(e) => updateDegree(degree.id, { university: e.target.value })}
                  placeholder="University name"
                  disabled={disabled}
                />
              </div>

              <div className="space-y-2">
                <Label>Year of Completion</Label>
                <Select
                  value={degree.completionYear?.toString() || ""}
                  onValueChange={(val) => updateDegree(degree.id, { completionYear: parseInt(val) })}
                  disabled={disabled}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.filter((y) => y <= currentYear).reverse().map((year) => (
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
        onClick={addDegree}
        disabled={disabled}
        className="w-full bg-transparent"
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Another Degree
      </Button>
    </div>
  )
}

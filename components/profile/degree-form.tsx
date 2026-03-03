"use client"

import { useState } from "react"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Plus, Trash2, GraduationCap } from "lucide-react"
import type { EducationEntry, CourseStatus } from "@/lib/types/author-profile"

interface DegreeFormProps {
  entries: EducationEntry[]
  onChange: (entries: EducationEntry[]) => void
  disabled?: boolean
  maxEntries?: number
}

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 50 }, (_, i) => currentYear + 10 - i)

export function DegreeForm({
  entries,
  onChange,
  disabled = false,
  maxEntries = 5,
}: DegreeFormProps) {
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; id: string | null }>({
    open: false,
    id: null,
  })

  const addEntry = () => {
    if (entries.length >= maxEntries) return
    const newEntry: EducationEntry = {
      id: crypto.randomUUID(),
      course: "",
      department: "",
      university: "",
      institution: "",
      status: "PURSUING",
      isPrimary: entries.length === 0,
    }
    onChange([...entries, newEntry])
  }

  const removeEntry = (id: string) => {
    const updated = entries.filter((e) => e.id !== id)
    // Ensure first entry is primary if removed
    if (updated.length > 0 && !updated.some((e) => e.isPrimary)) {
      updated[0].isPrimary = true
    }
    onChange(updated)
  }

  const updateEntry = (id: string, updates: Partial<EducationEntry>) => {
    onChange(
      entries.map((e) => (e.id === id ? { ...e, ...updates } : e))
    )
  }

  return (
    <div className="space-y-4">
      {entries.map((entry, index) => (
        <Card key={entry.id} className="relative">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <GraduationCap className="h-4 w-4" />
                {entry.isPrimary ? "Primary Education" : `Additional Degree ${index}`}
              </CardTitle>
              {!entry.isPrimary && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteConfirm({ open: true, id: entry.id })}
                  disabled={disabled}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={`course-${entry.id}`}>
                  Course / Degree <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={`course-${entry.id}`}
                  value={entry.course}
                  onChange={(e) => updateEntry(entry.id, { course: e.target.value })}
                  placeholder="e.g., B.Tech, M.Sc, PhD"
                  disabled={disabled}
                  maxLength={100}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`department-${entry.id}`}>
                  Department / Branch <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={`department-${entry.id}`}
                  value={entry.department}
                  onChange={(e) => updateEntry(entry.id, { department: e.target.value })}
                  placeholder="e.g., Computer Science"
                  disabled={disabled}
                  maxLength={100}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={`university-${entry.id}`}>
                  University <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={`university-${entry.id}`}
                  value={entry.university}
                  onChange={(e) => updateEntry(entry.id, { university: e.target.value })}
                  placeholder="e.g., Anna University"
                  disabled={disabled}
                  maxLength={150}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`institution-${entry.id}`}>
                  Institution / College <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={`institution-${entry.id}`}
                  value={entry.institution}
                  onChange={(e) => updateEntry(entry.id, { institution: e.target.value })}
                  placeholder="e.g., MIT Chennai"
                  disabled={disabled}
                  maxLength={150}
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label>Course Status <span className="text-destructive">*</span></Label>
              <RadioGroup
                value={entry.status}
                onValueChange={(val) => updateEntry(entry.id, { 
                  status: val as CourseStatus,
                  completionYear: val === "PURSUING" ? undefined : entry.completionYear,
                  expectedCompletionYear: val === "COMPLETED" ? undefined : entry.expectedCompletionYear,
                })}
                disabled={disabled}
                className="flex gap-6"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="PURSUING" id={`pursuing-${entry.id}`} />
                  <Label htmlFor={`pursuing-${entry.id}`} className="font-normal cursor-pointer">
                    Currently Pursuing
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="COMPLETED" id={`completed-${entry.id}`} />
                  <Label htmlFor={`completed-${entry.id}`} className="font-normal cursor-pointer">
                    Completed
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="w-full md:w-1/2">
              {entry.status === "PURSUING" ? (
                <div className="space-y-2">
                  <Label htmlFor={`expected-year-${entry.id}`}>
                    Expected Year of Completion <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={entry.expectedCompletionYear?.toString() || ""}
                    onValueChange={(val) => updateEntry(entry.id, { expectedCompletionYear: parseInt(val) })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`expected-year-${entry.id}`}>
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
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor={`completion-year-${entry.id}`}>
                    Year of Completion <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={entry.completionYear?.toString() || ""}
                    onValueChange={(val) => updateEntry(entry.id, { completionYear: parseInt(val) })}
                    disabled={disabled}
                  >
                    <SelectTrigger id={`completion-year-${entry.id}`}>
                      <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.filter((y) => y <= currentYear).map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}

      {entries.length < maxEntries && (
        <Button
          type="button"
          variant="outline"
          onClick={addEntry}
          disabled={disabled}
          className="w-full bg-transparent"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Another Degree
        </Button>
      )}

      <ConfirmDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm({ open, id: null })}
        title="Delete Education Entry"
        description="Are you sure you want to delete this education entry? This action cannot be undone."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          if (deleteConfirm.id) {
            removeEntry(deleteConfirm.id)
          }
          setDeleteConfirm({ open: false, id: null })
        }}
      />
    </div>
  )
}

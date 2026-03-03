"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Icons } from "@/components/icons"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Conference {
  id: string
  name: string
  shortName: string
  deadline: string
  tracks: { id: string; name: string }[]
}

interface Person {
  id: string
  name: string
  email: string
  department?: string
  program?: string
}

interface BenefitUsage {
  allocated: number
  used: number
  remaining: number
}

interface PaperSubmissionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentPlan: "SPARK" | "RISE" | "EXCEL" | "GLOBAL"
  onSuccess?: () => void
}

export function PaperSubmissionModal({ open, onOpenChange, currentPlan, onSuccess }: PaperSubmissionModalProps) {
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [conferences, setConferences] = useState<Conference[]>([])
  const [faculty, setFaculty] = useState<Person[]>([])
  const [students, setStudents] = useState<Person[]>([])
  const [benefitUsage, setBenefitUsage] = useState<BenefitUsage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form state
  const [title, setTitle] = useState("")
  const [abstract, setAbstract] = useState("")
  const [selectedConference, setSelectedConference] = useState("")
  const [selectedTrack, setSelectedTrack] = useState("")
  const [authorType, setAuthorType] = useState<"faculty" | "student">("faculty")
  const [selectedAuthor, setSelectedAuthor] = useState("")
  const [useBenefit, setUseBenefit] = useState(true)

  useEffect(() => {
    if (open) {
      fetchData()
    }
  }, [open])

  async function fetchData() {
    setLoading(true)
    setError(null)

    try {
      const [confRes, facultyRes, studentRes, benefitRes] = await Promise.all([
        fetch("/api/campus-partner/conferences?accepting=true"),
        fetch("/api/campus-partner/faculty"),
        fetch("/api/campus-partner/students"),
        fetch("/api/campus-partner/benefits/usage?type=PAPER_SUBMISSIONS"),
      ])

      if (confRes.ok) {
        const data = await confRes.json()
        setConferences(data.conferences || [])
      }

      if (facultyRes.ok) {
        const data = await facultyRes.json()
        setFaculty(data.faculty || [])
      }

      if (studentRes.ok) {
        const data = await studentRes.json()
        setStudents(data.students || [])
      }

      if (benefitRes.ok) {
        const data = await benefitRes.json()
        setBenefitUsage(data.benefit || null)
      }
    } catch (err) {
      console.error("Failed to fetch data:", err)
      setError("Failed to load submission data")
    } finally {
      setLoading(false)
    }
  }

  const selectedConferenceData = conferences.find((c) => c.id === selectedConference)
  const canUseBenefit = benefitUsage && benefitUsage.remaining > 0

  async function handleSubmit() {
    if (!title || !abstract || !selectedConference || !selectedTrack || !selectedAuthor) {
      setError("Please fill in all required fields")
      return
    }

    if (useBenefit && !canUseBenefit) {
      setError("No paper submission benefits remaining. Upgrade your plan for more submissions.")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch("/api/campus-partner/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          abstract,
          conferenceId: selectedConference,
          trackId: selectedTrack,
          authorType,
          authorId: selectedAuthor,
          useBenefit,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to submit paper")
      }

      setSuccess(true)
      setTimeout(() => {
        onOpenChange(false)
        resetForm()
        onSuccess?.()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit paper")
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setTitle("")
    setAbstract("")
    setSelectedConference("")
    setSelectedTrack("")
    setSelectedAuthor("")
    setUseBenefit(true)
    setSuccess(false)
    setError(null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit Paper</DialogTitle>
          <DialogDescription>
            Submit a research paper for a conference using your campus partner benefits
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="py-8 text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <Icons.check className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Paper Submitted Successfully!</h3>
            <p className="text-muted-foreground">Your paper has been submitted and is now pending review.</p>
          </div>
        ) : loading ? (
          <div className="py-8 text-center">
            <Icons.spinner className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Loading submission form...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Benefit Status Card */}
            <Card className={canUseBenefit ? "border-green-200 bg-green-50" : "border-orange-200 bg-orange-50"}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${canUseBenefit ? "bg-green-100" : "bg-orange-100"}`}>
                      <Icons.fileText className={`h-5 w-5 ${canUseBenefit ? "text-green-600" : "text-orange-600"}`} />
                    </div>
                    <div>
                      <p className="font-medium">Paper Submission Benefits</p>
                      <p className="text-sm text-muted-foreground">
                        {benefitUsage
                          ? `${benefitUsage.remaining} of ${benefitUsage.allocated} remaining`
                          : "Loading..."}
                      </p>
                    </div>
                  </div>
                  <Badge variant={canUseBenefit ? "default" : "secondary"}>{currentPlan}</Badge>
                </div>
                {!canUseBenefit && (
                  <p className="text-sm text-orange-700 mt-2">
                    You have used all your paper submission benefits. Upgrade your plan to submit more papers.
                  </p>
                )}
              </CardContent>
            </Card>

            {error && (
              <Alert variant="destructive">
                <Icons.alertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Paper Details */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Paper Title *</Label>
                <Input
                  id="title"
                  placeholder="Enter your paper title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="abstract">Abstract *</Label>
                <Textarea
                  id="abstract"
                  placeholder="Enter paper abstract (minimum 150 words)"
                  rows={5}
                  value={abstract}
                  onChange={(e) => setAbstract(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {abstract.split(/\s+/).filter(Boolean).length} words
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Conference *</Label>
                  <Select value={selectedConference} onValueChange={setSelectedConference}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select conference" />
                    </SelectTrigger>
                    <SelectContent>
                      {conferences.map((conf) => (
                        <SelectItem key={conf.id} value={conf.id}>
                          {conf.shortName} - {conf.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Track *</Label>
                  <Select value={selectedTrack} onValueChange={setSelectedTrack} disabled={!selectedConferenceData}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select track" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedConferenceData?.tracks.map((track) => (
                        <SelectItem key={track.id} value={track.id}>
                          {track.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Author Type *</Label>
                  <Select value={authorType} onValueChange={(v) => setAuthorType(v as "faculty" | "student")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="faculty">Faculty</SelectItem>
                      <SelectItem value="student">Student</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Select {authorType === "faculty" ? "Faculty" : "Student"} *</Label>
                  <Select value={selectedAuthor} onValueChange={setSelectedAuthor}>
                    <SelectTrigger>
                      <SelectValue placeholder={`Select ${authorType}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {(authorType === "faculty" ? faculty : students).map((person) => (
                        <SelectItem key={person.id} value={person.id}>
                          {person.name} - {person.department || person.program}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Use Benefit Checkbox */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="useBenefit"
                  checked={useBenefit}
                  onChange={(e) => setUseBenefit(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                  disabled={!canUseBenefit}
                />
                <Label htmlFor="useBenefit" className="text-sm font-normal cursor-pointer">
                  Use campus partner benefit for this submission
                  {canUseBenefit && <span className="text-green-600 ml-1">({benefitUsage?.remaining} remaining)</span>}
                </Label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={submitting || (!canUseBenefit && useBenefit)}>
                {submitting ? (
                  <>
                    <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Icons.send className="mr-2 h-4 w-4" />
                    Submit Paper
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

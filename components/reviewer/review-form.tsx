"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Slider } from "@/components/ui/slider"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Download, Save, Send, FileText, AlertTriangle, CheckCircle, EyeOff } from "lucide-react"
import { BlindReviewNotice, BlindReviewBadge } from "./blind-review-notice"
import { ReviewDeadlineTracker } from "./review-deadline-tracker"

interface ReviewFormProps {
  review: any
  blindReview?: boolean
}

const SCORE_LABELS = {
  0: "Poor",
  1: "Below Average",
  2: "Average",
  3: "Good",
  4: "Excellent",
}

const RECOMMENDATION_OPTIONS = [
  { value: "accept", label: "Accept" },
  { value: "minor_revision", label: "Accept with Minor Revision" },
  { value: "major_revision", label: "Major Revision Required" },
  { value: "reject", label: "Reject" },
]

const CONFIDENCE_OPTIONS = [
  { value: "1", label: "1 - Low (not my area)" },
  { value: "2", label: "2 - Some familiarity" },
  { value: "3", label: "3 - Knowledgeable" },
  { value: "4", label: "4 - Expert" },
  { value: "5", label: "5 - Definitive expert" },
]

function ScoreSlider({
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  label: string
  description: string
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <Label className="font-medium">{label}</Label>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Badge variant="outline" className="text-lg font-semibold px-3">
          {value} / 4
        </Badge>
      </div>
      <Slider
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        max={4}
        step={1}
        disabled={disabled}
        className="w-full"
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Poor</span>
        <span>Below Avg</span>
        <span>Average</span>
        <span>Good</span>
        <span>Excellent</span>
      </div>
    </div>
  )
}

export function ReviewForm({ review, blindReview = true }: ReviewFormProps) {
  const router = useRouter()
  const submission = review.submission
  const isCompleted = review.status === "COMPLETED"

  const [formData, setFormData] = useState({
    originality: review.originality ?? 2,
    contribution: review.contribution ?? 2,
    technicalQuality: review.technicalQuality ?? 2,
    clarity: review.clarity ?? 2,
    depthOfResearch: review.depthOfResearch ?? 2,
    strengths: review.strengths || "",
    weaknesses: review.weaknesses || "",
    suggestions: review.suggestions || "",
    confidentialComments: review.confidentialComments || "",
    recommendation: review.recommendation || "",
    confidenceLevel: review.confidenceLevel?.toString() || "",
  })

  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const calculateOverallScore = () => {
    const scores = [
      formData.originality,
      formData.contribution,
      formData.technicalQuality,
      formData.clarity,
      formData.depthOfResearch,
    ]
    return (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
  }

  const handleSave = async () => {
    setSaving(true)
    setError("")
    setSuccess("")

    try {
      const response = await fetch(`/api/reviewer/assignments/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          confidenceLevel: formData.confidenceLevel ? Number.parseInt(formData.confidenceLevel) : null,
          overallScore: Number.parseFloat(calculateOverallScore()),
          status: "IN_PROGRESS",
        }),
      })

      if (response.ok) {
        setSuccess("Review saved as draft")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to save")
      }
    } catch (err) {
      setError("An error occurred while saving")
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async () => {
    if (!formData.recommendation) {
      setError("Please select a recommendation")
      return
    }
    if (!formData.confidenceLevel) {
      setError("Please select your confidence level")
      return
    }
    if (!formData.strengths.trim()) {
      setError("Please provide the strengths of the paper")
      return
    }
    if (!formData.weaknesses.trim()) {
      setError("Please provide the weaknesses of the paper")
      return
    }

    if (!confirm("Are you sure you want to submit this review? This action cannot be undone.")) {
      return
    }

    setSubmitting(true)
    setError("")

    try {
      const response = await fetch(`/api/reviewer/assignments/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          confidenceLevel: Number.parseInt(formData.confidenceLevel),
          overallScore: Number.parseFloat(calculateOverallScore()),
          status: "COMPLETED",
          submittedAt: new Date().toISOString(),
        }),
      })

      if (response.ok) {
        router.push("/reviewer/assignments")
      } else {
        const data = await response.json()
        setError(data.error || "Failed to submit")
      }
    } catch (err) {
      setError("An error occurred while submitting")
    } finally {
      setSubmitting(false)
    }
  }

  const handleRequestExtension = async (reason: string) => {
    try {
      const response = await fetch(`/api/reviewer/assignments/${review.id}/extension`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      })
      if (response.ok) {
        setSuccess("Extension request submitted. You will be notified once it's approved.")
      } else {
        setError("Failed to request extension")
      }
    } catch (err) {
      setError("An error occurred")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold line-clamp-1">{submission.title}</h1>
            {blindReview && <BlindReviewBadge />}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="outline">{submission.conference?.shortName || "Conference"}</Badge>
            {submission.track && <Badge variant="secondary">{submission.track.name}</Badge>}
            <Badge variant="secondary">{submission.type?.replace(/_/g, " ") || "Full Paper"}</Badge>
            {isCompleted && <Badge className="bg-green-600">Review Submitted</Badge>}
          </div>
        </div>
      </div>

      {blindReview && <BlindReviewNotice />}

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="abstract">
            <TabsList>
              <TabsTrigger value="abstract">Abstract & Keywords</TabsTrigger>
              <TabsTrigger value="manuscript">Manuscript</TabsTrigger>
            </TabsList>

            <TabsContent value="abstract" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Abstract</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-wrap">{submission.abstract}</p>
                  {submission.keywords?.length > 0 && (
                    <div className="mt-4">
                      <Label className="text-sm font-medium">Keywords</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {submission.keywords.map((keyword: string, i: number) => (
                          <Badge key={i} variant="outline">
                            {keyword}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="manuscript" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Manuscript</CardTitle>
                  <CardDescription>Download the manuscript to review</CardDescription>
                </CardHeader>
                <CardContent>
                  {submission.files && submission.files.length > 0 ? (
                    <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <FileText className="h-8 w-8 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{submission.files[0].fileName || submission.files[0].name}</p>
                          <p className="text-sm text-muted-foreground">
                            {submission.files[0].fileSize
                              ? `${(submission.files[0].fileSize / 1024 / 1024).toFixed(2)} MB`
                              : submission.files[0].size}
                          </p>
                        </div>
                      </div>
                      <Button variant="outline" asChild>
                        <a href={submission.files[0].fileUrl || "#"} target="_blank" rel="noopener noreferrer">
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </a>
                      </Button>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No manuscript uploaded</p>
                  )}

                  {blindReview && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
                      <EyeOff className="h-4 w-4 text-yellow-600 mt-0.5" />
                      <p className="text-sm text-yellow-700">
                        Please note: The manuscript has been anonymized. If you identify any information that could
                        reveal the authors' identity, please report it in the confidential comments section.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <Card>
            <CardHeader>
              <CardTitle>Evaluation Criteria</CardTitle>
              <CardDescription>Rate each criterion from 0 (Poor) to 4 (Excellent)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <ScoreSlider
                label="Originality"
                description="How novel and original is the research?"
                value={formData.originality}
                onChange={(v) => setFormData({ ...formData, originality: v })}
                disabled={isCompleted}
              />
              <ScoreSlider
                label="Contribution to Field"
                description="How significant is the contribution to the field?"
                value={formData.contribution}
                onChange={(v) => setFormData({ ...formData, contribution: v })}
                disabled={isCompleted}
              />
              <ScoreSlider
                label="Technical Quality"
                description="How sound are the technical aspects and methodology?"
                value={formData.technicalQuality}
                onChange={(v) => setFormData({ ...formData, technicalQuality: v })}
                disabled={isCompleted}
              />
              <ScoreSlider
                label="Clarity of Presentation"
                description="How well is the paper written and organized?"
                value={formData.clarity}
                onChange={(v) => setFormData({ ...formData, clarity: v })}
                disabled={isCompleted}
              />
              <ScoreSlider
                label="Depth of Research"
                description="How thorough is the research and analysis?"
                value={formData.depthOfResearch}
                onChange={(v) => setFormData({ ...formData, depthOfResearch: v })}
                disabled={isCompleted}
              />

              <div className="pt-4 border-t">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium">Overall Score</Label>
                  <span className="text-2xl font-bold">{calculateOverallScore()} / 4</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Written Feedback</CardTitle>
              <CardDescription>Provide detailed feedback for the authors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="strengths">
                  Strengths <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="strengths"
                  placeholder="What are the main strengths of this paper?"
                  value={formData.strengths}
                  onChange={(e) => setFormData({ ...formData, strengths: e.target.value })}
                  rows={4}
                  disabled={isCompleted}
                />
              </div>

              <div>
                <Label htmlFor="weaknesses">
                  Weaknesses <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="weaknesses"
                  placeholder="What are the main weaknesses that need to be addressed?"
                  value={formData.weaknesses}
                  onChange={(e) => setFormData({ ...formData, weaknesses: e.target.value })}
                  rows={4}
                  disabled={isCompleted}
                />
              </div>

              <div>
                <Label htmlFor="suggestions">Suggestions for Improvement</Label>
                <Textarea
                  id="suggestions"
                  placeholder="What specific improvements would you recommend?"
                  value={formData.suggestions}
                  onChange={(e) => setFormData({ ...formData, suggestions: e.target.value })}
                  rows={4}
                  disabled={isCompleted}
                />
              </div>

              <div>
                <Label htmlFor="confidentialComments">Confidential Comments to Editorial Office</Label>
                <p className="text-sm text-muted-foreground mb-2">
                  These comments will only be visible to the editorial office, not to the authors.
                </p>
                <Textarea
                  id="confidentialComments"
                  placeholder={
                    blindReview
                      ? "Report any concerns, conflicts of interest, or if you can identify the authors..."
                      : "Any confidential comments for the editors..."
                  }
                  value={formData.confidentialComments}
                  onChange={(e) => setFormData({ ...formData, confidentialComments: e.target.value })}
                  rows={3}
                  disabled={isCompleted}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {review.deadline && (
            <ReviewDeadlineTracker
              reviewId={review.id}
              deadline={review.deadline}
              createdAt={review.createdAt}
              status={review.status}
              onRequestExtension={handleRequestExtension}
            />
          )}

          <Card>
            <CardHeader>
              <CardTitle>Final Decision</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>
                  Recommendation <span className="text-red-500">*</span>
                </Label>
                <RadioGroup
                  value={formData.recommendation}
                  onValueChange={(v) => setFormData({ ...formData, recommendation: v })}
                  disabled={isCompleted}
                  className="mt-2 space-y-2"
                >
                  {RECOMMENDATION_OPTIONS.map((option) => (
                    <div key={option.value} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.value} id={option.value} />
                      <Label htmlFor={option.value} className="font-normal cursor-pointer">
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <div>
                <Label>
                  Confidence Level <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.confidenceLevel}
                  onValueChange={(v) => setFormData({ ...formData, confidenceLevel: v })}
                  disabled={isCompleted}
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select your confidence level" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIDENCE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {!isCompleted && (
            <Card>
              <CardContent className="pt-6 space-y-3">
                <Button className="w-full" onClick={handleSave} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? "Saving..." : "Save Draft"}
                </Button>
                <Button className="w-full" variant="default" onClick={handleSubmit} disabled={submitting}>
                  <Send className="h-4 w-4 mr-2" />
                  {submitting ? "Submitting..." : "Submit Review"}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Review Guidelines</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• Evaluate the paper objectively based on scientific merit</p>
              <p>• Provide constructive feedback that helps improve the work</p>
              <p>• Consider novelty, methodology, and presentation quality</p>
              <p>• Be respectful and professional in your comments</p>
              {blindReview && (
                <>
                  <p className="text-blue-600">• Do not attempt to identify the authors</p>
                  <p className="text-blue-600">• Report any identifying information to editors</p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Upload, FileText, Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

interface ConferenceData {
  id: string
  name: string
  tracks: { id: string; name: string }[]
}

export default function SubmitAbstractPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = React.use(params)
  const slug = resolvedParams.slug
  const router = useRouter()
  const [conference, setConference] = useState<ConferenceData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    title: "",
    abstract: "",
    trackId: "",
    keywords: "",
    file: null as File | null,
  })

  useEffect(() => {
    const fetchConference = async () => {
      try {
        const res = await fetch(`/api/public/conferences/${slug}`)
        if (res.ok) {
          const data = await res.json()
          setConference(data.conference)
        }
      } catch {
        // silent
      } finally {
        setIsLoading(false)
      }
    }
    fetchConference()
  }, [slug])

  const handleSubmit = useCallback(async () => {
    if (!formData.title || !formData.abstract || !formData.trackId) {
      toast.error("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)
    try {
      const submitData = new FormData()
      submitData.append("title", formData.title)
      submitData.append("abstract", formData.abstract)
      submitData.append("trackId", formData.trackId)
      submitData.append("keywords", formData.keywords)
      submitData.append("conferenceId", conference?.id || "")
      if (formData.file) {
        submitData.append("file", formData.file)
      }

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: submitData,
      })

      if (res.ok) {
        setSubmitted(true)
        toast.success("Abstract submitted successfully")
      } else {
        const data = await res.json()
        toast.error(data.error || "Failed to submit abstract")
      }
    } catch {
      toast.error("Failed to submit abstract")
    } finally {
      setIsSubmitting(false)
    }
  }, [formData, conference])

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl py-12">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <CheckCircle2 className="h-16 w-16 text-green-600" />
            <h2 className="text-2xl font-bold text-foreground">Abstract Submitted</h2>
            <p className="text-center text-muted-foreground">
              Your abstract has been submitted successfully. You will receive a confirmation email shortly.
            </p>
            <div className="flex gap-3 pt-4">
              <Button variant="outline" asChild>
                <Link href={`/attendee-reg/${slug}`}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Registration
                </Link>
              </Button>
              <Button asChild>
                <Link href="/submissions">View My Submissions</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="mb-6">
        <Link
          href={`/attendee-reg/${slug}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Registration
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Submit Your Abstract</CardTitle>
          <CardDescription>
            {conference?.name || "Conference"} -- Paper / Poster Submission
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">
              Paper Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Enter the title of your paper"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="abstract">
              Abstract <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="abstract"
              placeholder="Enter your abstract (minimum 200 words)"
              rows={8}
              value={formData.abstract}
              onChange={(e) => setFormData((prev) => ({ ...prev, abstract: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              {formData.abstract.split(/\s+/).filter(Boolean).length} words
            </p>
          </div>

          {conference?.tracks && conference.tracks.length > 0 && (
            <div className="space-y-2">
              <Label>
                Track <span className="text-destructive">*</span>
              </Label>
              <Select
                value={formData.trackId}
                onValueChange={(val) => setFormData((prev) => ({ ...prev, trackId: val }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a track" />
                </SelectTrigger>
                <SelectContent>
                  {conference.tracks.map((track) => (
                    <SelectItem key={track.id} value={track.id}>
                      {track.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="keywords">Keywords</Label>
            <Input
              id="keywords"
              placeholder="e.g., machine learning, neural networks, deep learning"
              value={formData.keywords}
              onChange={(e) => setFormData((prev) => ({ ...prev, keywords: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">Separate keywords with commas</p>
          </div>

          <div className="space-y-2">
            <Label>Upload Paper (Optional)</Label>
            <div
              className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 hover:border-primary/50 hover:bg-muted/50"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => { if (e.key === "Enter") fileInputRef.current?.click() }}
              role="button"
              tabIndex={0}
            >
              {formData.file ? (
                <>
                  <FileText className="h-8 w-8 text-primary" />
                  <p className="text-sm font-medium text-foreground">{formData.file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Click to upload PDF, DOC, or DOCX</p>
                  <p className="text-xs text-muted-foreground">Max file size: 10MB</p>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  setFormData((prev) => ({ ...prev, file }))
                }
              }}
            />
          </div>

          <div className="flex items-center justify-between pt-4">
            <Button variant="outline" asChild>
              <Link href={`/attendee-reg/${slug}`}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Link>
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Abstract"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

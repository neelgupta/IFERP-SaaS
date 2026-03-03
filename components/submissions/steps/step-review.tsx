"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import type { SubmissionData } from "../submission-wizard"
import { FileText, Users, Tag, Calendar, CheckCircle2, AlertCircle } from "lucide-react"

interface Conference {
  id: string
  name: string
  shortName: string
  submissionDeadline: Date | null
  tracks: { id: string; name: string; description: string | null }[]
}

interface StepReviewProps {
  data: SubmissionData
  conference: Conference | undefined
}

const submissionTypeLabels: Record<string, string> = {
  FULL_PAPER: "Full Paper",
  ABSTRACT: "Abstract",
  POSTER: "Poster",
  DEMO: "Demo",
}

export function StepReview({ data, conference }: StepReviewProps) {
  const track = conference?.tracks.find((t) => t.id === data.trackId)
  const manuscriptFile = data.files.find((f) => f.fileType === "manuscript")
  const supplementaryFiles = data.files.filter((f) => f.fileType === "supplementary")

  const validationIssues: string[] = []
  if (data.title.length < 10) validationIssues.push("Title is too short")
  if (data.abstract.length < 100) validationIssues.push("Abstract is too short")
  if (data.keywords.length < 3) validationIssues.push("Add at least 3 keywords")
  if (!manuscriptFile) validationIssues.push("Manuscript file is required")

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        {validationIssues.length === 0 ? (
          <>
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            <span className="text-green-600 font-medium">Ready to submit</span>
          </>
        ) : (
          <>
            <AlertCircle className="h-5 w-5 text-destructive" />
            <span className="text-destructive font-medium">Please fix the following issues:</span>
          </>
        )}
      </div>

      {validationIssues.length > 0 && (
        <ul className="text-sm text-destructive list-disc list-inside bg-destructive/10 p-4 rounded-lg">
          {validationIssues.map((issue, index) => (
            <li key={index}>{issue}</li>
          ))}
        </ul>
      )}

      {/* Conference Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Conference Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Conference</span>
            <span className="font-medium">{conference?.name || "Not selected"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Track</span>
            <span className="font-medium">{track?.name || "Not selected"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Submission Type</span>
            <Badge variant="secondary">{submissionTypeLabels[data.type] || data.type}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Paper Details */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Paper Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <span className="text-sm text-muted-foreground">Title</span>
            <p className="font-medium">{data.title || "No title provided"}</p>
          </div>
          <Separator />
          <div>
            <span className="text-sm text-muted-foreground">Abstract</span>
            <p className="text-sm mt-1 whitespace-pre-wrap">{data.abstract || "No abstract provided"}</p>
          </div>
          <Separator />
          <div>
            <span className="text-sm text-muted-foreground flex items-center gap-1">
              <Tag className="h-4 w-4" /> Keywords
            </span>
            <div className="flex flex-wrap gap-2 mt-2">
              {data.keywords.length > 0 ? (
                data.keywords.map((keyword) => (
                  <Badge key={keyword} variant="outline">
                    {keyword}
                  </Badge>
                ))
              ) : (
                <span className="text-muted-foreground text-sm">No keywords added</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Authors */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5" />
            Authors ({data.coAuthors.length + 1})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div>
                <p className="font-medium">You (Submitting Author)</p>
                <p className="text-sm text-muted-foreground">Primary contact</p>
              </div>
              <Badge>Primary</Badge>
            </div>
            {data.coAuthors.map((author, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div>
                  <p className="font-medium">
                    {author.firstName} {author.lastName}
                  </p>
                  <p className="text-sm text-muted-foreground">{author.email}</p>
                  {author.affiliation && <p className="text-xs text-muted-foreground">{author.affiliation}</p>}
                </div>
                {author.isCorresponding && <Badge variant="outline">Corresponding</Badge>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Files */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Uploaded Files
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {manuscriptFile ? (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <FileText className="h-8 w-8 text-primary" />
                <div className="flex-1">
                  <p className="font-medium">{manuscriptFile.fileName}</p>
                  <p className="text-xs text-muted-foreground">Manuscript</p>
                </div>
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              </div>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-destructive/10 rounded-lg">
                <AlertCircle className="h-5 w-5 text-destructive" />
                <span className="text-destructive">No manuscript uploaded</span>
              </div>
            )}

          </div>
        </CardContent>
      </Card>

      <div className="bg-muted/50 rounded-lg p-4">
        <p className="text-sm text-muted-foreground">
          By submitting, you confirm that this work is original, has not been published elsewhere, and all authors have
          approved the submission.
        </p>
      </div>
    </div>
  )
}

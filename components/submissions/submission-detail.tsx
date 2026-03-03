"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatDateTime, formatDate } from "@/lib/date-utils"
import { CameraReadyUploadModal } from "@/components/submissions/camera-ready-upload-modal"
import {
  ArrowLeft,
  Download,
  Edit,
  FileText,
  Users,
  Calendar,
  Tag,
  Star,
  Upload,
  CreditCard,
  CheckCircle2,
  Clock,
  ExternalLink,
  AlertCircle,
  Ticket,
  RotateCcw,
  Paperclip,
  CheckSquare,
  Gavel,
} from "lucide-react"

interface SubmissionDetailProps {
  submission: any
  isAuthor: boolean
}

const recommendationLabels: Record<string, { label: string; color: string }> = {
  accept: { label: "Accept", color: "text-green-600" },
  minor_revision: { label: "Minor Revision", color: "text-blue-600" },
  major_revision: { label: "Major Revision", color: "text-orange-600" },
  reject: { label: "Reject", color: "text-red-600" },
}

const revisionStatusLabels: Record<
  string,
  { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
> = {
  pending: { label: "Pending", variant: "secondary" },
  submitted: { label: "Submitted", variant: "default" },
  under_review: { label: "Under Review", variant: "outline" },
  completed: { label: "Completed", variant: "default" },
}

export function SubmissionDetail({ submission, isAuthor }: SubmissionDetailProps) {
  const [cameraReadyModalOpen, setCameraReadyModalOpen] = useState(false)

  const manuscriptFile = submission.files.find((f: any) => f.fileType === "manuscript")

  const avgScore =
    submission.reviews.length > 0
      ? (
          submission.reviews.reduce((acc: number, r: any) => acc + (r.overallScore || 0), 0) / submission.reviews.length
        ).toFixed(1)
      : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href="/submissions"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to submissions
        </Link>
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">{submission.title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={submission.status} />
              {submission.registration?.isRegistered && (
                <Badge className="bg-green-100 text-green-700 border-green-200">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Registered
                </Badge>
              )}
              {submission.cameraReady?.status === "approved" && (
                <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Camera-Ready Approved
                </Badge>
              )}
              <Badge variant="outline">
                {submission.type?.replace("_", " ") || submission.submissionType?.replace("_", " ")}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {submission.conference.shortName}
                {submission.track &&
                  ` • ${typeof submission.track === "string" ? submission.track : submission.track.name}`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {submission.status === "DRAFT" && isAuthor && (
              <Link href={`/submissions/${submission.id}/edit`}>
                <Button>
                  <Edit className="h-4 w-4 mr-2" />
                  Continue Editing
                </Button>
              </Link>
            )}
            {submission.status === "REVISION_REQUIRED" && isAuthor && (
              <Link href={`/submissions/${submission.id}/revise`}>
                <Button>
                  <Edit className="h-4 w-4 mr-2" />
                  Submit Revision
                </Button>
              </Link>
            )}
            {manuscriptFile && (
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Workflow action cards for ACCEPTED status */}
      {submission.status === "ACCEPTED" && isAuthor && (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Next Steps Card */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                Congratulations! Paper Accepted
              </CardTitle>
              <CardDescription>Complete the following steps to finalize your submission</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Camera-Ready Status */}
              <div className="flex items-start gap-3 p-3 rounded-lg border bg-background">
                <div
                  className={`mt-0.5 ${submission.cameraReady?.status === "approved" ? "text-green-600" : "text-muted-foreground"}`}
                >
                  {submission.cameraReady?.status === "approved" ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : submission.cameraReady?.status === "submitted" ? (
                    <Clock className="h-5 w-5 text-amber-500" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">Upload Camera-Ready Paper</p>
                    {submission.cameraReady?.status === "approved" ? (
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        Approved
                      </Badge>
                    ) : submission.cameraReady?.status === "submitted" ? (
                      <Badge variant="outline" className="text-amber-600 border-amber-600">
                        Under Review
                      </Badge>
                    ) : submission.cameraReady?.status === "rejected" ? (
                      <Badge variant="outline" className="text-red-600 border-red-600">
                        Needs Revision
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        Pending
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {submission.acceptance?.cameraReadyDeadline
                      ? `Deadline: ${submission.acceptance.cameraReadyDeadline}`
                      : "Upload your final camera-ready version"}
                  </p>
                  {(!submission.cameraReady || submission.cameraReady.status === "rejected") && (
                    <Button size="sm" className="mt-2" onClick={() => setCameraReadyModalOpen(true)}>
                      <Upload className="h-4 w-4 mr-2" />
                      {submission.cameraReady?.status === "rejected" ? "Re-upload" : "Upload Camera-Ready"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Registration Status */}
              <div className="flex items-start gap-3 p-3 rounded-lg border bg-background">
                <div
                  className={`mt-0.5 ${submission.registration?.isRegistered ? "text-green-600" : "text-muted-foreground"}`}
                >
                  {submission.registration?.isRegistered ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <CreditCard className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">Conference Registration</p>
                    {submission.registration?.isRegistered ? (
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        Registered
                      </Badge>
                    ) : submission.cameraReady?.status === "approved" ? (
                      <Badge variant="outline" className="text-muted-foreground">
                        Not Registered
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-600">
                        Awaiting Camera-Ready
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {submission.registration?.isRegistered
                      ? `Pass: ${submission.registration.registrationPassNumber || submission.registration.passId || "Confirmed"}`
                      : submission.cameraReady?.status === "approved"
                        ? submission.acceptance?.registrationDeadline
                          ? `Deadline: ${submission.acceptance.registrationDeadline}`
                          : "Register to present your paper at the conference"
                        : "Complete camera-ready submission first"}
                  </p>
                  {submission.registration?.isRegistered ? (
                    <Link href="/conference-passes">
                      <Button size="sm" variant="outline" className="mt-2 bg-transparent">
                        <Ticket className="h-4 w-4 mr-2" />
                        View Conference Pass
                      </Button>
                    </Link>
                  ) : submission.cameraReady?.status === "approved" ? (
                    <Link href={`/checkout?submission=${submission.paperId || submission.id}`}>
                      <Button size="sm" className="mt-2">
                        <CreditCard className="h-4 w-4 mr-2" />
                        Register Now
                      </Button>
                    </Link>
                  ) : (
                    <Button size="sm" className="mt-2" disabled>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Register (Camera-Ready Required)
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Acceptance Details Card */}
          {submission.acceptance && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calendar className="h-5 w-5" />
                  Presentation Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {submission.acceptance.presentationType && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Presentation Type</span>
                    <span className="font-medium">{submission.acceptance.presentationType}</span>
                  </div>
                )}
                {submission.acceptance.sessionName && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Session</span>
                    <span className="font-medium">{submission.acceptance.sessionName}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Camera-Ready Deadline</span>
                  <span className="font-medium">{submission.acceptance?.cameraReadyDeadline || "TBD"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registration Deadline</span>
                  <span className="font-medium">{submission.acceptance?.registrationDeadline || "TBD"}</span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Published status card */}
      {submission.status === "PUBLISHED" && submission.publication && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg text-green-800">
              <CheckCircle2 className="h-5 w-5" />
              Published
            </CardTitle>
            <CardDescription className="text-green-700">
              Your paper has been published in the conference proceedings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {submission.publication.doi && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">DOI</span>
                <a
                  href={`https://doi.org/${submission.publication.doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary hover:underline flex items-center gap-1"
                >
                  {submission.publication.doi}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            {submission.publication.proceedingsName && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Proceedings</span>
                <span className="font-medium">{submission.publication.proceedingsName}</span>
              </div>
            )}
            {submission.publication.pages && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pages</span>
                <span className="font-medium">{submission.publication.pages}</span>
              </div>
            )}
            {submission.publication.publishedAt && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Published Date</span>
                <span className="font-medium">{formatDate(submission.publication.publishedAt)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Rejected status card */}
      {submission.status === "REJECTED" && submission.rejection && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg text-red-800">
              <AlertCircle className="h-5 w-5" />
              Submission Not Accepted
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {submission.rejection.reason && (
              <div>
                <p className="text-sm font-medium text-red-800 mb-1">Reason</p>
                <p className="text-sm text-red-700">{submission.rejection.reason}</p>
              </div>
            )}
            {submission.rejection.feedback && (
              <div>
                <p className="text-sm font-medium text-red-800 mb-1">Feedback</p>
                <p className="text-sm text-red-700">{submission.rejection.feedback}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="details" className="space-y-6">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="authors">Authors</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          {submission.reviews.length > 0 && (
            <TabsTrigger value="reviews">Reviews ({submission.reviews.length})</TabsTrigger>
          )}
          {submission.versions.length > 1 && <TabsTrigger value="history">History</TabsTrigger>}
        </TabsList>

        <TabsContent value="details" className="space-y-6">
          {/* Abstract */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Abstract
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap leading-relaxed">{submission.abstract}</p>
            </CardContent>
          </Card>

          {/* Keywords */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Keywords
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {submission.keywords.map((keyword: string) => (
                  <Badge key={keyword} variant="secondary">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatDateTime(submission.createdAt)}</span>
                </div>
                {submission.submittedAt && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Submitted</span>
                    <span>{formatDateTime(submission.submittedAt)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Updated</span>
                  <span>{formatDateTime(submission.lastUpdatedAt)}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Submission Deadline</span>
                  <span>
                    {submission.conference.submissionDeadline
                      ? formatDate(submission.conference.submissionDeadline)
                      : "Not set"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="authors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Authors ({submission.coAuthors.length + 1})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Primary Author */}
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">
                      {submission.author.firstName} {submission.author.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{submission.author.email}</p>
                    {submission.author.affiliation && (
                      <p className="text-sm text-muted-foreground">{submission.author.affiliation}</p>
                    )}
                  </div>
                  <Badge>Primary Author</Badge>
                </div>
              </div>

              {/* Co-Authors */}
              {submission.coAuthors.map((author: any, index: number) => (
                <div key={author.id} className="p-4 rounded-lg border">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold">
                        {author.firstName} {author.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">{author.email}</p>
                      {author.affiliation && <p className="text-sm text-muted-foreground">{author.affiliation}</p>}
                      {author.orcid && <p className="text-xs text-muted-foreground">ORCID: {author.orcid}</p>}
                    </div>
                    {author.isCorresponding && <Badge variant="outline">Corresponding</Badge>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Files</CardTitle>
              <CardDescription>All files associated with this submission</CardDescription>
            </CardHeader>
            <CardContent>
              {submission.files.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No files uploaded</p>
              ) : (
                <div className="space-y-3">
                  {submission.files.map((file: any) => (
                    <div key={file.id} className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-muted">
                          <FileText className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{file.fileName}</p>
                          <p className="text-sm text-muted-foreground">
                            {file.fileType} • {(file.fileSize / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {submission.reviews.length > 0 && (
          <TabsContent value="reviews" className="space-y-6">
            {/* Summary */}
            {avgScore && (
              <Card>
                <CardHeader>
                  <CardTitle>Review Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-4xl font-bold text-primary">{avgScore}</p>
                      <p className="text-sm text-muted-foreground">Average Score</p>
                    </div>
                    <Separator orientation="vertical" className="h-16" />
                    <div className="text-center">
                      <p className="text-4xl font-bold">{submission.reviews.length}</p>
                      <p className="text-sm text-muted-foreground">Reviews</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {submission.acceptance?.decision && (
              <Card className="border-l-4 border-l-primary">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Gavel className="h-5 w-5" />
                    <CardTitle>Editorial Decision</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Badge
                      variant={
                        submission.acceptance.decision.toLowerCase().includes("accept") ? "default" : "destructive"
                      }
                      className="text-sm px-3 py-1"
                    >
                      {submission.acceptance.decision}
                    </Badge>
                    {submission.acceptance.date && (
                      <span className="text-sm text-muted-foreground">
                        Decision made on: {formatDate(new Date(submission.acceptance.date))}
                      </span>
                    )}
                  </div>
                  {submission.acceptance.comments && (
                    <div>
                      <h4 className="font-medium mb-2">Comments</h4>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {submission.acceptance.comments}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {submission.revisionRounds && submission.revisionRounds.length > 0 && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-5 w-5" />
                    <CardTitle>Revision History</CardTitle>
                  </div>
                  <CardDescription>Track your revision submissions and responses</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {submission.revisionRounds.map((round: any) => (
                    <div key={round.roundNumber} className="border rounded-lg p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Round {round.roundNumber}</h4>
                        <Badge variant={revisionStatusLabels[round.status]?.variant || "secondary"}>
                          {revisionStatusLabels[round.status]?.label || round.status}
                        </Badge>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Requested:</span>{" "}
                          {formatDate(new Date(round.requestedAt))}
                        </div>
                        {round.submittedAt && (
                          <div>
                            <span className="text-muted-foreground">Submitted:</span>{" "}
                            {formatDate(new Date(round.submittedAt))}
                          </div>
                        )}
                      </div>

                      {round.comments && (
                        <div>
                          <h5 className="text-sm font-medium mb-1">Editorial Comments</h5>
                          <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">"{round.comments}"</p>
                        </div>
                      )}

                      {round.attachments && round.attachments.length > 0 && (
                        <div>
                          <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                            <Paperclip className="h-3 w-3" />
                            Attachments from Editorial
                          </h5>
                          <div className="space-y-2">
                            {round.attachments.map((attachment: any) => (
                              <div
                                key={attachment.id}
                                className="flex items-center justify-between p-2 border rounded-md bg-muted/50"
                              >
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm">{attachment.name}</span>
                                  <span className="text-xs text-muted-foreground">({attachment.size})</span>
                                </div>
                                <Button variant="ghost" size="sm">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {round.submittedFiles && round.submittedFiles.length > 0 && (
                        <div>
                          <h5 className="text-sm font-medium mb-2">Your Submitted Files</h5>
                          <div className="space-y-2">
                            {round.submittedFiles.map((file: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between p-2 border rounded-md">
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-primary" />
                                  <span className="text-sm">{file.name || file.fileName}</span>
                                </div>
                                <Button variant="ghost" size="sm">
                                  <Download className="h-4 w-4 mr-1" />
                                  Download
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {round.status === "pending" && (
                        <div className="pt-2">
                          <Button className="w-full sm:w-auto">
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Revised Version
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Individual Reviews */}
            {submission.reviews.map((review: any, index: number) => (
              <Card key={review.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Review #{index + 1}</CardTitle>
                    {review.recommendation && (
                      <Badge variant="outline" className={recommendationLabels[review.recommendation]?.color}>
                        {recommendationLabels[review.recommendation]?.label}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    Submitted on {review.submittedAt ? formatDate(review.submittedAt) : "N/A"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Scores */}
                  <div>
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <Star className="h-4 w-4" />
                      Scores
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {[
                        { label: "Originality", value: review.originality },
                        { label: "Contribution", value: review.contribution },
                        { label: "Technical", value: review.technicalQuality },
                        { label: "Clarity", value: review.clarity },
                        { label: "Depth", value: review.depthOfResearch },
                      ].map((score) => (
                        <div key={score.label} className="text-center p-3 rounded-lg bg-muted">
                          <p className="text-2xl font-bold">{score.value ?? "-"}</p>
                          <p className="text-xs text-muted-foreground">{score.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Feedback */}
                  <div className="space-y-4">
                    {review.strengths && (
                      <div>
                        <h4 className="font-medium mb-2 text-green-600">Strengths</h4>
                        <p className="text-sm whitespace-pre-wrap">{review.strengths}</p>
                      </div>
                    )}
                    {review.weaknesses && (
                      <div>
                        <h4 className="font-medium mb-2 text-red-600">Weaknesses</h4>
                        <p className="text-sm whitespace-pre-wrap">{review.weaknesses}</p>
                      </div>
                    )}
                    {review.suggestions && (
                      <div>
                        <h4 className="font-medium mb-2 text-blue-600">Suggestions</h4>
                        <p className="text-sm whitespace-pre-wrap">{review.suggestions}</p>
                      </div>
                    )}
                  </div>

                  {review.revisionRequirements && review.revisionRequirements.length > 0 && (
                    <>
                      <Separator />
                      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                        <h4 className="font-medium mb-3 flex items-center gap-2 text-amber-700 dark:text-amber-400">
                          <CheckSquare className="h-4 w-4" />
                          Revision Requirements
                        </h4>
                        <ul className="space-y-2">
                          {review.revisionRequirements.map((req: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-2 text-sm">
                              <span className="text-amber-600 dark:text-amber-500 mt-0.5">•</span>
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        )}

        {submission.versions.length > 1 && (
          <TabsContent value="history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Version History</CardTitle>
                <CardDescription>All versions of this submission</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {submission.versions.map((version: any) => (
                    <div key={version.id} className="flex items-start justify-between p-4 rounded-lg border">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">v{version.version}</Badge>
                          {version.version === submission.currentVersion && <Badge>Current</Badge>}
                        </div>
                        <p className="font-medium mt-2">{version.title}</p>
                        <p className="text-sm text-muted-foreground">{formatDateTime(version.createdAt)}</p>
                        {version.changelog && <p className="text-sm mt-2">{version.changelog}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Camera-Ready Upload Modal */}
      <CameraReadyUploadModal
        open={cameraReadyModalOpen}
        onOpenChange={setCameraReadyModalOpen}
        submissionId={submission.id}
        paperTitle={submission.title}
        conferenceShortName={submission.conference.shortName}
        deadline={submission.acceptance?.cameraReadyDeadline || "TBD"}
      />
    </div>
  )
}

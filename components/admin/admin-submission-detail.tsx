"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StatusBadge } from "@/components/ui/status-badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ArrowLeft, Download, UserPlus, FileText, User, Mail, Building } from "lucide-react"
import { formatDate, formatDateTime } from "@/lib/date-utils"
import { EditorialScreeningPanel } from "@/components/admin/editorial-screening"
import { RejectionPanel } from "@/components/admin/rejection-panel"
import { RevisionRequestPanel } from "@/components/admin/revision-request-panel"

interface SubmissionDetailProps {
  submission: any
}

const STATUS_OPTIONS = [
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "REVISION_REQUESTED", label: "Revision Requested" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CAMERA_READY", label: "Camera Ready" },
  { value: "PUBLISHED", label: "Published" },
]

export function AdminSubmissionDetail({ submission }: SubmissionDetailProps) {
  const router = useRouter()
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [newStatus, setNewStatus] = useState(submission.status)
  const [message, setMessage] = useState("")
  const [updating, setUpdating] = useState(false)

  const handleStatusChange = async (status?: string, additionalData?: any) => {
    setUpdating(true)
    try {
      const response = await fetch(`/api/admin/submissions/${submission.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: status || newStatus,
          message,
          ...additionalData,
        }),
      })

      if (response.ok) {
        setStatusDialogOpen(false)
        router.refresh()
      }
    } catch (error) {
      console.error("Failed to update status:", error)
    } finally {
      setUpdating(false)
    }
  }

  const completedReviews = submission.reviews?.filter((r: any) => r.status === "COMPLETED") || []
  const avgScore =
    completedReviews.length > 0
      ? (
          completedReviews.reduce((sum: number, r: any) => sum + (r.overallScore || 0), 0) / completedReviews.length
        ).toFixed(2)
      : "N/A"

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{submission.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={submission.status} />
            <Badge variant="outline">{submission.type?.replace(/_/g, " ") || submission.submissionType}</Badge>
            <Badge variant="secondary">{submission.conference?.shortName}</Badge>
            {submission.track && (
              <Badge variant="secondary">
                {typeof submission.track === "string" ? submission.track : submission.track.name}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push(`/admin/submissions/${submission.id}/assign`)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Assign Reviewers
          </Button>
          {submission.status !== "REJECTED" &&
            submission.status !== "ACCEPTED" &&
            submission.status !== "PUBLISHED" && (
              <RejectionPanel
                submissionId={submission.id}
                submissionTitle={submission.title}
                onReject={async (data) => {
                  await handleStatusChange("REJECTED", {
                    rejection: data,
                  })
                }}
              />
            )}
          <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
            <DialogTrigger asChild>
              <Button>Change Status</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Change Submission Status</DialogTitle>
                <DialogDescription>Update the status and optionally send a message to the author.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>New Status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Message to Author (optional)</Label>
                  <Textarea
                    placeholder="Add a message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => handleStatusChange()} disabled={updating}>
                  {updating ? "Updating..." : "Update Status"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <EditorialScreeningPanel
        submissionId={submission.id}
        currentStatus={submission.status}
        screening={submission.editorialScreening}
        onStatusChange={handleStatusChange}
      />

      {(submission.status === "UNDER_REVIEW" || submission.status === "REVISION_REQUESTED") && (
        <RevisionRequestPanel
          submissionId={submission.id}
          submissionTitle={submission.title}
          currentStatus={submission.status}
          revisionRounds={submission.revisionRounds || []}
          onRequestRevision={async (data) => {
            await handleStatusChange("REVISION_REQUESTED", {
              revisionRounds: [
                ...(submission.revisionRounds || []),
                {
                  roundNumber: (submission.revisionRounds?.length || 0) + 1,
                  requestedAt: new Date().toISOString(),
                  requestedBy: "Editorial Office",
                  comments: data.comments,
                  attachments: data.attachments.map((f: File) => ({
                    name: f.name,
                    url: "#",
                    size: `${(f.size / 1024).toFixed(1)} KB`,
                  })),
                  deadline: data.deadline.toISOString(),
                  status: "pending",
                },
              ],
            })
          }}
        />
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Reviewers Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{submission.reviews?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Reviews Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedReviews.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgScore}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Submitted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {submission.submittedAt ? formatDate(submission.submittedAt) : "Draft"}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({submission.reviews?.length || 0})</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Abstract</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground whitespace-pre-wrap">{submission.abstract}</p>
            </CardContent>
          </Card>

          {submission.keywords && submission.keywords.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Keywords</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {submission.keywords.map((keyword: string, idx: number) => (
                    <Badge key={idx} variant="secondary">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Authors</CardTitle>
            </CardHeader>
            <CardContent>
              {submission.authors && submission.authors.length > 0 ? (
                <div className="space-y-4">
                  {submission.authors.map((author: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-4 p-4 border rounded-lg">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{author.name}</span>
                          {author.isCorresponding && (
                            <Badge variant="outline" className="text-xs">
                              Corresponding
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Mail className="h-3 w-3" />
                          {author.email}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Building className="h-3 w-3" />
                          {author.affiliation}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No author information available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviews" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Reviews</CardTitle>
                  <CardDescription>
                    {completedReviews.length} of {submission.reviews?.length || 0} reviews completed
                  </CardDescription>
                </div>
                {submission.status !== "SUBMITTED" && (
                  <Button variant="outline" onClick={() => router.push(`/admin/submissions/${submission.id}/assign`)}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Assign More
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {submission.reviews && submission.reviews.length > 0 ? (
                <div className="space-y-4">
                  {submission.reviews.map((review: any, idx: number) => (
                    <div key={idx} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">Reviewer {idx + 1}</span>
                          <Badge variant={review.status === "COMPLETED" ? "default" : "secondary"}>
                            {review.status}
                          </Badge>
                        </div>
                        {review.overallScore && <div className="text-lg font-bold">{review.overallScore}/10</div>}
                      </div>
                      {review.status === "COMPLETED" && (
                        <div className="space-y-3 text-sm">
                          {review.summary && (
                            <div>
                              <Label className="text-muted-foreground">Summary</Label>
                              <p>{review.summary}</p>
                            </div>
                          )}
                          {review.recommendation && (
                            <div>
                              <Label className="text-muted-foreground">Recommendation</Label>
                              <p className="font-medium">{review.recommendation}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No reviewers assigned yet</p>
                  {submission.status !== "SUBMITTED" && (
                    <Button
                      variant="outline"
                      className="mt-4 bg-transparent"
                      onClick={() => router.push(`/admin/submissions/${submission.id}/assign`)}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Assign Reviewers
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Submitted Files</CardTitle>
            </CardHeader>
            <CardContent>
              {submission.files && submission.files.length > 0 ? (
                <div className="space-y-2">
                  {submission.files.map((file: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{file.name}</p>
                          <p className="text-sm text-muted-foreground">{file.size}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No files uploaded</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Submission Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {submission.timeline && submission.timeline.length > 0 ? (
                <div className="relative">
                  <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
                  <div className="space-y-6">
                    {submission.timeline.map((step: any, idx: number) => (
                      <div key={idx} className="relative flex gap-4 pl-10">
                        <div
                          className={`absolute left-2.5 w-3 h-3 rounded-full border-2 ${
                            step.completed
                              ? "bg-primary border-primary"
                              : step.current
                                ? "bg-background border-primary"
                                : "bg-background border-muted"
                          }`}
                        />
                        <div>
                          <p className="font-medium">{step.status.replace(/_/g, " ")}</p>
                          {step.date && <p className="text-sm text-muted-foreground">{formatDateTime(step.date)}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No timeline available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

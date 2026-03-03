"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckCircle2, XCircle, AlertTriangle, ClipboardCheck, Send, ArrowRight } from "lucide-react"
import type { EditorialScreening } from "@/lib/data/submissions"

interface EditorialScreeningProps {
  submissionId: string
  currentStatus: string
  screening?: EditorialScreening
  onStatusChange: (status: string, data?: any) => Promise<void>
}

const SCREENING_CHECKLIST = [
  { id: "formatCompliant", label: "Format compliant with submission guidelines" },
  { id: "abstractComplete", label: "Abstract is complete and well-structured" },
  { id: "referencesComplete", label: "References are properly formatted" },
  { id: "ethicsApproved", label: "Ethics requirements met (if applicable)" },
  { id: "noConflictOfInterest", label: "No conflict of interest declared" },
]

export function EditorialScreeningPanel({
  submissionId,
  currentStatus,
  screening,
  onStatusChange,
}: EditorialScreeningProps) {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = useState(false)
  const [checklist, setChecklist] = useState<Record<string, boolean>>(
    screening?.checklist || {
      formatCompliant: false,
      abstractComplete: false,
      referencesComplete: false,
      ethicsApproved: false,
      noConflictOfInterest: false,
    },
  )
  const [comments, setComments] = useState(screening?.comments || "")

  // Dialog states
  const [proceedDialogOpen, setProceedDialogOpen] = useState(false)
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [revisionComments, setRevisionComments] = useState("")
  const [rejectReason, setRejectReason] = useState("")

  const allChecked = Object.values(checklist).every(Boolean)
  const someChecked = Object.values(checklist).some(Boolean)

  const handleChecklistChange = (id: string, checked: boolean) => {
    setChecklist((prev) => ({ ...prev, [id]: checked }))
  }

  const handleProceedToReview = async () => {
    setIsProcessing(true)
    try {
      await onStatusChange("UNDER_REVIEW", {
        editorialScreening: {
          status: "passed",
          screenedAt: new Date(),
          comments,
          checklist,
        },
      })
      setProceedDialogOpen(false)
      router.refresh()
    } catch (error) {
      console.error("Failed to proceed:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleRequestRevision = async () => {
    if (!revisionComments.trim()) return

    setIsProcessing(true)
    try {
      await onStatusChange("REVISION_REQUESTED", {
        editorialScreening: {
          status: "revision_required",
          screenedAt: new Date(),
          comments: revisionComments,
          checklist,
        },
        revisionRounds: [
          {
            roundNumber: 1,
            requestedAt: new Date(),
            comments: revisionComments,
            status: "pending",
          },
        ],
      })
      setRevisionDialogOpen(false)
      router.refresh()
    } catch (error) {
      console.error("Failed to request revision:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) return

    setIsProcessing(true)
    try {
      await onStatusChange("REJECTED", {
        editorialScreening: {
          status: "rejected",
          screenedAt: new Date(),
          comments: rejectReason,
          checklist,
        },
        rejection: {
          reason: "Failed initial screening",
          comments: rejectReason,
          rejectedAt: new Date(),
          appealable: true,
          appealDeadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
        },
      })
      setRejectDialogOpen(false)
      router.refresh()
    } catch (error) {
      console.error("Failed to reject:", error)
    } finally {
      setIsProcessing(false)
    }
  }

  // Only show for UNDER_REVIEW status
  if (currentStatus !== "UNDER_REVIEW") {
    if (screening?.status === "passed") {
      return (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertTitle className="text-green-800">Initial Screening Passed</AlertTitle>
          <AlertDescription className="text-green-700">
            This submission passed the editorial screening on{" "}
            {screening.screenedAt ? new Date(screening.screenedAt).toLocaleDateString() : "N/A"}
          </AlertDescription>
        </Alert>
      )
    }
    return null
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-primary" />
              <CardTitle>Initial Screening</CardTitle>
            </div>
            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
              Pending Review
            </Badge>
          </div>
          <CardDescription>
            Review the submission against the conference guidelines before assigning reviewers
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Checklist */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Screening Checklist</Label>
            <div className="space-y-3">
              {SCREENING_CHECKLIST.map((item) => (
                <div key={item.id} className="flex items-center space-x-3">
                  <Checkbox
                    id={item.id}
                    checked={checklist[item.id]}
                    onCheckedChange={(checked) => handleChecklistChange(item.id, checked as boolean)}
                  />
                  <Label htmlFor={item.id} className="text-sm font-normal cursor-pointer">
                    {item.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Comments */}
          <div className="space-y-2">
            <Label htmlFor="screening-comments">Internal Notes (Optional)</Label>
            <Textarea
              id="screening-comments"
              placeholder="Add any notes about this submission..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={3}
            />
          </div>

          {/* Status Summary */}
          {someChecked && !allChecked && (
            <Alert className="bg-yellow-50 border-yellow-200">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertTitle className="text-yellow-800">Incomplete Checklist</AlertTitle>
              <AlertDescription className="text-yellow-700">
                Some items are not checked. You may request revisions or proceed with review.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter className="flex justify-end gap-3 border-t pt-6">
          <Button variant="destructive" onClick={() => setRejectDialogOpen(true)}>
            <XCircle className="h-4 w-4 mr-2" />
            Reject
          </Button>
          <Button variant="outline" onClick={() => setRevisionDialogOpen(true)}>
            <Send className="h-4 w-4 mr-2" />
            Request Revision
          </Button>
          <Button onClick={() => setProceedDialogOpen(true)}>
            <ArrowRight className="h-4 w-4 mr-2" />
            Proceed to Review
          </Button>
        </CardFooter>
      </Card>

      {/* Proceed to Review Dialog */}
      <Dialog open={proceedDialogOpen} onOpenChange={setProceedDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Proceed to Peer Review</DialogTitle>
            <DialogDescription>
              This will mark the initial screening as passed and allow you to assign reviewers.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {!allChecked && (
              <Alert className="bg-yellow-50 border-yellow-200">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                <AlertDescription className="text-yellow-700">
                  Not all checklist items are completed. Are you sure you want to proceed?
                </AlertDescription>
              </Alert>
            )}
            {allChecked && (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700">
                  All checklist items are verified. Ready to assign reviewers.
                </AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProceedDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleProceedToReview} disabled={isProcessing}>
              {isProcessing ? "Processing..." : "Proceed to Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request Revision Dialog */}
      <Dialog open={revisionDialogOpen} onOpenChange={setRevisionDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Request Revision</DialogTitle>
            <DialogDescription>
              The author will be notified to revise their submission based on your feedback.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="revision-comments">
                Revision Comments <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="revision-comments"
                placeholder="Describe what needs to be revised..."
                value={revisionComments}
                onChange={(e) => setRevisionComments(e.target.value)}
                rows={5}
              />
              <p className="text-xs text-muted-foreground">These comments will be sent to the author.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevisionDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRequestRevision} disabled={isProcessing || !revisionComments.trim()}>
              {isProcessing ? "Sending..." : "Send Revision Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Reject Submission</DialogTitle>
            <DialogDescription>This action will reject the submission. The author will be notified.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Alert className="bg-red-50 border-red-200">
              <XCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                This action cannot be undone. The author will have 14 days to appeal.
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="reject-reason">
                Rejection Reason <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="reject-reason"
                placeholder="Explain why this submission is being rejected..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={5}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={isProcessing || !rejectReason.trim()}>
              {isProcessing ? "Rejecting..." : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

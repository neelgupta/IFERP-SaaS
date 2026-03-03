"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Clock, CheckCircle2, XCircle, AlertTriangle, Calendar } from "lucide-react"

interface ReviewerInvitationResponseProps {
  invitation: {
    id: string
    submissionTitle: string
    submissionAbstract: string
    conference: string
    track?: string
    keywords: string[]
    invitedAt: Date
    expiresAt: Date
    reviewDeadline?: Date
  }
  onAccept: () => Promise<void>
  onDecline: (reason: string) => Promise<void>
}

export function ReviewerInvitationResponse({ invitation, onAccept, onDecline }: ReviewerInvitationResponseProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false)
  const [declineReason, setDeclineReason] = useState("")

  const now = new Date()
  const expiresAt = new Date(invitation.expiresAt)
  const hoursRemaining = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60)))
  const minutesRemaining = Math.max(
    0,
    Math.floor(((expiresAt.getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60)),
  )
  const isExpired = expiresAt < now
  const isUrgent = hoursRemaining < 4 && !isExpired

  const handleAccept = async () => {
    setIsProcessing(true)
    try {
      await onAccept()
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDecline = async () => {
    if (!declineReason.trim()) return

    setIsProcessing(true)
    try {
      await onDecline(declineReason)
      setDeclineDialogOpen(false)
    } finally {
      setIsProcessing(false)
    }
  }

  if (isExpired) {
    return (
      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="py-8 text-center">
          <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-orange-600" />
          <h3 className="text-lg font-medium text-orange-800">Invitation Expired</h3>
          <p className="text-orange-700 mt-2">
            This review invitation has expired. Please contact the editorial office if you wish to participate.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Review Invitation</CardTitle>
              <CardDescription>You have been invited to review the following submission</CardDescription>
            </div>
            <Badge variant={isUrgent ? "destructive" : "secondary"} className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {hoursRemaining}h {minutesRemaining}m remaining
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {isUrgent && (
            <Alert className="bg-red-50 border-red-200">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertTitle className="text-red-800">Invitation Expiring Soon</AlertTitle>
              <AlertDescription className="text-red-700">
                This invitation will expire in less than 4 hours. Please respond soon.
              </AlertDescription>
            </Alert>
          )}

          <div className="p-4 border rounded-lg space-y-4">
            <div>
              <h3 className="font-semibold text-lg">{invitation.submissionTitle}</h3>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline">{invitation.conference}</Badge>
                {invitation.track && <Badge variant="secondary">{invitation.track}</Badge>}
              </div>
            </div>

            <div>
              <Label className="text-muted-foreground">Abstract</Label>
              <p className="text-sm mt-1 line-clamp-4">{invitation.submissionAbstract}</p>
            </div>

            {invitation.keywords.length > 0 && (
              <div>
                <Label className="text-muted-foreground">Keywords</Label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {invitation.keywords.map((keyword, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {invitation.reviewDeadline && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>Review deadline: {new Date(invitation.reviewDeadline).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="p-4 bg-muted rounded-lg space-y-2">
            <h4 className="font-medium">By accepting this invitation, you agree to:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Complete the review within the specified deadline</li>
              <li>Maintain confidentiality of the submission</li>
              <li>Provide constructive and unbiased feedback</li>
              <li>Disclose any potential conflicts of interest</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-3 border-t pt-6">
          <Button variant="outline" onClick={() => setDeclineDialogOpen(true)} disabled={isProcessing}>
            <XCircle className="h-4 w-4 mr-2" />
            Decline
          </Button>
          <Button onClick={handleAccept} disabled={isProcessing}>
            <CheckCircle2 className="h-4 w-4 mr-2" />
            {isProcessing ? "Processing..." : "Accept Invitation"}
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={declineDialogOpen} onOpenChange={setDeclineDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Decline Review Invitation</DialogTitle>
            <DialogDescription>Please provide a reason for declining this invitation.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="decline-reason">
                Reason for Declining <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="decline-reason"
                placeholder="e.g., Conflict of interest, Time constraints, Outside area of expertise..."
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeclineDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDecline} disabled={isProcessing || !declineReason.trim()}>
              {isProcessing ? "Declining..." : "Confirm Decline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

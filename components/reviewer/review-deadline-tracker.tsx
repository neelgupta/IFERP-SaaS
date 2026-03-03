"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Clock, AlertTriangle, CalendarClock, CheckCircle2, Timer } from "lucide-react"

interface ReviewDeadlineTrackerProps {
  reviewId: string
  deadline: Date
  createdAt: Date
  status: string
  onRequestExtension?: (reason: string) => Promise<void>
}

function getDeadlineStatus(deadline: Date): {
  daysRemaining: number
  hoursRemaining: number
  isOverdue: boolean
  isUrgent: boolean
  percentComplete: number
} {
  const now = new Date()
  const deadlineDate = new Date(deadline)
  const diff = deadlineDate.getTime() - now.getTime()

  const daysRemaining = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hoursRemaining = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const isOverdue = diff < 0
  const isUrgent = daysRemaining <= 1 && !isOverdue

  // Calculate progress based on typical 5-day review period
  const totalDays = 5
  const elapsedDays = totalDays - daysRemaining
  const percentComplete = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100))

  return {
    daysRemaining: Math.max(0, daysRemaining),
    hoursRemaining: Math.max(0, hoursRemaining),
    isOverdue,
    isUrgent,
    percentComplete,
  }
}

export function ReviewDeadlineTracker({
  reviewId,
  deadline,
  createdAt,
  status,
  onRequestExtension,
}: ReviewDeadlineTrackerProps) {
  const [deadlineStatus, setDeadlineStatus] = useState(getDeadlineStatus(deadline))
  const [extensionDialogOpen, setExtensionDialogOpen] = useState(false)
  const [extensionReason, setExtensionReason] = useState("")
  const [requesting, setRequesting] = useState(false)

  useEffect(() => {
    // Update every minute
    const interval = setInterval(() => {
      setDeadlineStatus(getDeadlineStatus(deadline))
    }, 60000)

    return () => clearInterval(interval)
  }, [deadline])

  const handleRequestExtension = async () => {
    if (!extensionReason.trim() || !onRequestExtension) return

    setRequesting(true)
    try {
      await onRequestExtension(extensionReason)
      setExtensionDialogOpen(false)
      setExtensionReason("")
    } finally {
      setRequesting(false)
    }
  }

  if (status === "COMPLETED") {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">Review Completed</p>
              <p className="text-sm text-green-700">Thank you for submitting your review</p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card
        className={
          deadlineStatus.isOverdue
            ? "border-red-200 bg-red-50"
            : deadlineStatus.isUrgent
              ? "border-orange-200 bg-orange-50"
              : ""
        }
      >
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Timer className="h-4 w-4" />
              Review Deadline
            </CardTitle>
            {deadlineStatus.isOverdue ? (
              <Badge variant="destructive">Overdue</Badge>
            ) : deadlineStatus.isUrgent ? (
              <Badge variant="default" className="bg-orange-500">
                Urgent
              </Badge>
            ) : (
              <Badge variant="secondary">On Track</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-2">
            {deadlineStatus.isOverdue ? (
              <div>
                <p className="text-3xl font-bold text-red-600">OVERDUE</p>
                <p className="text-sm text-red-700 mt-1">Please complete your review as soon as possible</p>
              </div>
            ) : (
              <div>
                <p className="text-3xl font-bold">
                  {deadlineStatus.daysRemaining > 0
                    ? `${deadlineStatus.daysRemaining}d ${deadlineStatus.hoursRemaining}h`
                    : `${deadlineStatus.hoursRemaining}h`}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Due: {new Date(deadline).toLocaleDateString()} at{" "}
                  {new Date(deadline).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Assigned</span>
              <span>Deadline</span>
            </div>
            <Progress
              value={deadlineStatus.percentComplete}
              className={`h-2 ${deadlineStatus.isOverdue ? "[&>div]:bg-red-500" : deadlineStatus.isUrgent ? "[&>div]:bg-orange-500" : ""}`}
            />
          </div>

          {deadlineStatus.isOverdue && (
            <Alert className="bg-red-100 border-red-300">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertTitle className="text-red-800">Review Overdue</AlertTitle>
              <AlertDescription className="text-red-700">
                Your review is past the deadline. The editorial office has been notified. Please submit your review
                immediately or request an extension.
              </AlertDescription>
            </Alert>
          )}

          {deadlineStatus.isUrgent && !deadlineStatus.isOverdue && (
            <Alert className="bg-orange-100 border-orange-300">
              <Clock className="h-4 w-4 text-orange-600" />
              <AlertTitle className="text-orange-800">Deadline Approaching</AlertTitle>
              <AlertDescription className="text-orange-700">
                Less than 24 hours remaining. Please complete your review soon.
              </AlertDescription>
            </Alert>
          )}

          {onRequestExtension && !deadlineStatus.isOverdue && (
            <Button
              variant="outline"
              size="sm"
              className="w-full bg-transparent"
              onClick={() => setExtensionDialogOpen(true)}
            >
              <CalendarClock className="h-4 w-4 mr-2" />
              Request Extension
            </Button>
          )}
        </CardContent>
      </Card>

      <Dialog open={extensionDialogOpen} onOpenChange={setExtensionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Deadline Extension</DialogTitle>
            <DialogDescription>Explain why you need additional time to complete this review.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-3 bg-muted rounded-lg text-sm">
              <p>
                <strong>Current deadline:</strong> {new Date(deadline).toLocaleDateString()}
              </p>
              <p>
                <strong>Extension granted:</strong> +2 days (typical)
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="extension-reason">
                Reason for Extension <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="extension-reason"
                placeholder="Please explain why you need more time..."
                value={extensionReason}
                onChange={(e) => setExtensionReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExtensionDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRequestExtension} disabled={requesting || !extensionReason.trim()}>
              {requesting ? "Requesting..." : "Request Extension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

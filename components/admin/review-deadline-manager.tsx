"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Clock, AlertTriangle, CheckCircle2, MoreHorizontal, CalendarPlus, Bell } from "lucide-react"

interface ReviewWithDeadline {
  id: string
  reviewerId: string
  reviewerName: string
  reviewerEmail: string
  status: string
  deadline: Date
  createdAt: Date
  extensionRequested?: boolean
  extensionReason?: string
}

interface ReviewDeadlineManagerProps {
  submissionId: string
  submissionTitle: string
  reviews: ReviewWithDeadline[]
  onUpdateDeadline: (reviewId: string, newDeadline: Date) => Promise<void>
  onApproveExtension: (reviewId: string) => Promise<void>
  onSendReminder: (reviewId: string) => Promise<void>
}

function getDeadlineStatus(deadline: Date, status: string) {
  if (status === "COMPLETED") return { label: "Completed", variant: "default" as const, isOverdue: false }

  const now = new Date()
  const diff = new Date(deadline).getTime() - now.getTime()
  const daysRemaining = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (diff < 0) return { label: "Overdue", variant: "destructive" as const, isOverdue: true }
  if (daysRemaining <= 1) return { label: `${daysRemaining}d left`, variant: "secondary" as const, isOverdue: false }
  return { label: `${daysRemaining}d left`, variant: "outline" as const, isOverdue: false }
}

export function ReviewDeadlineManager({
  submissionId,
  submissionTitle,
  reviews,
  onUpdateDeadline,
  onApproveExtension,
  onSendReminder,
}: ReviewDeadlineManagerProps) {
  const [editDeadlineDialog, setEditDeadlineDialog] = useState<{
    open: boolean
    reviewId: string
    currentDeadline: Date
  } | null>(null)
  const [newDeadline, setNewDeadline] = useState("")
  const [processing, setProcessing] = useState<string | null>(null)

  const overdueReviews = reviews.filter((r) => {
    if (r.status === "COMPLETED") return false
    return new Date(r.deadline) < new Date()
  })

  const pendingExtensions = reviews.filter((r) => r.extensionRequested)

  const handleUpdateDeadline = async () => {
    if (!editDeadlineDialog || !newDeadline) return

    setProcessing(editDeadlineDialog.reviewId)
    try {
      await onUpdateDeadline(editDeadlineDialog.reviewId, new Date(newDeadline))
      setEditDeadlineDialog(null)
      setNewDeadline("")
    } finally {
      setProcessing(null)
    }
  }

  const handleApproveExtension = async (reviewId: string) => {
    setProcessing(reviewId)
    try {
      await onApproveExtension(reviewId)
    } finally {
      setProcessing(null)
    }
  }

  const handleSendReminder = async (reviewId: string) => {
    setProcessing(reviewId)
    try {
      await onSendReminder(reviewId)
    } finally {
      setProcessing(null)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Review Deadline Management
              </CardTitle>
              <CardDescription>Track and manage reviewer deadlines for this submission</CardDescription>
            </div>
            <div className="flex gap-2">
              {overdueReviews.length > 0 && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {overdueReviews.length} overdue
                </Badge>
              )}
              {pendingExtensions.length > 0 && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <CalendarPlus className="h-3 w-3" />
                  {pendingExtensions.length} extension request(s)
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {pendingExtensions.length > 0 && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h4 className="font-medium text-yellow-800 mb-2">Extension Requests</h4>
              <div className="space-y-2">
                {pendingExtensions.map((review) => (
                  <div key={review.id} className="flex items-center justify-between p-2 bg-white rounded border">
                    <div>
                      <p className="font-medium text-sm">{review.reviewerName}</p>
                      <p className="text-xs text-muted-foreground">{review.extensionReason}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleApproveExtension(review.id)}
                      disabled={processing === review.id}
                    >
                      {processing === review.id ? "..." : "Approve (+2 days)"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reviewer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Time Left</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No reviewers assigned yet
                  </TableCell>
                </TableRow>
              ) : (
                reviews.map((review) => {
                  const deadlineStatus = getDeadlineStatus(review.deadline, review.status)
                  return (
                    <TableRow key={review.id} className={deadlineStatus.isOverdue ? "bg-red-50" : ""}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{review.reviewerName}</p>
                          <p className="text-sm text-muted-foreground">{review.reviewerEmail}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={review.status === "COMPLETED" ? "default" : "secondary"}>{review.status}</Badge>
                      </TableCell>
                      <TableCell>{new Date(review.deadline).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={deadlineStatus.variant}>
                          {review.status === "COMPLETED" ? (
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Done
                            </span>
                          ) : (
                            deadlineStatus.label
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={processing === review.id}>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setEditDeadlineDialog({
                                  open: true,
                                  reviewId: review.id,
                                  currentDeadline: review.deadline,
                                })
                                setNewDeadline(new Date(review.deadline).toISOString().split("T")[0])
                              }}
                            >
                              <CalendarPlus className="h-4 w-4 mr-2" />
                              Change Deadline
                            </DropdownMenuItem>
                            {review.status !== "COMPLETED" && (
                              <DropdownMenuItem onClick={() => handleSendReminder(review.id)}>
                                <Bell className="h-4 w-4 mr-2" />
                                Send Reminder
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editDeadlineDialog} onOpenChange={() => setEditDeadlineDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Review Deadline</DialogTitle>
            <DialogDescription>Set a new deadline for this reviewer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-deadline">New Deadline</Label>
              <Input
                id="new-deadline"
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDeadlineDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateDeadline} disabled={!newDeadline || processing !== null}>
              {processing ? "Updating..." : "Update Deadline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

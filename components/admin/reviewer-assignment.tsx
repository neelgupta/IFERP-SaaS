"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowLeft, Search, Mail, Wand2, Clock } from "lucide-react"
import { ReviewerInvitationManager } from "./reviewer-invitation-manager"
import type { ReviewerInvitation } from "@/lib/data/submissions"

interface ReviewerAssignmentProps {
  submission: any
  reviewers: any[]
}

export function ReviewerAssignment({ submission, reviewers }: ReviewerAssignmentProps) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [selectedReviewers, setSelectedReviewers] = useState<string[]>([])
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteMessage, setInviteMessage] = useState("")
  const [assigning, setAssigning] = useState(false)
  const [autoAssigning, setAutoAssigning] = useState(false)

  const [invitations, setInvitations] = useState<ReviewerInvitation[]>(submission.reviewerInvitations || [])

  const assignedReviewerIds = submission.reviews.map((r: any) => r.reviewerId)
  const pendingInvitationIds = invitations.filter((i) => i.status === "pending").map((i) => i.reviewerId)

  const filteredReviewers = reviewers.filter((r) => {
    if (assignedReviewerIds.includes(r.id)) return false
    if (pendingInvitationIds.includes(r.id)) return false // Hide reviewers with pending invitations
    if (!search) return true
    const searchLower = search.toLowerCase()
    return (
      r.firstName?.toLowerCase().includes(searchLower) ||
      r.lastName?.toLowerCase().includes(searchLower) ||
      r.email.toLowerCase().includes(searchLower) ||
      r.reviewerProfile?.expertise?.some((e: string) => e.toLowerCase().includes(searchLower))
    )
  })

  const handleSelectReviewer = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedReviewers([...selectedReviewers, id])
    } else {
      setSelectedReviewers(selectedReviewers.filter((r) => r !== id))
    }
  }

  const handleSendInvitations = async () => {
    if (selectedReviewers.length === 0) return

    setAssigning(true)
    try {
      const response = await fetch(`/api/admin/submissions/${submission.id}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerIds: selectedReviewers,
          expiresIn: 24, // hours
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setInvitations([...invitations, ...data.invitations])
        setSelectedReviewers([])
        router.refresh()
      }
    } catch (error) {
      console.error("Failed to send invitations:", error)
    } finally {
      setAssigning(false)
    }
  }

  const handleAutoAssign = async () => {
    setAutoAssigning(true)
    try {
      const response = await fetch(`/api/admin/submissions/${submission.id}/auto-assign`, {
        method: "POST",
      })

      if (response.ok) {
        router.refresh()
      }
    } catch (error) {
      console.error("Failed to auto-assign:", error)
    } finally {
      setAutoAssigning(false)
    }
  }

  const handleInvite = async () => {
    if (!inviteEmail) return

    try {
      const response = await fetch(`/api/admin/reviewers/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          submissionId: submission.id,
          message: inviteMessage,
        }),
      })

      if (response.ok) {
        setInviteDialogOpen(false)
        setInviteEmail("")
        setInviteMessage("")
      }
    } catch (error) {
      console.error("Failed to send invitation:", error)
    }
  }

  const handleResendInvitation = async (invitationId: string) => {
    try {
      const response = await fetch(`/api/admin/submissions/${submission.id}/invitations/${invitationId}/resend`, {
        method: "POST",
      })
      if (response.ok) {
        const updatedInvitation = await response.json()
        setInvitations(invitations.map((i) => (i.id === invitationId ? updatedInvitation : i)))
      }
    } catch (error) {
      console.error("Failed to resend invitation:", error)
    }
  }

  const handleCancelInvitation = async (invitationId: string) => {
    try {
      const response = await fetch(`/api/admin/submissions/${submission.id}/invitations/${invitationId}`, {
        method: "DELETE",
      })
      if (response.ok) {
        setInvitations(invitations.filter((i) => i.id !== invitationId))
      }
    } catch (error) {
      console.error("Failed to cancel invitation:", error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Assign Reviewers</h1>
          <p className="text-muted-foreground">{submission.title}</p>
        </div>
      </div>

      <Alert className="bg-blue-50 border-blue-200">
        <Clock className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-700">
          Reviewer invitations expire after <strong>24 hours</strong>. Reviewers must accept the invitation before it
          expires to be assigned to this submission.
        </AlertDescription>
      </Alert>

      {invitations.length > 0 && (
        <ReviewerInvitationManager
          submissionId={submission.id}
          invitations={invitations}
          onResendInvitation={handleResendInvitation}
          onCancelInvitation={handleCancelInvitation}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Available Reviewers</CardTitle>
                  <CardDescription>Select reviewers to invite to this submission</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setInviteDialogOpen(true)}>
                    <Mail className="h-4 w-4 mr-2" />
                    Invite New
                  </Button>
                  <Button variant="outline" onClick={handleAutoAssign} disabled={autoAssigning}>
                    <Wand2 className="h-4 w-4 mr-2" />
                    {autoAssigning ? "Assigning..." : "Auto-Assign"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email, or expertise..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Reviewer</TableHead>
                    <TableHead>Expertise</TableHead>
                    <TableHead>Workload</TableHead>
                    <TableHead>Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReviewers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No available reviewers found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredReviewers.map((reviewer) => (
                      <TableRow key={reviewer.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedReviewers.includes(reviewer.id)}
                            onCheckedChange={(checked) => handleSelectReviewer(reviewer.id, checked as boolean)}
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              {reviewer.firstName} {reviewer.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">{reviewer.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {reviewer.reviewerProfile?.expertise?.slice(0, 3).map((e: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {e}
                              </Badge>
                            ))}
                            {reviewer.reviewerProfile?.expertise?.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{reviewer.reviewerProfile.expertise.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={
                              reviewer.reviewerProfile?.currentWorkload >= reviewer.reviewerProfile?.maxAssignments
                                ? "text-red-600"
                                : ""
                            }
                          >
                            {reviewer.reviewerProfile?.currentWorkload || 0}/
                            {reviewer.reviewerProfile?.maxAssignments || 5}
                          </span>
                        </TableCell>
                        <TableCell>
                          {reviewer.reviewerProfile?.avgRating
                            ? `${reviewer.reviewerProfile.avgRating.toFixed(1)}/5`
                            : "N/A"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {selectedReviewers.length > 0 && (
                <div className="mt-4 flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <span>{selectedReviewers.length} reviewer(s) selected</span>
                    <Badge variant="outline" className="text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      24hr expiry
                    </Badge>
                  </div>
                  <Button onClick={handleSendInvitations} disabled={assigning}>
                    <Mail className="h-4 w-4 mr-2" />
                    {assigning ? "Sending..." : "Send Invitations"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Currently Assigned</CardTitle>
              <CardDescription>{submission.reviews.length} reviewer(s) assigned</CardDescription>
            </CardHeader>
            <CardContent>
              {submission.reviews.length === 0 ? (
                <p className="text-muted-foreground text-sm">No reviewers assigned yet</p>
              ) : (
                <div className="space-y-3">
                  {submission.reviews.map((review: any) => (
                    <div key={review.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="font-medium text-sm">
                          {review.reviewer.firstName} {review.reviewer.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground">{review.reviewer.email}</p>
                      </div>
                      <Badge
                        variant={
                          review.status === "COMPLETED"
                            ? "default"
                            : review.status === "DECLINED"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {review.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Submission Keywords</CardTitle>
              <CardDescription>For matching with reviewer expertise</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {submission.keywords?.length > 0 ? (
                  submission.keywords.map((keyword: string, i: number) => (
                    <Badge key={i} variant="outline">
                      {keyword}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No keywords specified</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite New Reviewer</DialogTitle>
            <DialogDescription>
              Send an invitation to an external reviewer who is not yet in the system.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Email Address</Label>
              <Input
                type="email"
                placeholder="reviewer@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div>
              <Label>Personal Message (optional)</Label>
              <Textarea
                placeholder="Add a personal note to the invitation..."
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                rows={4}
              />
            </div>
            <Alert className="bg-blue-50 border-blue-200">
              <Clock className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-700 text-sm">
                The invitation will expire in 24 hours.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleInvite} disabled={!inviteEmail}>
              Send Invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

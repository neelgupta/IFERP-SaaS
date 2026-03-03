"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Clock, CheckCircle2, XCircle, AlertTriangle, RefreshCw, Mail, User } from "lucide-react"
import type { ReviewerInvitation, ReviewerInvitationStatus } from "@/lib/data/submissions"

interface ReviewerInvitationManagerProps {
  submissionId: string
  invitations: ReviewerInvitation[]
  onResendInvitation: (invitationId: string) => Promise<void>
  onCancelInvitation: (invitationId: string) => Promise<void>
}

const STATUS_CONFIG: Record<
  ReviewerInvitationStatus,
  {
    label: string
    variant: "default" | "secondary" | "destructive" | "outline"
    icon: React.ReactNode
  }
> = {
  pending: {
    label: "Pending",
    variant: "secondary",
    icon: <Clock className="h-3 w-3" />,
  },
  accepted: {
    label: "Accepted",
    variant: "default",
    icon: <CheckCircle2 className="h-3 w-3" />,
  },
  declined: {
    label: "Declined",
    variant: "destructive",
    icon: <XCircle className="h-3 w-3" />,
  },
  expired: {
    label: "Expired",
    variant: "outline",
    icon: <AlertTriangle className="h-3 w-3" />,
  },
}

function getTimeRemaining(expiresAt: Date): { hours: number; minutes: number; expired: boolean } {
  const now = new Date()
  const expiry = new Date(expiresAt)
  const diff = expiry.getTime() - now.getTime()

  if (diff <= 0) {
    return { hours: 0, minutes: 0, expired: true }
  }

  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  return { hours, minutes, expired: false }
}

function InvitationCard({
  invitation,
  onResend,
  onCancel,
}: {
  invitation: ReviewerInvitation
  onResend: () => void
  onCancel: () => void
}) {
  const [timeRemaining, setTimeRemaining] = useState(getTimeRemaining(invitation.expiresAt))
  const statusConfig = STATUS_CONFIG[invitation.status]

  useEffect(() => {
    if (invitation.status !== "pending") return

    const interval = setInterval(() => {
      setTimeRemaining(getTimeRemaining(invitation.expiresAt))
    }, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [invitation.status, invitation.expiresAt])

  const progressValue = invitation.status === "pending" ? Math.max(0, ((24 - timeRemaining.hours) / 24) * 100) : 100

  return (
    <div className="p-4 border rounded-lg space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
            <User className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">{invitation.reviewerName}</p>
            <p className="text-sm text-muted-foreground">{invitation.reviewerEmail}</p>
          </div>
        </div>
        <Badge variant={statusConfig.variant} className="flex items-center gap-1">
          {statusConfig.icon}
          {statusConfig.label}
        </Badge>
      </div>

      {invitation.status === "pending" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Time remaining</span>
            <span className={timeRemaining.hours < 4 ? "text-orange-600 font-medium" : ""}>
              {timeRemaining.expired ? "Expired" : `${timeRemaining.hours}h ${timeRemaining.minutes}m`}
            </span>
          </div>
          <Progress value={progressValue} className="h-2" />
        </div>
      )}

      {invitation.status === "accepted" && invitation.acceptedAt && (
        <p className="text-sm text-muted-foreground">
          Accepted on {new Date(invitation.acceptedAt).toLocaleDateString()} at{" "}
          {new Date(invitation.acceptedAt).toLocaleTimeString()}
        </p>
      )}

      {invitation.status === "declined" && (
        <div className="text-sm">
          <p className="text-muted-foreground">
            Declined on {invitation.declinedAt ? new Date(invitation.declinedAt).toLocaleDateString() : "N/A"}
          </p>
          {invitation.declineReason && (
            <p className="mt-1 text-muted-foreground italic">Reason: {invitation.declineReason}</p>
          )}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        {(invitation.status === "pending" || invitation.status === "expired") && (
          <>
            <Button variant="outline" size="sm" onClick={onResend}>
              <RefreshCw className="h-3 w-3 mr-1" />
              Resend
            </Button>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <XCircle className="h-3 w-3 mr-1" />
              Cancel
            </Button>
          </>
        )}
        {invitation.status === "declined" && (
          <Button variant="outline" size="sm" onClick={onResend}>
            <Mail className="h-3 w-3 mr-1" />
            Re-invite
          </Button>
        )}
      </div>
    </div>
  )
}

export function ReviewerInvitationManager({
  submissionId,
  invitations,
  onResendInvitation,
  onCancelInvitation,
}: ReviewerInvitationManagerProps) {
  const [processingId, setProcessingId] = useState<string | null>(null)

  const pendingCount = invitations.filter((i) => i.status === "pending").length
  const acceptedCount = invitations.filter((i) => i.status === "accepted").length
  const expiredCount = invitations.filter((i) => i.status === "expired").length
  const declinedCount = invitations.filter((i) => i.status === "declined").length

  const handleResend = async (id: string) => {
    setProcessingId(id)
    try {
      await onResendInvitation(id)
    } finally {
      setProcessingId(null)
    }
  }

  const handleCancel = async (id: string) => {
    setProcessingId(id)
    try {
      await onCancelInvitation(id)
    } finally {
      setProcessingId(null)
    }
  }

  if (invitations.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Reviewer Invitations</CardTitle>
            <CardDescription>Manage pending and past reviewer invitations</CardDescription>
          </div>
          <div className="flex gap-2">
            {pendingCount > 0 && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {pendingCount} pending
              </Badge>
            )}
            {acceptedCount > 0 && (
              <Badge variant="default" className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {acceptedCount} accepted
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {expiredCount > 0 && (
          <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <span className="text-sm text-orange-700">
              {expiredCount} invitation(s) have expired. Consider resending or assigning new reviewers.
            </span>
          </div>
        )}

        <div className="space-y-3">
          {invitations.map((invitation) => (
            <InvitationCard
              key={invitation.id}
              invitation={invitation}
              onResend={() => handleResend(invitation.id)}
              onCancel={() => handleCancel(invitation.id)}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

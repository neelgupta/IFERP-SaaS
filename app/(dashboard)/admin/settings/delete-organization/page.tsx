"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Icons } from "@/components/icons"
import { toast } from "sonner"

interface DeletionRequest {
  id: string
  status: string
  reason: string
  requestedAt: string
  scheduledDeletionAt: string
  requestedByName: string
}

export default function DeleteOrganizationPage() {
  const router = useRouter()
  const { activeRole, userRoles } = useRole()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [existingRequest, setExistingRequest] = useState<DeletionRequest | null>(null)

  const [reason, setReason] = useState("")
  const [confirmText, setConfirmText] = useState("")
  const [acknowledgeDataLoss, setAcknowledgeDataLoss] = useState(false)
  const [acknowledgeBackup, setAcknowledgeBackup] = useState(false)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    fetchExistingRequest()
  }, [userRoles, router])

  const fetchExistingRequest = async () => {
    try {
      const res = await fetch("/api/admin/deletion-requests")
      const data = await res.json()
      setExistingRequest(data.request)
    } catch (error) {
      console.error("Error fetching deletion request:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!acknowledgeDataLoss || !acknowledgeBackup) {
      toast.error("Please acknowledge all terms before proceeding")
      return
    }

    if (confirmText !== "DELETE") {
      toast.error("Please type DELETE to confirm")
      return
    }

    if (reason.trim().length < 10) {
      toast.error("Please provide a detailed reason (at least 10 characters)")
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/deletion-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, acknowledgment: true }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      toast.success(data.message)
      fetchExistingRequest()
      setReason("")
      setConfirmText("")
      setAcknowledgeDataLoss(false)
      setAcknowledgeBackup(false)
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancel = async () => {
    if (!existingRequest) return

    setSubmitting(true)
    try {
      const res = await fetch(`/api/admin/deletion-requests/${existingRequest.id}/cancel`, {
        method: "POST",
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      toast.success(data.message)
      setExistingRequest(null)
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Icons.spinner className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => router.push("/admin/settings")}>
          <Icons.arrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-destructive">Delete Organization</h1>
          <p className="text-muted-foreground">Permanently delete your organization and all associated data</p>
        </div>
      </div>

      {existingRequest ? (
        <Card className="border-amber-500">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Icons.alertTriangle className="h-5 w-5 text-amber-500" />
                Deletion Request Pending
              </CardTitle>
              <Badge variant={existingRequest.status === "APPROVED" ? "destructive" : "secondary"}>
                {existingRequest.status}
              </Badge>
            </div>
            <CardDescription>
              Requested by {existingRequest.requestedByName} on{" "}
              {new Date(existingRequest.requestedAt).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Reason</Label>
              <p className="mt-1">{existingRequest.reason}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Scheduled Deletion Date</Label>
              <p className="mt-1 font-semibold text-destructive">
                {new Date(existingRequest.scheduledDeletionAt).toLocaleDateString()}
              </p>
            </div>
            <Alert>
              <Icons.info className="h-4 w-4" />
              <AlertTitle>Cooling-off Period</AlertTitle>
              <AlertDescription>
                You can cancel this request before the scheduled deletion date. After that, all data will be permanently
                deleted.
              </AlertDescription>
            </Alert>
            {existingRequest.status === "PENDING" && (
              <Button variant="outline" onClick={handleCancel} disabled={submitting}>
                {submitting && <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />}
                Cancel Deletion Request
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Alert variant="destructive">
            <Icons.alertTriangle className="h-4 w-4" />
            <AlertTitle>Warning: This action is irreversible</AlertTitle>
            <AlertDescription>
              Once the cooling-off period ends, all organization data will be permanently deleted including users,
              conferences, submissions, messages, and settings.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle>What will be deleted</CardTitle>
              <CardDescription>
                The following data will be permanently removed after the 30-day cooling-off period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> All users and accounts
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Conferences and sessions
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Paper submissions
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Reviews and decisions
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Messages and contacts
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Newsletter campaigns
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Settings and branding
                </li>
                <li className="flex items-center gap-2">
                  <Icons.x className="h-4 w-4 text-destructive" /> Audit logs
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Request Organization Deletion</CardTitle>
              <CardDescription>Please provide a reason and acknowledge the terms below</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for deletion *</Label>
                <Textarea
                  id="reason"
                  placeholder="Please explain why you want to delete this organization..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="dataLoss"
                    checked={acknowledgeDataLoss}
                    onCheckedChange={(checked) => setAcknowledgeDataLoss(checked as boolean)}
                  />
                  <Label htmlFor="dataLoss" className="text-sm leading-tight cursor-pointer">
                    I understand that all data will be permanently deleted and cannot be recovered
                  </Label>
                </div>
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="backup"
                    checked={acknowledgeBackup}
                    onCheckedChange={(checked) => setAcknowledgeBackup(checked as boolean)}
                  />
                  <Label htmlFor="backup" className="text-sm leading-tight cursor-pointer">
                    I have exported any data I need before proceeding with deletion
                  </Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm">Type DELETE to confirm</Label>
                <Input
                  id="confirm"
                  placeholder="DELETE"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="max-w-[200px]"
                />
              </div>

              <Button
                variant="destructive"
                onClick={handleSubmit}
                disabled={submitting || !acknowledgeDataLoss || !acknowledgeBackup || confirmText !== "DELETE"}
              >
                {submitting && <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />}
                Request Organization Deletion
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

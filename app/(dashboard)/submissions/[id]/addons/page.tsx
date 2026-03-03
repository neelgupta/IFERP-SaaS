"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { ArrowLeft, CheckCircle2, Loader2, FileText, Calendar } from "lucide-react"
import { AddonsSelection } from "@/components/submissions/addons-selection"

interface Submission {
  id: string
  title: string
  status: string
  conferenceId: string
  conferenceName: string
  trackName: string
  createdAt: string
}

export default function SubmissionAddonsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchSubmission()
  }, [id])

  const fetchSubmission = async () => {
    try {
      const response = await fetch(`/api/submissions/${id}`)
      if (response.ok) {
        const data = await response.json()
        setSubmission(data.submission)
      } else {
        toast.error("Failed to load submission")
        router.push("/submissions")
      }
    } catch (error) {
      console.error("Error fetching submission:", error)
      toast.error("Failed to load submission")
    } finally {
      setIsLoading(false)
    }
  }

  const handlePurchaseComplete = () => {
    // Redirect to payment or confirmation page
    router.push(`/submissions/${id}/payment`)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!submission) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Submission not found</p>
        <Button variant="outline" className="mt-4 bg-transparent" onClick={() => router.push("/submissions")}>
          Back to Submissions
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push(`/submissions/${id}`)}
          className="-ml-2"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Submission
        </Button>
      </div>

      {/* Submission Info */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-xl">{submission.title}</CardTitle>
              <CardDescription className="mt-2">
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {submission.conferenceName}
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="h-4 w-4" />
                    {submission.trackName}
                  </span>
                </div>
              </CardDescription>
            </div>
            <Badge
              variant={
                submission.status === "ACCEPTED"
                  ? "default"
                  : submission.status === "SUBMITTED"
                  ? "secondary"
                  : "outline"
              }
            >
              {submission.status}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Success Banner */}
      <Card className="mb-6 border-green-200 bg-green-50">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-green-600" />
            <div>
              <h3 className="font-medium text-green-800">Paper Submitted Successfully!</h3>
              <p className="text-sm text-green-700">
                Your paper has been submitted. You can now add optional services below.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add-ons Selection */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-4">Additional Services</h2>
        <p className="text-muted-foreground mb-6">
          Enhance your conference experience with these optional add-ons. You can always
          purchase these later from your submission dashboard.
        </p>

        <AddonsSelection
          conferenceId={submission.conferenceId}
          submissionId={submission.id}
          onPurchaseComplete={handlePurchaseComplete}
        />
      </div>

      {/* Skip Add-ons */}
      <div className="text-center pb-8">
        <Separator className="mb-6" />
        <Button
          variant="ghost"
          onClick={() => router.push(`/submissions/${id}`)}
        >
          Skip for now, I&apos;ll add these later
        </Button>
      </div>
    </div>
  )
}

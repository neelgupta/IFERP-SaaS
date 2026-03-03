"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { PaperSubmissionModal } from "@/components/campus-partner/paper-submission-modal"
import { UpgradeModal } from "@/components/campus-partner/upgrade-modal"
import { format } from "date-fns"

interface Submission {
  id: string
  title: string
  abstract: string
  status: string
  submittedAt: string
  benefitUsed: boolean
  conference: {
    name: string
    shortName: string
    startDate: string
  }
  track?: {
    name: string
  }
  faculty?: {
    name: string
    email: string
    department: string
  }
  student?: {
    name: string
    email: string
    program: string
  }
  reviews?: Array<{
    id: string
    status: string
    recommendation: string
  }>
}

interface BenefitUsage {
  benefitType: string
  allocated: number
  used: number
  remaining: number
  percentage: number
}

export default function PublicationsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [benefits, setBenefits] = useState<BenefitUsage[]>([])
  const [loading, setLoading] = useState(true)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  // Mock data - replace with actual fetch from context
  const currentPlan: "SPARK" | "RISE" | "EXCEL" | "GLOBAL" = "EXCEL"
  const pricingZone: "ZONE_1" | "ZONE_2" | "ZONE_3" = "ZONE_1"

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)

      const [submissionsRes, benefitsRes] = await Promise.all([
        fetch("/api/campus-partner/submissions"),
        fetch("/api/campus-partner/benefits/usage"),
      ])

      if (submissionsRes.ok) {
        const data = await submissionsRes.json()
        setSubmissions(data.submissions || [])
      }

      if (benefitsRes.ok) {
        const data = await benefitsRes.json()
        setBenefits(data.benefits || [])
      }
    } catch (error) {
      console.error("Failed to fetch data:", error)
    } finally {
      setLoading(false)
    }
  }

  const paperSubmissionsBenefit = benefits.find((b) => b.benefitType === "PAPER_SUBMISSIONS")
  const totalSubmissions = submissions.length
  const underReview = submissions.filter((s) => s.status === "UNDER_REVIEW" || s.status === "SUBMITTED").length
  const accepted = submissions.filter((s) => s.status === "ACCEPTED").length
  const published = submissions.filter((s) => s.status === "PUBLISHED").length

  const statusColors = {
    DRAFT: "secondary" as const,
    SUBMITTED: "secondary" as const,
    UNDER_REVIEW: "secondary" as const,
    REVISION_REQUIRED: "destructive" as const,
    RESUBMITTED: "secondary" as const,
    ACCEPTED: "default" as const,
    PUBLISHED: "default" as const,
    REJECTED: "destructive" as const,
    CAMERA_READY: "default" as const,
  }

  function handleSubmitClick() {
    if (paperSubmissionsBenefit && paperSubmissionsBenefit.remaining <= 0) {
      setShowUpgradeModal(true)
    } else {
      setShowSubmitModal(true)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Publications</h1>
          <p className="text-muted-foreground mt-1">Manage research paper submissions and publications</p>
        </div>
        <Button onClick={handleSubmitClick}>
          <Icons.fileText className="mr-2 h-4 w-4" />
          Submit Paper
          {paperSubmissionsBenefit && (
            <Badge variant="secondary" className="ml-2">
              {paperSubmissionsBenefit.remaining} left
            </Badge>
          )}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
            <Icons.fileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSubmissions}</div>
            {paperSubmissionsBenefit && (
              <p className="text-xs text-muted-foreground mt-1">
                {paperSubmissionsBenefit.remaining} of {paperSubmissionsBenefit.allocated} benefits remaining
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Under Review</CardTitle>
            <Icons.history className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{underReview}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting feedback</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accepted</CardTitle>
            <Icons.fileCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{accepted}</div>
            <p className="text-xs text-muted-foreground mt-1">Pending publication</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Published</CardTitle>
            <Icons.trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{published}</div>
            <p className="text-xs text-muted-foreground mt-1">Successfully published</p>
          </CardContent>
        </Card>
      </div>

      {paperSubmissionsBenefit && paperSubmissionsBenefit.remaining <= 1 && paperSubmissionsBenefit.remaining > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Icons.alertTriangle className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="font-medium text-orange-800">Low Paper Submission Benefits</p>
                  <p className="text-sm text-orange-700">
                    You have {paperSubmissionsBenefit.remaining} paper submission(s) remaining. Upgrade your plan for
                    more.
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowUpgradeModal(true)}>
                View Plans
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Submitted Papers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <LoadingSpinner size="sm" />
              <span className="ml-2 text-muted-foreground">Loading submissions...</span>
            </div>
          ) : submissions.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <Icons.fileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No paper submissions yet</p>
              <p className="text-sm mt-1">Submit papers to conferences using your campus partner benefits</p>
              <Button className="mt-4" onClick={handleSubmitClick}>
                <Icons.fileText className="mr-2 h-4 w-4" />
                Submit Your First Paper
              </Button>
            </div>
          ) : (
            submissions.map((submission) => (
              <div
                key={submission.id}
                className="flex items-start justify-between p-4 rounded-lg border hover:bg-accent"
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className="rounded-lg bg-primary/10 p-2 mt-0.5">
                    <Icons.fileText className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{submission.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {submission.faculty && `Faculty: ${submission.faculty.name}`}
                      {submission.student && `Student: ${submission.student.name}`}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <p className="text-xs text-muted-foreground">
                        {submission.conference.shortName} • Submitted:{" "}
                        {format(new Date(submission.submittedAt), "MMM d, yyyy")}
                      </p>
                      {submission.track && (
                        <Badge variant="outline" className="text-xs">
                          {submission.track.name}
                        </Badge>
                      )}
                      {submission.benefitUsed && (
                        <Badge variant="secondary" className="text-xs">
                          <Icons.sparkles className="h-3 w-3 mr-1" />
                          Benefit Used
                        </Badge>
                      )}
                    </div>
                    {submission.reviews && submission.reviews.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {submission.reviews.length} review(s) • Latest:{" "}
                        {submission.reviews[0].recommendation || "In progress"}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusColors[submission.status as keyof typeof statusColors]}>
                    {submission.status.replace(/_/g, " ")}
                  </Badge>
                  <Button variant="ghost" size="sm">
                    <Icons.arrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <PaperSubmissionModal
        open={showSubmitModal}
        onOpenChange={setShowSubmitModal}
        currentPlan={currentPlan}
        onSuccess={fetchData}
      />

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={currentPlan}
        pricingZone={pricingZone}
      />
    </div>
  )
}

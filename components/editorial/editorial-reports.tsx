"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Download, TrendingUp, Users, FileText, Clock, CheckCircle, XCircle } from "lucide-react"

export function EditorialReports() {
  const submissionStats = {
    total: 156,
    accepted: 52,
    rejected: 28,
    underReview: 38,
    pending: 38,
  }

  const reviewerStats = {
    total: 45,
    active: 32,
    avgReviewTime: 8.5, // days
    avgScore: 6.8,
  }

  const trackStats = [
    { name: "Machine Learning", submissions: 42, accepted: 18, rate: 43 },
    { name: "NLP", submissions: 35, accepted: 14, rate: 40 },
    { name: "Computer Vision", submissions: 28, accepted: 10, rate: 36 },
    { name: "Healthcare AI", submissions: 25, accepted: 8, rate: 32 },
    { name: "Distributed Systems", submissions: 26, accepted: 2, rate: 8 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Editorial Reports</h1>
          <p className="text-muted-foreground">Analytics and insights for the review process</p>
        </div>
        <Button>
          <Download className="h-4 w-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{submissionStats.total}</div>
            <p className="text-xs text-muted-foreground">This conference cycle</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Acceptance Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round((submissionStats.accepted / (submissionStats.accepted + submissionStats.rejected)) * 100)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {submissionStats.accepted} accepted / {submissionStats.rejected} rejected
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Reviewers</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reviewerStats.active}</div>
            <p className="text-xs text-muted-foreground">Out of {reviewerStats.total} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Review Time</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reviewerStats.avgReviewTime} days</div>
            <p className="text-xs text-muted-foreground">Per review completion</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Submission Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Submission Status</CardTitle>
            <CardDescription>Current distribution of submissions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>Accepted</span>
                </div>
                <span className="font-medium">{submissionStats.accepted}</span>
              </div>
              <Progress value={(submissionStats.accepted / submissionStats.total) * 100} className="h-2" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  <span>Rejected</span>
                </div>
                <span className="font-medium">{submissionStats.rejected}</span>
              </div>
              <Progress
                value={(submissionStats.rejected / submissionStats.total) * 100}
                className="h-2 bg-red-100 [&>div]:bg-red-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <span>Under Review</span>
                </div>
                <span className="font-medium">{submissionStats.underReview}</span>
              </div>
              <Progress
                value={(submissionStats.underReview / submissionStats.total) * 100}
                className="h-2 bg-blue-100 [&>div]:bg-blue-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-amber-600" />
                  <span>Pending</span>
                </div>
                <span className="font-medium">{submissionStats.pending}</span>
              </div>
              <Progress
                value={(submissionStats.pending / submissionStats.total) * 100}
                className="h-2 bg-amber-100 [&>div]:bg-amber-600"
              />
            </div>
          </CardContent>
        </Card>

        {/* Track Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Track Performance</CardTitle>
            <CardDescription>Acceptance rates by track</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {trackStats.map((track) => (
                <div key={track.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{track.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {track.accepted}/{track.submissions}
                      </span>
                      <Badge variant={track.rate >= 30 ? "default" : "secondary"}>{track.rate}%</Badge>
                    </div>
                  </div>
                  <Progress value={track.rate} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reviewer Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Reviewer Performance Summary</CardTitle>
          <CardDescription>Aggregate statistics for the reviewer pool</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-4">
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <div className="text-3xl font-bold">{reviewerStats.total}</div>
              <p className="text-sm text-muted-foreground">Total Reviewers</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <div className="text-3xl font-bold">312</div>
              <p className="text-sm text-muted-foreground">Reviews Completed</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <div className="text-3xl font-bold">{reviewerStats.avgScore}</div>
              <p className="text-sm text-muted-foreground">Avg Score Given</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <div className="text-3xl font-bold">94%</div>
              <p className="text-sm text-muted-foreground">On-time Rate</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

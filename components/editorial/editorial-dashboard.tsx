"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { FileText, Users, Clock, CheckCircle, AlertTriangle, TrendingUp, ArrowRight, RefreshCw } from "lucide-react"

interface Stats {
  totalSubmissions: number
  pendingReview: number
  underReview: number
  awaitingDecision: number
  accepted: number
  rejected: number
  activeReviewers: number
  overdueReviews: number
}

interface PendingAction {
  type: string
  count: number
  label: string
}

interface RecentSubmission {
  id: string
  submissionNumber: string
  title: string
  authors: string
  status: string
  reviewers: number
  maxReviewers: number
  submittedAt: string
}

export function EditorialDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([])
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      console.log("[v0] Editorial Dashboard: Fetching stats...")
      const response = await fetch("/api/editorial/stats")
      console.log("[v0] Editorial Dashboard: Response status:", response.status)
      if (!response.ok) {
        throw new Error("Failed to fetch editorial stats")
      }
      const data = await response.json()
      console.log("[v0] Editorial Dashboard: Received data:", data)
      setStats(data.stats)
      setPendingActions(data.pendingActions)
      setRecentSubmissions(data.recentSubmissions)
    } catch (err) {
      console.error("[v0] Editorial Dashboard: Error:", err)
      setError("Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Editorial Dashboard</h1>
            <p className="text-muted-foreground">Overview of submissions and review progress</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Editorial Dashboard</h1>
            <p className="text-muted-foreground">Overview of submissions and review progress</p>
          </div>
        </div>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <p className="text-red-700">{error || "Failed to load data"}</p>
              <Button variant="outline" onClick={fetchData}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const totalInProgress = stats.totalSubmissions - stats.accepted - stats.rejected
  const decisionsPercentage =
    stats.totalSubmissions > 0 ? ((stats.accepted + stats.rejected) / stats.totalSubmissions) * 100 : 0
  const acceptanceRate =
    stats.accepted + stats.rejected > 0 ? (stats.accepted / (stats.accepted + stats.rejected)) * 100 : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Editorial Dashboard</h1>
          <p className="text-muted-foreground">Overview of submissions and review progress</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={fetchData} title="Refresh data">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="outline" asChild>
            <Link href="/editorial/reports">
              <TrendingUp className="h-4 w-4 mr-2" />
              View Reports
            </Link>
          </Button>
          <Button asChild>
            <Link href="/editorial/submissions">View All Submissions</Link>
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSubmissions}</div>
            <p className="text-xs text-muted-foreground">
              {stats.accepted} accepted, {stats.rejected} rejected
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingReview}</div>
            <p className="text-xs text-muted-foreground">Need reviewer assignment</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Awaiting Decision</CardTitle>
            <CheckCircle className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.awaitingDecision}</div>
            <p className="text-xs text-muted-foreground">Reviews completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Reviewers</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeReviewers}</div>
            <p className="text-xs text-muted-foreground">{stats.overdueReviews} overdue reviews</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Actions Alert */}
      {pendingActions.some((a) => a.count > 0) && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              Action Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {pendingActions.map((action) => (
                <div
                  key={action.type}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white border border-amber-200"
                >
                  <div className="text-2xl font-bold text-amber-700">{action.count}</div>
                  <p className="text-sm text-muted-foreground">{action.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state when no pending actions */}
      {!pendingActions.some((a) => a.count > 0) && stats.totalSubmissions === 0 && (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No submissions yet</p>
              <p className="text-sm">Submissions will appear here once authors submit papers.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Submissions */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Submissions</CardTitle>
              <CardDescription>Latest papers requiring attention</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/editorial/submissions">
                View All <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentSubmissions.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>No submissions found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentSubmissions.map((submission) => (
                  <div key={submission.id} className="flex items-start justify-between p-4 rounded-lg border">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{submission.title}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">{submission.authors}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge
                          variant={
                            submission.status === "SUBMITTED" || submission.status === "PENDING_REVIEW"
                              ? "outline"
                              : submission.status === "UNDER_REVIEW"
                                ? "secondary"
                                : submission.status === "ACCEPTED"
                                  ? "default"
                                  : "destructive"
                          }
                        >
                          {submission.status.replace(/_/g, " ")}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {submission.reviewers}/{submission.maxReviewers} reviewers
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs text-muted-foreground">{submission.submittedAt}</span>
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/editorial/submissions/${submission.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Review Progress & Quick Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Review Progress</CardTitle>
              <CardDescription>Current review cycle status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Papers Under Review</span>
                  <span>
                    {stats.underReview}/{totalInProgress || 1}
                  </span>
                </div>
                <Progress value={totalInProgress > 0 ? (stats.underReview / totalInProgress) * 100 : 0} />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Decisions Made</span>
                  <span>
                    {stats.accepted + stats.rejected}/{stats.totalSubmissions || 1}
                  </span>
                </div>
                <Progress value={decisionsPercentage} className="bg-green-100" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Acceptance Rate</span>
                  <span>{Math.round(acceptanceRate)}%</span>
                </div>
                <Progress value={acceptanceRate} className="bg-blue-100" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/editorial/submissions?status=SUBMITTED">
                  <Clock className="h-4 w-4 mr-2" />
                  Assign Reviewers
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/editorial/decisions">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Make Decisions
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/editorial/reviewers">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Reviewers
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/editorial/camera-ready">
                  <FileText className="h-4 w-4 mr-2" />
                  Camera Ready
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

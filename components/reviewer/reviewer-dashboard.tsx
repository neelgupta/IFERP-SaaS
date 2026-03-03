"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ClipboardList, CheckCircle, Clock, AlertTriangle, FileText, Calendar, Star } from "lucide-react"

interface ReviewerStats {
  pendingReviews: number
  inProgressReviews: number
  completedReviews: number
  overdueReviews: number
  totalReviews: number
  avgRating: number | null
  currentWorkload: number
  maxAssignments: number
}

interface PendingReview {
  id: string
  status: string
  deadline: string | null
  submission: {
    id: string
    title: string
    type: string
    conference: {
      shortName: string
    }
  }
}

export function ReviewerDashboard({ userId }: { userId: string }) {
  const [stats, setStats] = useState<ReviewerStats | null>(null)
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const response = await fetch("/api/reviewer/dashboard")
      if (response.ok) {
        const data = await response.json()
        setStats(data.stats)
        setPendingReviews(data.pendingReviews)
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const workloadPercentage = stats ? (stats.currentWorkload / stats.maxAssignments) * 100 : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reviewer Dashboard</h1>
        <p className="text-muted-foreground">Manage your review assignments and track progress</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.pendingReviews || 0}</div>
            <p className="text-xs text-muted-foreground">Awaiting your review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <ClipboardList className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.inProgressReviews || 0}</div>
            <p className="text-xs text-muted-foreground">Currently reviewing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.completedReviews || 0}</div>
            <p className="text-xs text-muted-foreground">Reviews submitted</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.overdueReviews || 0}</div>
            <p className="text-xs text-muted-foreground">Past deadline</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Pending Assignments</CardTitle>
              <CardDescription>Papers waiting for your review</CardDescription>
            </CardHeader>
            <CardContent>
              {pendingReviews.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending reviews</p>
                  <p className="text-sm">You're all caught up!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingReviews.map((review) => (
                    <div key={review.id} className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <h4 className="font-medium truncate">{review.submission.title}</h4>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {review.submission.conference.shortName}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {review.submission.type.replace(/_/g, " ")}
                          </Badge>
                          <Badge variant={review.status === "PENDING" ? "outline" : "secondary"} className="text-xs">
                            {review.status}
                          </Badge>
                        </div>
                        {review.deadline && (
                          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Due: {new Date(review.deadline).toLocaleDateString()}
                            {new Date(review.deadline) < new Date() && (
                              <Badge variant="destructive" className="ml-2 text-xs">
                                Overdue
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                      <Button asChild>
                        <Link href={`/reviewer/assignments/${review.id}`}>Start Review</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              {pendingReviews.length > 0 && (
                <div className="mt-4">
                  <Button variant="outline" className="w-full bg-transparent" asChild>
                    <Link href="/reviewer/assignments">View All Assignments</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Workload</CardTitle>
              <CardDescription>Current assignment capacity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Assignments</span>
                <span className="font-medium">
                  {stats?.currentWorkload || 0} / {stats?.maxAssignments || 5}
                </span>
              </div>
              <Progress value={workloadPercentage} />
              <p className="text-xs text-muted-foreground">
                {workloadPercentage >= 100
                  ? "You're at full capacity"
                  : `${stats?.maxAssignments - (stats?.currentWorkload || 0)} slots available`}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Performance</CardTitle>
              <CardDescription>Review statistics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Total Reviews</span>
                <span className="font-medium">{stats?.totalReviews || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Average Rating</span>
                <div className="flex items-center gap-1">
                  <span className="font-medium">{stats?.avgRating ? stats.avgRating.toFixed(1) : "N/A"}</span>
                  {stats?.avgRating && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Completion Rate</span>
                <span className="font-medium">
                  {stats?.totalReviews ? Math.round(((stats.completedReviews || 0) / stats.totalReviews) * 100) : 0}%
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/reviewer/assignments">
                  <ClipboardList className="h-4 w-4 mr-2" />
                  View All Assignments
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/reviewer/completed">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Completed Reviews
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent" asChild>
                <Link href="/profile">
                  <Star className="h-4 w-4 mr-2" />
                  Update Expertise
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

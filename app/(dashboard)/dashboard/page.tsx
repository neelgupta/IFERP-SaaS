"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import Link from "next/link"
import { formatDate } from "@/lib/date-utils"
import { useProfile } from "@/hooks/useProfile"
import { FileText, Clock, CheckCircle, AlertTriangle, Zap, Circle } from "lucide-react"
import { useRole } from "@/lib/contexts/role-context"
import { ReviewerDashboard } from "@/components/reviewer/reviewer-dashboard"
import { AdminDashboard } from "@/components/admin/admin-dashboard"
import { EventManagerDashboard } from "@/components/event-ops/event-ops-dashboard"
import { EditorialDashboard } from "@/components/editorial/editorial-dashboard"

export default function DashboardPage() {
  const { profile } = useProfile()
  const firstName = profile.firstName || "Author"
  const { activeRole } = useRole()

  // Demo data for preview
  const stats = {
    total: 5,
    draft: 1,
    underReview: 3,
    accepted: 1,
    rejected: 0,
    revisionRequired: 0,
  }

  const recentSubmissions = [
    {
      id: "0001", // Updated to paperId format
      title: "Machine Learning Approaches for Academic Paper Classification",
      conference: { shortName: "ICML 2025" },
      status: "UNDER_REVIEW" as const,
      createdAt: new Date("2025-01-15"),
    },
    {
      id: "0002", // Updated to paperId format
      title: "Deep Neural Networks in Natural Language Processing",
      conference: { shortName: "ACL 2025" },
      status: "ACCEPTED" as const,
      createdAt: new Date("2025-01-10"),
    },
    {
      id: "0003", // Updated to paperId format
      title: "Blockchain Applications in Academic Publishing",
      conference: { shortName: "IEEE 2025" },
      status: "UNDER_REVIEW" as const,
      createdAt: new Date("2025-01-05"),
    },
  ]

  const notifications = [
    {
      id: "1",
      title: "Review Completed",
      message: "Your paper has received all reviews",
      createdAt: new Date(),
    },
    {
      id: "2",
      title: "Deadline Reminder",
      message: "Camera-ready submission due in 3 days",
      createdAt: new Date(Date.now() - 86400000),
    },
  ]

  const upcomingDeadlines = [
    {
      id: "1",
      title: "Camera-ready Submission",
      conference: "ICML 2025",
      date: new Date("2025-02-15"),
      type: "camera-ready",
    },
    {
      id: "2",
      title: "Registration Deadline",
      conference: "ACL 2025",
      date: new Date("2025-02-20"),
      type: "registration",
    },
    {
      id: "3",
      title: "Abstract Submission",
      conference: "NeurIPS 2025",
      date: new Date("2025-03-01"),
      type: "submission",
    },
  ]

  const pendingActions = [
    {
      id: "1",
      title: "Complete Registration",
      description: "Register for ICML 2025 conference",
      priority: "high",
      link: "/checkout",
    },
    {
      id: "2",
      title: "Upload Camera-ready",
      description: "Submit final version for ACL 2025",
      priority: "medium",
      link: "/submissions/0002", // Updated to paperId format
    },
  ]

  const paymentStatus = {
    pending: 1,
    completed: 2,
    total: 450,
  }

  const statCards = [
    {
      title: "Total Submissions",
      value: stats.total,
      icon: <FileText className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />,
      bgColor: "bg-primary/10",
    },
    {
      title: "Under Review",
      value: stats.underReview,
      icon: <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600" />,
      bgColor: "bg-yellow-100",
    },
    {
      title: "Accepted",
      value: stats.accepted,
      icon: <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />,
      bgColor: "bg-green-100",
    },
    {
      title: "Needs Revision",
      value: stats.revisionRequired,
      icon: <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />,
      bgColor: "bg-orange-100",
    },
  ]

  const getDaysUntil = (date: Date) => {
    const now = new Date()
    const diffTime = date.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  if (activeRole === "EVENT_OPS" || activeRole === "EVENT_MANAGER") {
    return <EventManagerDashboard />
  }

  if (activeRole === "REVIEWER") {
    return <ReviewerDashboard userId="demo-user" />
  }

  if (activeRole === "ADMIN") {
    return <AdminDashboard />
  }

  if (activeRole === "EDITORIAL") {
    return <EditorialDashboard />
  }

  // Default to Author dashboard
  return (
    <div className="space-y-8 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Welcome back, {firstName}</h1>
          <p className="text-muted-foreground">{"Here's an overview of your submissions"}</p>
        </div>
        <Link href="/submissions/new">
          <Button className="w-full sm:w-auto">+ New Submission</Button>
        </Link>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="py-0">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className={`p-2 sm:p-3 rounded-lg ${stat.bgColor}`}>{stat.icon}</div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-xl sm:text-2xl font-bold">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {pendingActions.length > 0 && (
        <Card className="border-orange-200 bg-orange-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-orange-700">
              <Zap className="h-5 w-5" /> Pending Actions
            </CardTitle>
            <CardDescription>Items that require your attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {pendingActions.map((action) => (
                <Link key={action.id} href={action.link}>
                  <div
                    className={`flex items-center gap-3 p-3 rounded-lg border bg-white hover:bg-muted/50 transition-colors ${action.priority === "high" ? "border-red-200" : "border-orange-200"}`}
                  >
                    <div className={`p-2 rounded-full ${action.priority === "high" ? "bg-red-100" : "bg-orange-100"}`}>
                      <Circle
                        className={`h-3 w-3 fill-current ${action.priority === "high" ? "text-red-500" : "text-orange-500"}`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{action.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{action.description}</p>
                    </div>
                    <span className="text-muted-foreground">→</span>
                  </div>
                </Link>
              ))}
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
              <CardDescription>Your latest paper submissions</CardDescription>
            </div>
            <Link href="/submissions">
              <Button variant="ghost" size="sm">
                View All →
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentSubmissions.map((submission) => (
                <Link key={submission.id} href={`/submissions/${submission.id}`} className="block">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors gap-2">
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="font-medium truncate pr-4">{submission.title}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{submission.conference.shortName}</span>
                        <span>•</span>
                        <span>{formatDate(submission.createdAt)}</span>
                      </div>
                    </div>
                    <StatusBadge status={submission.status} />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Recent updates</CardDescription>
            </div>
            <Link href="/notifications">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {notifications.map((notification) => (
                <div key={notification.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="p-2 rounded-full bg-primary/10">
                    <span>🔔</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{notification.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{notification.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(notification.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>Important dates to remember</CardDescription>
            </div>
            <Link href="/calendar">
              <Button variant="ghost" size="sm">
                View Calendar
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingDeadlines.map((deadline) => {
                const daysUntil = getDaysUntil(deadline.date)
                const isUrgent = daysUntil <= 7
                return (
                  <div key={deadline.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${isUrgent ? "bg-red-100" : "bg-blue-100"}`}>
                        <span>
                          {deadline.type === "submission" ? "📝" : deadline.type === "registration" ? "🎫" : "📎"}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-sm">{deadline.title}</p>
                        <p className="text-xs text-muted-foreground">{deadline.conference}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-medium ${isUrgent ? "text-red-600" : "text-muted-foreground"}`}>
                        {daysUntil} days
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(deadline.date)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Payment & Registration Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Payment Status</CardTitle>
              <CardDescription>Registration and fees</CardDescription>
            </div>
            <Link href="/payments">
              <Button variant="ghost" size="sm">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                  <p className="text-2xl font-bold text-green-600">{paymentStatus.completed}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                  <p className="text-2xl font-bold text-yellow-600">{paymentStatus.pending}</p>
                  <p className="text-xs text-muted-foreground">Pending</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <p className="text-2xl font-bold text-blue-600">${paymentStatus.total}</p>
                  <p className="text-xs text-muted-foreground">Total Paid</p>
                </div>
              </div>
              <div className="p-3 rounded-lg border bg-muted/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">ICML 2025 Registration</span>
                  <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-700">Pending</span>
                </div>
                <p className="text-xs text-muted-foreground">Early bird deadline: Feb 15, 2025</p>
                <Link href="/checkout">
                  <Button size="sm" className="mt-2 w-full">
                    Complete Payment
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Link href="/submissions/new">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="p-2 sm:p-3 rounded-lg bg-primary/10">
                  <span className="text-lg sm:text-xl">📤</span>
                </div>
                <div>
                  <p className="font-medium text-sm sm:text-base">New Submission</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">Submit a paper</p>
                </div>
              </div>
            </Link>
            <Link href="/submissions?status=DRAFT">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="p-2 sm:p-3 rounded-lg bg-muted">
                  <span className="text-lg sm:text-xl">📝</span>
                </div>
                <div>
                  <p className="font-medium text-sm sm:text-base">Drafts</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">{stats.draft} draft(s)</p>
                </div>
              </div>
            </Link>
            <Link href="/certificates">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="p-2 sm:p-3 rounded-lg bg-green-100">
                  <span className="text-lg sm:text-xl">🏆</span>
                </div>
                <div>
                  <p className="font-medium text-sm sm:text-base">Certificates</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">View & download</p>
                </div>
              </div>
            </Link>
            <Link href="/profile">
              <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="p-2 sm:p-3 rounded-lg bg-blue-100">
                  <span className="text-lg sm:text-xl">👤</span>
                </div>
                <div>
                  <p className="font-medium text-sm sm:text-base">Profile</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">Update details</p>
                </div>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

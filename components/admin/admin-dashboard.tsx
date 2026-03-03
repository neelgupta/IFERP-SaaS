"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Users, CheckCircle, Clock, TrendingUp, AlertTriangle, Calendar, DollarSign } from "lucide-react"
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  Legend,
} from "recharts"
import { mockAdminDashboardStats } from "@/lib/data/admin-dashboard-stats"

interface DashboardStats {
  totalSubmissions: number
  pendingReviews: number
  acceptedPapers: number
  activeReviewers: number
  totalRevenue: number
  activeConferences: number
  overdueReviews: number
  recentSubmissions: number
}

interface SubmissionsByStatus {
  label: string
  count: number
  color: string
}

interface SubmissionsTrend {
  month: string
  submitted: number
  underReview: number
  accepted: number
  rejected: number
  revisionRequired: number
}

interface PipelineStage {
  stage: string
  count: number
}

interface ConferenceStats {
  name: string
  total: number
  draft: number
  submitted: number
  underReview: number
  revisionRequired: number
  resubmitted: number
  accepted: number
  rejected: number
  cameraReady: number
  published: number
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"]

export function AdminDashboard() {
  console.log("[v0] AdminDashboard: Component rendering")

  const stats = mockAdminDashboardStats.overview
  const submissionsByStatus = mockAdminDashboardStats.submissionsByStatus
  const submissionsTrend = mockAdminDashboardStats.submissionTrend
  const pipeline = mockAdminDashboardStats.pipeline
  const byConference = mockAdminDashboardStats.byConference
  const [loading, setLoading] = useState(false)

  const statsCards = [
    {
      title: "Total Submissions",
      value: stats.totalSubmissions,
      icon: FileText,
      description: "All time submissions",
      color: "text-blue-600",
    },
    {
      title: "Pending Reviews",
      value: stats.pendingReviews,
      icon: Clock,
      description: "Awaiting reviewer action",
      color: "text-yellow-600",
    },
    {
      title: "Accepted Papers",
      value: stats.acceptedPapers,
      icon: CheckCircle,
      description: "Papers accepted",
      color: "text-green-600",
    },
    {
      title: "Active Reviewers",
      value: stats.activeReviewers,
      icon: Users,
      description: "Currently assigned",
      color: "text-indigo-600",
    },
    {
      title: "Total Revenue",
      value: `$${stats.totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      description: "From all conferences",
      color: "text-emerald-600",
    },
    {
      title: "Active Conferences",
      value: stats.activeConferences,
      icon: Calendar,
      description: "Currently running",
      color: "text-cyan-600",
    },
    {
      title: "Overdue Reviews",
      value: stats.overdueReviews,
      icon: AlertTriangle,
      description: "Past deadline",
      color: "text-red-600",
    },
    {
      title: "Recent Submissions",
      value: stats.recentSubmissions,
      icon: TrendingUp,
      description: "Last 7 days",
      color: "text-orange-600",
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Overview of the conference management system</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Submissions by Status</CardTitle>
            <CardDescription>Distribution across all 9 submission stages</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={submissionsByStatus}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                    nameKey="label"
                  >
                    {submissionsByStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submission Trend</CardTitle>
            <CardDescription>Last 6 months by status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={submissionsTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="submitted" stroke="#3B82F6" strokeWidth={2} name="Submitted" />
                  <Line type="monotone" dataKey="underReview" stroke="#F59E0B" strokeWidth={2} name="Under Review" />
                  <Line type="monotone" dataKey="accepted" stroke="#10B981" strokeWidth={2} name="Accepted" />
                  <Line type="monotone" dataKey="rejected" stroke="#DC2626" strokeWidth={2} name="Rejected" />
                  <Line
                    type="monotone"
                    dataKey="revisionRequired"
                    stroke="#EF4444"
                    strokeWidth={2}
                    name="Revision Required"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Review Pipeline</CardTitle>
          <CardDescription>Submissions flowing through the review process</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipeline} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="stage" type="category" width={120} />
                <Tooltip />
                <Bar dataKey="count" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Breakdown by Conference</CardTitle>
          <CardDescription>Submission statistics for each active conference</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2 font-medium">Conference</th>
                  <th className="text-center py-2 px-2 font-medium">Total</th>
                  <th className="text-center py-2 px-2 font-medium">Draft</th>
                  <th className="text-center py-2 px-2 font-medium">Submitted</th>
                  <th className="text-center py-2 px-2 font-medium">Under Review</th>
                  <th className="text-center py-2 px-2 font-medium">Revision Req.</th>
                  <th className="text-center py-2 px-2 font-medium">Resubmitted</th>
                  <th className="text-center py-2 px-2 font-medium">Accepted</th>
                  <th className="text-center py-2 px-2 font-medium">Rejected</th>
                  <th className="text-center py-2 px-2 font-medium">Camera Ready</th>
                  <th className="text-center py-2 px-2 font-medium">Published</th>
                </tr>
              </thead>
              <tbody>
                {byConference.map((conf) => (
                  <tr key={conf.name} className="border-b hover:bg-muted/50">
                    <td className="py-2 px-2 font-medium">{conf.name}</td>
                    <td className="text-center py-2 px-2">{conf.total}</td>
                    <td className="text-center py-2 px-2 text-muted-foreground">{conf.draft}</td>
                    <td className="text-center py-2 px-2 text-blue-600">{conf.submitted}</td>
                    <td className="text-center py-2 px-2 text-yellow-600">{conf.underReview}</td>
                    <td className="text-center py-2 px-2 text-red-600">{conf.revisionRequired}</td>
                    <td className="text-center py-2 px-2 text-purple-600">{conf.resubmitted}</td>
                    <td className="text-center py-2 px-2 text-green-600">{conf.accepted}</td>
                    <td className="text-center py-2 px-2 text-red-700">{conf.rejected}</td>
                    <td className="text-center py-2 px-2 text-cyan-600">{conf.cameraReady}</td>
                    <td className="text-center py-2 px-2 text-teal-600">{conf.published}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="submissions">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="submissions">Submissions</TabsTrigger>
              <TabsTrigger value="reviewers">Reviewers</TabsTrigger>
              <TabsTrigger value="conferences">Conferences</TabsTrigger>
              <TabsTrigger value="system">System</TabsTrigger>
            </TabsList>
            <TabsContent value="submissions" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <QuickActionCard
                  title="Pending Review"
                  description="Submissions awaiting assignment"
                  href="/admin/submissions?status=UNDER_REVIEW"
                />
                <QuickActionCard
                  title="Revision Required"
                  description="Submissions needing author revision"
                  href="/admin/submissions?status=REVISION_REQUIRED"
                />
                <QuickActionCard
                  title="Ready for Decision"
                  description="Reviews completed, awaiting decision"
                  href="/admin/submissions?status=UNDER_REVIEW&reviewComplete=true"
                />
              </div>
            </TabsContent>
            <TabsContent value="reviewers" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <QuickActionCard
                  title="Invite Reviewers"
                  description="Send new reviewer invitations"
                  href="/admin/reviewers/invite"
                />
                <QuickActionCard
                  title="Overdue Reviews"
                  description="Reviews past their deadline"
                  href="/admin/reviewers?overdue=true"
                />
                <QuickActionCard
                  title="Reviewer Workload"
                  description="View and balance assignments"
                  href="/admin/reviewers/workload"
                />
              </div>
            </TabsContent>
            <TabsContent value="conferences" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <QuickActionCard
                  title="Create Conference"
                  description="Set up a new conference"
                  href="/admin/conferences/new"
                />
                <QuickActionCard
                  title="Manage Deadlines"
                  description="Update conference deadlines"
                  href="/admin/conferences?tab=deadlines"
                />
                <QuickActionCard
                  title="Session Scheduling"
                  description="Manage presentation sessions"
                  href="/admin/sessions"
                />
              </div>
            </TabsContent>
            <TabsContent value="system" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <QuickActionCard title="Database Seeding" description="Seed demo data" href="/admin/seed" />
                <QuickActionCard
                  title="Email Templates"
                  description="Manage notification emails"
                  href="/admin/settings/emails"
                />
                <QuickActionCard title="Audit Log" description="View system activity" href="/admin/audit" />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

function QuickActionCard({
  title,
  description,
  href,
}: {
  title: string
  description: string
  href: string
}) {
  return (
    <a href={href} className="block p-4 rounded-lg border hover:bg-muted transition-colors">
      <h4 className="font-medium">{title}</h4>
      <p className="text-sm text-muted-foreground">{description}</p>
    </a>
  )
}

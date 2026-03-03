"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, ClipboardList, Trophy, TrendingUp, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

export default function StudentDashboard() {
  const stats = {
    enrolledCourses: 5,
    pendingAssignments: 3,
    achievements: 8,
    gpa: 3.7,
    completedAssignments: 42,
    totalAssignments: 45,
  }

  const upcomingAssignments = [
    { title: "ML Final Project", course: "Machine Learning", dueDate: "2025-01-15", priority: "HIGH" },
    { title: "Database Design Report", course: "Database Systems", dueDate: "2025-01-18", priority: "MEDIUM" },
    { title: "Algorithm Analysis", course: "Data Structures", dueDate: "2025-01-20", priority: "LOW" },
  ]

  const recentAchievements = [
    { title: "Perfect Attendance", icon: "🎯", earnedDate: "2 days ago" },
    { title: "Assignment Master", icon: "📚", earnedDate: "1 week ago" },
    { title: "Quick Learner", icon: "⚡", earnedDate: "2 weeks ago" },
  ]

  const getPriorityColor = (priority: string) => {
    const colors = {
      HIGH: "bg-red-100 text-red-700 border-red-300",
      MEDIUM: "bg-yellow-100 text-yellow-700 border-yellow-300",
      LOW: "bg-blue-100 text-blue-700 border-blue-300",
    }
    return colors[priority as keyof typeof colors]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Student Dashboard</h1>
        <p className="text-muted-foreground">Track your academic progress and achievements</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Enrolled Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">{stats.enrolledCourses}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-orange-600" />
              <div className="text-2xl font-bold">{stats.pendingAssignments}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Achievements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-600" />
              <div className="text-2xl font-bold">{stats.achievements}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Current GPA</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold">{stats.gpa}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Assignments</CardTitle>
            <CardDescription>Deadlines approaching soon</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingAssignments.map((assignment, idx) => (
                <div key={idx} className="flex items-center justify-between pb-3 border-b last:border-0">
                  <div className="flex-1">
                    <div className="font-medium">{assignment.title}</div>
                    <div className="text-sm text-muted-foreground">{assignment.course}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(assignment.dueDate).toLocaleDateString()}
                    </div>
                    <Badge className={getPriorityColor(assignment.priority)}>{assignment.priority}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Achievements</CardTitle>
            <CardDescription>Badges and milestones earned</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAchievements.map((achievement, idx) => (
                <div key={idx} className="flex items-center gap-3 pb-3 border-b last:border-0">
                  <div className="text-2xl">{achievement.icon}</div>
                  <div className="flex-1">
                    <div className="font-medium">{achievement.title}</div>
                    <div className="text-xs text-muted-foreground">{achievement.earnedDate}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assignment Progress</CardTitle>
          <CardDescription>
            {stats.completedAssignments} of {stats.totalAssignments} assignments completed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={(stats.completedAssignments / stats.totalAssignments) * 100} className="h-2" />
          <div className="mt-2 text-sm text-muted-foreground">
            {Math.round((stats.completedAssignments / stats.totalAssignments) * 100)}% complete
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

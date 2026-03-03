"use client"

import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import {
  ArrowLeft,
  Mail,
  Building2,
  GraduationCap,
  Calendar,
  CheckCircle,
  XCircle,
  BookOpen,
  Award,
  FileText,
  Clock,
  Trophy,
  Star,
} from "lucide-react"

// Mock student data
const studentsData: Record<
  string,
  {
    id: string
    name: string
    email: string
    institution: string
    program: string
    department: string
    year: string
    isActivated: boolean
    coursesEnrolled: number
    achievementsCount: number
    joinedDate: string
    phone?: string
    resumeBuilderUsed: boolean
    courses: Array<{
      id: string
      name: string
      progress: number
      status: "completed" | "in-progress" | "not-started"
      completedDate?: string
    }>
    achievements: Array<{
      id: string
      name: string
      description: string
      earnedDate: string
      type: "badge" | "certificate"
    }>
    submissions: Array<{
      id: string
      title: string
      type: string
      submittedDate: string
      status: "accepted" | "pending" | "revision"
    }>
    activities: Array<{
      id: string
      action: string
      description: string
      date: string
    }>
  }
> = {
  "1": {
    id: "1",
    name: "John Smith",
    email: "john.smith@student.edu",
    institution: "Tech University",
    program: "Computer Science",
    department: "School of Engineering",
    year: "3rd Year",
    isActivated: true,
    coursesEnrolled: 5,
    achievementsCount: 3,
    joinedDate: "2024-09-01",
    phone: "+1 (555) 123-4567",
    resumeBuilderUsed: true,
    courses: [
      {
        id: "c1",
        name: "Introduction to Machine Learning",
        progress: 100,
        status: "completed",
        completedDate: "2024-11-15",
      },
      {
        id: "c2",
        name: "Data Structures & Algorithms",
        progress: 100,
        status: "completed",
        completedDate: "2024-10-20",
      },
      { id: "c3", name: "Web Development Fundamentals", progress: 75, status: "in-progress" },
      { id: "c4", name: "Cloud Computing Basics", progress: 45, status: "in-progress" },
      { id: "c5", name: "Cybersecurity Essentials", progress: 0, status: "not-started" },
    ],
    achievements: [
      {
        id: "a1",
        name: "Course Completer",
        description: "Completed first course",
        earnedDate: "2024-10-20",
        type: "badge",
      },
      {
        id: "a2",
        name: "ML Enthusiast",
        description: "Completed Machine Learning course",
        earnedDate: "2024-11-15",
        type: "certificate",
      },
      {
        id: "a3",
        name: "Quick Learner",
        description: "Completed 2 courses in one month",
        earnedDate: "2024-11-15",
        type: "badge",
      },
    ],
    submissions: [
      {
        id: "s1",
        title: "AI in Healthcare: A Review",
        type: "Research Paper",
        submittedDate: "2024-12-01",
        status: "pending",
      },
      {
        id: "s2",
        title: "Smart Campus App Prototype",
        type: "Project",
        submittedDate: "2024-11-20",
        status: "accepted",
      },
    ],
    activities: [
      {
        id: "act1",
        action: "Course Progress",
        description: "Reached 75% in Web Development Fundamentals",
        date: "2024-12-10",
      },
      {
        id: "act2",
        action: "Paper Submitted",
        description: "Submitted 'AI in Healthcare: A Review'",
        date: "2024-12-01",
      },
      {
        id: "act3",
        action: "Achievement Earned",
        description: "Earned 'ML Enthusiast' certificate",
        date: "2024-11-15",
      },
      {
        id: "act4",
        action: "Course Completed",
        description: "Completed Introduction to Machine Learning",
        date: "2024-11-15",
      },
    ],
  },
  "2": {
    id: "2",
    name: "Emma Williams",
    email: "emma.w@college.edu",
    institution: "State College",
    program: "Engineering",
    department: "Mechanical Engineering",
    year: "2nd Year",
    isActivated: true,
    coursesEnrolled: 4,
    achievementsCount: 2,
    joinedDate: "2024-09-05",
    phone: "+1 (555) 234-5678",
    resumeBuilderUsed: false,
    courses: [
      { id: "c1", name: "Engineering Mathematics", progress: 100, status: "completed", completedDate: "2024-10-30" },
      { id: "c2", name: "CAD Design Basics", progress: 60, status: "in-progress" },
      { id: "c3", name: "Thermodynamics", progress: 30, status: "in-progress" },
      { id: "c4", name: "Materials Science", progress: 0, status: "not-started" },
    ],
    achievements: [
      {
        id: "a1",
        name: "First Steps",
        description: "Enrolled in first course",
        earnedDate: "2024-09-05",
        type: "badge",
      },
      {
        id: "a2",
        name: "Math Whiz",
        description: "Completed Engineering Mathematics with distinction",
        earnedDate: "2024-10-30",
        type: "certificate",
      },
    ],
    submissions: [
      {
        id: "s1",
        title: "Sustainable Energy Solutions",
        type: "Research Paper",
        submittedDate: "2024-11-15",
        status: "revision",
      },
    ],
    activities: [
      { id: "act1", action: "Course Progress", description: "Started Materials Science course", date: "2024-12-05" },
      {
        id: "act2",
        action: "Revision Requested",
        description: "Paper needs revision: Sustainable Energy Solutions",
        date: "2024-11-25",
      },
      { id: "act3", action: "Achievement Earned", description: "Earned 'Math Whiz' certificate", date: "2024-10-30" },
    ],
  },
  "3": {
    id: "3",
    name: "Michael Brown",
    email: "m.brown@university.edu",
    institution: "Research Institute",
    program: "Physics",
    department: "Department of Physics",
    year: "4th Year",
    isActivated: false,
    coursesEnrolled: 0,
    achievementsCount: 0,
    joinedDate: "2025-01-10",
    resumeBuilderUsed: false,
    courses: [],
    achievements: [],
    submissions: [],
    activities: [{ id: "act1", action: "Account Created", description: "Joined the platform", date: "2025-01-10" }],
  },
}

export default function StudentProfilePage() {
  const params = useParams()
  const router = useRouter()
  const studentId = params.id as string

  const student = studentsData[studentId]

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <h2 className="text-xl font-semibold">Student not found</h2>
        <Button onClick={() => router.push("/campus-partner/students")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Students
        </Button>
      </div>
    )
  }

  const completedCourses = student.courses.filter((c) => c.status === "completed").length
  const inProgressCourses = student.courses.filter((c) => c.status === "in-progress").length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/campus-partner/students")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Student Profile</h1>
          <p className="text-muted-foreground">View student details and progress</p>
        </div>
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Avatar className="h-24 w-24">
              <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                {student.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                <h2 className="text-2xl font-bold">{student.name}</h2>
                <div className="flex gap-2">
                  {student.isActivated ? (
                    <Badge className="gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-600">
                      <XCircle className="h-3 w-3" />
                      Pending Activation
                    </Badge>
                  )}
                  {student.resumeBuilderUsed && (
                    <Badge variant="secondary" className="gap-1">
                      <FileText className="h-3 w-3" />
                      Resume Builder
                    </Badge>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>{student.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span>{student.institution}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  <span>
                    {student.program} - {student.year}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Joined{" "}
                    {new Date(student.joinedDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Courses Enrolled</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{student.coursesEnrolled}</div>
            <p className="text-xs text-muted-foreground">
              {completedCourses} completed, {inProgressCourses} in progress
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Achievements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{student.achievementsCount}</div>
            <p className="text-xs text-muted-foreground">Badges & certificates earned</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{student.submissions.length}</div>
            <p className="text-xs text-muted-foreground">Papers & projects submitted</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {student.coursesEnrolled > 0 ? Math.round((completedCourses / student.coursesEnrolled) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Course completion rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="courses" className="space-y-4">
        <TabsList>
          <TabsTrigger value="courses">Courses</TabsTrigger>
          <TabsTrigger value="achievements">Achievements</TabsTrigger>
          <TabsTrigger value="submissions">Submissions</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        {/* Courses Tab */}
        <TabsContent value="courses" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Enrolled Courses</CardTitle>
              <CardDescription>Course progress and completion status</CardDescription>
            </CardHeader>
            <CardContent>
              {student.courses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No courses enrolled yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {student.courses.map((course) => (
                    <div key={course.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-primary" />
                          <span className="font-medium">{course.name}</span>
                          <Badge
                            variant={
                              course.status === "completed"
                                ? "default"
                                : course.status === "in-progress"
                                  ? "secondary"
                                  : "outline"
                            }
                            className="ml-2"
                          >
                            {course.status === "completed"
                              ? "Completed"
                              : course.status === "in-progress"
                                ? "In Progress"
                                : "Not Started"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4">
                          <Progress value={course.progress} className="flex-1 h-2" />
                          <span className="text-sm text-muted-foreground w-12">{course.progress}%</span>
                        </div>
                        {course.completedDate && (
                          <p className="text-xs text-muted-foreground">
                            Completed on {new Date(course.completedDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Achievements Tab */}
        <TabsContent value="achievements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Achievements & Certificates</CardTitle>
              <CardDescription>Badges and certificates earned</CardDescription>
            </CardHeader>
            <CardContent>
              {student.achievements.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No achievements earned yet</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {student.achievements.map((achievement) => (
                    <div key={achievement.id} className="flex items-start gap-4 p-4 border rounded-lg">
                      <div
                        className={`p-3 rounded-full ${achievement.type === "certificate" ? "bg-amber-100" : "bg-blue-100"}`}
                      >
                        {achievement.type === "certificate" ? (
                          <Trophy className="h-6 w-6 text-amber-600" />
                        ) : (
                          <Star className="h-6 w-6 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{achievement.name}</h4>
                          <Badge variant="outline" className="text-xs">
                            {achievement.type === "certificate" ? "Certificate" : "Badge"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{achievement.description}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Earned on {new Date(achievement.earnedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Submissions Tab */}
        <TabsContent value="submissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Paper Submissions</CardTitle>
              <CardDescription>Research papers and projects submitted</CardDescription>
            </CardHeader>
            <CardContent>
              {student.submissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No submissions yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {student.submissions.map((submission) => (
                    <div key={submission.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-start gap-4">
                        <div className="p-2 rounded-lg bg-muted">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <h4 className="font-medium">{submission.title}</h4>
                          <p className="text-sm text-muted-foreground">{submission.type}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Submitted on {new Date(submission.submittedDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          submission.status === "accepted"
                            ? "default"
                            : submission.status === "pending"
                              ? "secondary"
                              : "outline"
                        }
                        className={
                          submission.status === "accepted"
                            ? "bg-green-600"
                            : submission.status === "revision"
                              ? "text-orange-600 border-orange-600"
                              : ""
                        }
                      >
                        {submission.status === "accepted"
                          ? "Accepted"
                          : submission.status === "pending"
                            ? "Pending"
                            : "Needs Revision"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Student's activity timeline</CardDescription>
            </CardHeader>
            <CardContent>
              {student.activities.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No activity recorded yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {student.activities.map((activity, index) => (
                    <div key={activity.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="p-2 rounded-full bg-primary/10">
                          <CheckCircle className="h-4 w-4 text-primary" />
                        </div>
                        {index < student.activities.length - 1 && <div className="w-px h-full bg-border mt-2" />}
                      </div>
                      <div className="flex-1 pb-4">
                        <p className="font-medium">{activity.action}</p>
                        <p className="text-sm text-muted-foreground">{activity.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(activity.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

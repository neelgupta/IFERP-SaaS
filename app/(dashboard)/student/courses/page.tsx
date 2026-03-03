"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookOpen, Users, FileText, Eye } from "lucide-react"
import { Progress } from "@/components/ui/progress"

interface Course {
  id: string
  title: string
  code: string
  instructor: string
  schedule: string
  progress: number
  grade: string
  status: "IN_PROGRESS" | "COMPLETED" | "UPCOMING"
  students: number
  assignments: number
}

export default function CoursesPage() {
  const courses: Course[] = [
    {
      id: "1",
      title: "Machine Learning Fundamentals",
      code: "CS-401",
      instructor: "Dr. Sarah Johnson",
      schedule: "Tue, Thu 10:00 AM - 11:30 AM",
      progress: 75,
      grade: "A",
      status: "IN_PROGRESS",
      students: 35,
      assignments: 8,
    },
    {
      id: "2",
      title: "Database Systems",
      code: "CS-350",
      instructor: "Prof. Michael Chen",
      schedule: "Mon, Wed 2:00 PM - 3:30 PM",
      progress: 60,
      grade: "B+",
      status: "IN_PROGRESS",
      students: 40,
      assignments: 6,
    },
    {
      id: "3",
      title: "Data Structures & Algorithms",
      code: "CS-301",
      instructor: "Dr. Emily Rodriguez",
      schedule: "Mon, Wed, Fri 9:00 AM - 10:00 AM",
      progress: 85,
      grade: "A-",
      status: "IN_PROGRESS",
      students: 25,
      assignments: 10,
    },
  ]

  const getStatusColor = (status: Course["status"]) => {
    const colors = {
      IN_PROGRESS: "bg-blue-100 text-blue-700 border-blue-300",
      COMPLETED: "bg-green-100 text-green-700 border-green-300",
      UPCOMING: "bg-gray-100 text-gray-700 border-gray-300",
    }
    return colors[status]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Courses</h1>
        <p className="text-muted-foreground">Your enrolled courses and learning progress</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">{courses.filter((c) => c.status === "IN_PROGRESS").length}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Current GPA</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3.7</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <Card key={course.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{course.title}</CardTitle>
                  <CardDescription>{course.code}</CardDescription>
                </div>
                <Badge className={getStatusColor(course.status)}>{course.status.replace("_", " ")}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm">
                <div className="text-muted-foreground">Instructor</div>
                <div className="font-medium">{course.instructor}</div>
              </div>
              <div className="text-sm">
                <div className="text-muted-foreground">Schedule</div>
                <div className="font-medium">{course.schedule}</div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">{course.progress}%</span>
                </div>
                <Progress value={course.progress} className="h-2" />
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>{course.students} students</span>
                </div>
                <div className="flex items-center gap-1">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span>{course.assignments} assignments</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <Badge variant="outline" className="text-lg">
                  Grade: {course.grade}
                </Badge>
                <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                  <Eye className="h-4 w-4" />
                  View
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

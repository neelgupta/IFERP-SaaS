"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BookOpen, Users, Calendar, Plus, Eye } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

interface Course {
  id: string
  title: string
  code: string
  semester: string
  enrolledStudents: number
  maxCapacity: number
  schedule: string
  status: "ACTIVE" | "COMPLETED" | "UPCOMING"
}

export default function CoursesPage() {
  const { toast } = useToast()
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  const [courses, setCourses] = useState<Course[]>([
    {
      id: "1",
      title: "Advanced Artificial Intelligence",
      code: "CS-501",
      semester: "Spring 2025",
      enrolledStudents: 28,
      maxCapacity: 30,
      schedule: "Mon, Wed 2:00 PM - 3:30 PM",
      status: "ACTIVE",
    },
    {
      id: "2",
      title: "Machine Learning Fundamentals",
      code: "CS-401",
      semester: "Spring 2025",
      enrolledStudents: 35,
      maxCapacity: 40,
      schedule: "Tue, Thu 10:00 AM - 11:30 AM",
      status: "ACTIVE",
    },
    {
      id: "3",
      title: "Data Structures & Algorithms",
      code: "CS-301",
      semester: "Spring 2025",
      enrolledStudents: 22,
      maxCapacity: 25,
      schedule: "Mon, Wed, Fri 9:00 AM - 10:00 AM",
      status: "ACTIVE",
    },
  ])

  const handleCreateCourse = () => {
    toast({
      title: "Course Created",
      description: "New course has been created successfully.",
    })
    setShowCreateDialog(false)
  }

  const getStatusColor = (status: Course["status"]) => {
    const colors = {
      ACTIVE: "bg-green-100 text-green-700 border-green-300",
      COMPLETED: "bg-gray-100 text-gray-700 border-gray-300",
      UPCOMING: "bg-blue-100 text-blue-700 border-blue-300",
    }
    return colors[status]
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Courses</h1>
          <p className="text-muted-foreground">Manage your courses and curriculum</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Create Course
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Course</DialogTitle>
              <DialogDescription>Add a new course to your teaching schedule</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="course-title">Course Title</Label>
                <Input id="course-title" placeholder="e.g., Advanced Artificial Intelligence" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="course-code">Course Code</Label>
                  <Input id="course-code" placeholder="e.g., CS-501" />
                </div>
                <div>
                  <Label htmlFor="course-semester">Semester</Label>
                  <Input id="course-semester" placeholder="e.g., Spring 2025" />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="course-capacity">Max Capacity</Label>
                  <Input id="course-capacity" type="number" placeholder="e.g., 30" />
                </div>
                <div>
                  <Label htmlFor="course-schedule">Schedule</Label>
                  <Input id="course-schedule" placeholder="e.g., Mon, Wed 2:00 PM" />
                </div>
              </div>
              <div>
                <Label htmlFor="course-description">Description</Label>
                <Textarea id="course-description" placeholder="Course description and objectives" rows={3} />
              </div>
              <Button className="w-full" onClick={handleCreateCourse}>
                Create Course
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold">{courses.filter((c) => c.status === "ACTIVE").length}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold">{courses.reduce((sum, c) => sum + c.enrolledStudents, 0)}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Enrollment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-purple-600" />
              <div className="text-2xl font-bold">
                {Math.round(courses.reduce((sum, c) => sum + c.enrolledStudents, 0) / courses.length)}
              </div>
            </div>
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
                <Badge className={getStatusColor(course.status)}>{course.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm">
                <div className="text-muted-foreground">Semester</div>
                <div className="font-medium">{course.semester}</div>
              </div>
              <div className="text-sm">
                <div className="text-muted-foreground">Schedule</div>
                <div className="font-medium">{course.schedule}</div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {course.enrolledStudents}/{course.maxCapacity}
                  </span>
                </div>
                <div className="text-muted-foreground">
                  {Math.round((course.enrolledStudents / course.maxCapacity) * 100)}% full
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full gap-2 bg-transparent">
                <Eye className="h-4 w-4" />
                View Course
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Search, GraduationCap, TrendingUp, AlertCircle } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Student {
  id: string
  name: string
  email: string
  course: string
  grade: string
  attendance: number
  assignments: { completed: number; total: number }
  performance: "EXCELLENT" | "GOOD" | "AVERAGE" | "NEEDS_IMPROVEMENT"
}

export default function StudentsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCourse, setSelectedCourse] = useState("all")

  const [students, setStudents] = useState<Student[]>([
    {
      id: "1",
      name: "John Smith",
      email: "john.smith@student.edu",
      course: "Advanced AI",
      grade: "A",
      attendance: 95,
      assignments: { completed: 8, total: 8 },
      performance: "EXCELLENT",
    },
    {
      id: "2",
      name: "Emma Williams",
      email: "emma.w@student.edu",
      course: "Machine Learning",
      grade: "B+",
      attendance: 88,
      assignments: { completed: 7, total: 8 },
      performance: "GOOD",
    },
    {
      id: "3",
      name: "Michael Brown",
      email: "m.brown@student.edu",
      course: "Data Structures",
      grade: "B",
      attendance: 92,
      assignments: { completed: 6, total: 8 },
      performance: "GOOD",
    },
    {
      id: "4",
      name: "Sarah Davis",
      email: "sarah.d@student.edu",
      course: "Advanced AI",
      grade: "C+",
      attendance: 75,
      assignments: { completed: 5, total: 8 },
      performance: "NEEDS_IMPROVEMENT",
    },
  ])

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCourse = selectedCourse === "all" || s.course === selectedCourse
    return matchesSearch && matchesCourse
  })

  const stats = {
    total: students.length,
    excellent: students.filter((s) => s.performance === "EXCELLENT").length,
    needsAttention: students.filter((s) => s.performance === "NEEDS_IMPROVEMENT").length,
    avgAttendance: Math.round(students.reduce((sum, s) => sum + s.attendance, 0) / students.length),
  }

  const getPerformanceBadge = (performance: Student["performance"]) => {
    const variants = {
      EXCELLENT: { className: "bg-green-100 text-green-700 border-green-300" },
      GOOD: { className: "bg-blue-100 text-blue-700 border-blue-300" },
      AVERAGE: { className: "bg-yellow-100 text-yellow-700 border-yellow-300" },
      NEEDS_IMPROVEMENT: { className: "bg-red-100 text-red-700 border-red-300" },
    }
    return <Badge className={variants[performance].className}>{performance.replace("_", " ")}</Badge>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Students</h1>
        <p className="text-muted-foreground">Monitor student progress and performance</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Excellent Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold text-green-600">{stats.excellent}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Needs Attention</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <div className="text-2xl font-bold text-red-600">{stats.needsAttention}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgAttendance}%</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Student Roster</CardTitle>
              <CardDescription>Track and manage student performance</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Courses</SelectItem>
                  <SelectItem value="Advanced AI">Advanced AI</SelectItem>
                  <SelectItem value="Machine Learning">Machine Learning</SelectItem>
                  <SelectItem value="Data Structures">Data Structures</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Assignments</TableHead>
                <TableHead>Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map((student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.name}</TableCell>
                  <TableCell>{student.email}</TableCell>
                  <TableCell>{student.course}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{student.grade}</Badge>
                  </TableCell>
                  <TableCell>{student.attendance}%</TableCell>
                  <TableCell>
                    {student.assignments.completed}/{student.assignments.total}
                  </TableCell>
                  <TableCell>{getPerformanceBadge(student.performance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

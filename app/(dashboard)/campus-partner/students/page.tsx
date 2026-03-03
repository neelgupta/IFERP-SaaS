"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Upload, CheckCircle, XCircle, Eye, Users, FileText, UserCheck, UserPlus, Mail } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Student {
  id: string
  name: string
  email: string
  program: string
  year: string
  isActivated: boolean
  coursesEnrolled: number
  achievementsCount: number
  joinedDate: string
}

export default function StudentsPage() {
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [showBulkImportDialog, setShowBulkImportDialog] = useState(false)
  const [showInviteDialog, setShowInviteDialog] = useState(false)

  const [students, setStudents] = useState<Student[]>([
    {
      id: "1",
      name: "John Smith",
      email: "john.smith@student.edu",
      program: "Computer Science",
      year: "3rd Year",
      isActivated: true,
      coursesEnrolled: 5,
      achievementsCount: 3,
      joinedDate: "2024-09-01",
    },
    {
      id: "2",
      name: "Emma Williams",
      email: "emma.w@college.edu",
      program: "Engineering",
      year: "2nd Year",
      isActivated: true,
      coursesEnrolled: 4,
      achievementsCount: 2,
      joinedDate: "2024-09-05",
    },
    {
      id: "3",
      name: "Michael Brown",
      email: "m.brown@university.edu",
      program: "Physics",
      year: "4th Year",
      isActivated: false,
      coursesEnrolled: 0,
      achievementsCount: 0,
      joinedDate: "2025-01-10",
    },
    {
      id: "4",
      name: "Sarah Davis",
      email: "s.davis@student.edu",
      program: "Data Science",
      year: "2nd Year",
      isActivated: true,
      coursesEnrolled: 6,
      achievementsCount: 4,
      joinedDate: "2024-08-15",
    },
    {
      id: "5",
      name: "James Wilson",
      email: "j.wilson@college.edu",
      program: "Mathematics",
      year: "3rd Year",
      isActivated: true,
      coursesEnrolled: 3,
      achievementsCount: 1,
      joinedDate: "2024-07-20",
    },
  ])

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.program.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const stats = {
    total: 142,
    active: 28,
    papersSubmitted: 15,
    withAdvisors: 120,
  }

  const handleBulkImport = () => {
    toast({
      title: "Import Started",
      description: "Student data is being imported. You'll be notified when complete.",
    })
    setShowBulkImportDialog(false)
  }

  const handleInvite = () => {
    toast({
      title: "Invitation Sent",
      description: "Student invitation email has been sent successfully.",
    })
    setShowInviteDialog(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Students</h1>
          <p className="text-muted-foreground">Manage students across partner institutions</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showBulkImportDialog} onOpenChange={setShowBulkImportDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2 bg-transparent">
                <Upload className="h-4 w-4" />
                Bulk Import
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Bulk Import Students</DialogTitle>
                <DialogDescription>Upload a CSV file with student data</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="csv-file">CSV File</Label>
                  <Input id="csv-file" type="file" accept=".csv" className="cursor-pointer" />
                  <p className="text-sm text-muted-foreground mt-2">Required columns: Name, Email, Program, Year</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 bg-transparent"
                    onClick={() => {
                      toast({ title: "Template Downloaded", description: "CSV template has been downloaded." })
                    }}
                  >
                    Download Template
                  </Button>
                  <Button className="flex-1 gap-2" onClick={handleBulkImport}>
                    <Upload className="h-4 w-4" />
                    Import Students
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <UserPlus className="h-4 w-4" />
                Invite Student
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Student</DialogTitle>
                <DialogDescription>Send an invitation to a new student</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="student-name">Full Name</Label>
                  <Input id="student-name" placeholder="e.g., John Smith" />
                </div>
                <div>
                  <Label htmlFor="student-email">Email Address</Label>
                  <Input id="student-email" type="email" placeholder="john.smith@student.edu" />
                </div>
                <div>
                  <Label htmlFor="student-program">Program</Label>
                  <Input id="student-program" placeholder="e.g., Computer Science" />
                </div>
                <div>
                  <Label htmlFor="student-year">Year</Label>
                  <Select>
                    <SelectTrigger id="student-year">
                      <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1st">1st Year</SelectItem>
                      <SelectItem value="2nd">2nd Year</SelectItem>
                      <SelectItem value="3rd">3rd Year</SelectItem>
                      <SelectItem value="4th">4th Year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full gap-2" onClick={handleInvite}>
                  <Mail className="h-4 w-4" />
                  Send Invitation
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Across all departments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Working on papers</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Papers Submitted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-600" />
              <div className="text-2xl font-bold text-amber-600">{stats.papersSubmitted}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">This year</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">With Advisors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-purple-600" />
              <div className="text-2xl font-bold text-purple-600">{stats.withAdvisors}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Assigned faculty advisor</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Student Directory</CardTitle>
              <CardDescription>All students across partner institutions</CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead className="hidden md:table-cell">Program</TableHead>
                  <TableHead className="hidden lg:table-cell">Year</TableHead>
                  <TableHead className="hidden lg:table-cell">Courses</TableHead>
                  <TableHead className="hidden xl:table-cell">Achievements</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="hidden sm:table-cell">{s.email}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.program}</TableCell>
                    <TableCell className="hidden lg:table-cell">{s.year}</TableCell>
                    <TableCell className="hidden lg:table-cell">{s.coursesEnrolled}</TableCell>
                    <TableCell className="hidden xl:table-cell">{s.achievementsCount}</TableCell>
                    <TableCell>
                      {s.isActivated ? (
                        <Badge variant="default" className="gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-600">
                          <XCircle className="h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/campus-partner/students/${s.id}`}>
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

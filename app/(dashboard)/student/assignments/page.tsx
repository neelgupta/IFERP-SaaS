"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ClipboardList, Upload, CheckCircle, Clock, XCircle } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

interface Assignment {
  id: string
  title: string
  course: string
  dueDate: string
  status: "PENDING" | "SUBMITTED" | "GRADED" | "OVERDUE"
  grade?: string
  maxPoints: number
  earnedPoints?: number
}

export default function AssignmentsPage() {
  const { toast } = useToast()
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)

  const [assignments, setAssignments] = useState<Assignment[]>([
    {
      id: "1",
      title: "ML Final Project",
      course: "Machine Learning",
      dueDate: "2025-01-15",
      status: "PENDING",
      maxPoints: 100,
    },
    {
      id: "2",
      title: "Database Design Report",
      course: "Database Systems",
      dueDate: "2025-01-18",
      status: "PENDING",
      maxPoints: 50,
    },
    {
      id: "3",
      title: "Sorting Algorithms Lab",
      course: "Data Structures",
      dueDate: "2025-01-05",
      status: "GRADED",
      maxPoints: 30,
      earnedPoints: 28,
      grade: "A-",
    },
    {
      id: "4",
      title: "Midterm Exam",
      course: "Machine Learning",
      dueDate: "2024-12-20",
      status: "GRADED",
      maxPoints: 100,
      earnedPoints: 92,
      grade: "A",
    },
  ])

  const handleSubmit = () => {
    if (selectedAssignment) {
      setAssignments((prev) =>
        prev.map((a) => (a.id === selectedAssignment.id ? { ...a, status: "SUBMITTED" as const } : a)),
      )
      toast({
        title: "Assignment Submitted",
        description: "Your assignment has been submitted successfully.",
      })
      setShowSubmitDialog(false)
      setSelectedAssignment(null)
    }
  }

  const getStatusBadge = (status: Assignment["status"]) => {
    const variants = {
      PENDING: { className: "bg-yellow-100 text-yellow-700 border-yellow-300", icon: Clock },
      SUBMITTED: { className: "bg-blue-100 text-blue-700 border-blue-300", icon: CheckCircle },
      GRADED: { className: "bg-green-100 text-green-700 border-green-300", icon: CheckCircle },
      OVERDUE: { className: "bg-red-100 text-red-700 border-red-300", icon: XCircle },
    }
    const { icon: Icon, className } = variants[status]
    return (
      <Badge className={`gap-1 ${className}`}>
        <Icon className="h-3 w-3" />
        {status}
      </Badge>
    )
  }

  const stats = {
    total: assignments.length,
    pending: assignments.filter((a) => a.status === "PENDING").length,
    submitted: assignments.filter((a) => a.status === "SUBMITTED").length,
    graded: assignments.filter((a) => a.status === "GRADED").length,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Assignments</h1>
        <p className="text-muted-foreground">Manage and submit your course assignments</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-600" />
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Submitted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold text-blue-600">{stats.submitted}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Graded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold text-green-600">{stats.graded}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assignment List</CardTitle>
          <CardDescription>View and manage your assignments</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
              <TabsTrigger value="graded">Graded ({stats.graded})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assignment</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell className="font-medium">{assignment.title}</TableCell>
                      <TableCell>{assignment.course}</TableCell>
                      <TableCell>{new Date(assignment.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {assignment.earnedPoints !== undefined
                          ? `${assignment.earnedPoints}/${assignment.maxPoints}`
                          : `${assignment.maxPoints}`}
                      </TableCell>
                      <TableCell>{getStatusBadge(assignment.status)}</TableCell>
                      <TableCell className="text-right">
                        {assignment.status === "PENDING" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedAssignment(assignment)
                              setShowSubmitDialog(true)
                            }}
                            className="gap-2 bg-transparent"
                          >
                            <Upload className="h-4 w-4" />
                            Submit
                          </Button>
                        )}
                        {assignment.status === "GRADED" && (
                          <Badge variant="outline" className="text-lg">
                            {assignment.grade}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="pending" className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assignment</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments
                    .filter((a) => a.status === "PENDING")
                    .map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">{assignment.title}</TableCell>
                        <TableCell>{assignment.course}</TableCell>
                        <TableCell>{new Date(assignment.dueDate).toLocaleDateString()}</TableCell>
                        <TableCell>{assignment.maxPoints}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedAssignment(assignment)
                              setShowSubmitDialog(true)
                            }}
                            className="gap-2 bg-transparent"
                          >
                            <Upload className="h-4 w-4" />
                            Submit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="graded" className="mt-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Assignment</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Grade</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments
                    .filter((a) => a.status === "GRADED")
                    .map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">{assignment.title}</TableCell>
                        <TableCell>{assignment.course}</TableCell>
                        <TableCell>{new Date(assignment.dueDate).toLocaleDateString()}</TableCell>
                        <TableCell>
                          {assignment.earnedPoints}/{assignment.maxPoints}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-lg">
                            {assignment.grade}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Assignment</DialogTitle>
            <DialogDescription>Upload your completed assignment</DialogDescription>
          </DialogHeader>
          {selectedAssignment && (
            <div className="space-y-4">
              <div>
                <Label>Assignment</Label>
                <div className="font-medium">{selectedAssignment.title}</div>
                <div className="text-sm text-muted-foreground">{selectedAssignment.course}</div>
              </div>
              <div>
                <Label htmlFor="submission-file">Upload File</Label>
                <Input id="submission-file" type="file" className="cursor-pointer" />
              </div>
              <div>
                <Label htmlFor="submission-notes">Notes (optional)</Label>
                <Textarea id="submission-notes" placeholder="Add any notes for your instructor" rows={3} />
              </div>
              <Button className="w-full gap-2" onClick={handleSubmit}>
                <Upload className="h-4 w-4" />
                Submit Assignment
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

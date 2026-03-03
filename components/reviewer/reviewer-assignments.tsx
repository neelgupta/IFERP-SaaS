"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileText, Calendar, CheckCircle, XCircle, ExternalLink } from "lucide-react"

interface Assignment {
  id: string
  status: string
  deadline: string | null
  createdAt: string
  submittedAt: string | null
  submission: {
    id: string
    title: string
    type: string
    abstract: string
    keywords: string[]
    conference: {
      shortName: string
      name: string
    }
    track: {
      name: string
    } | null
  }
}

export function ReviewerAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("pending")

  useEffect(() => {
    fetchAssignments()
  }, [])

  const fetchAssignments = async () => {
    try {
      const response = await fetch("/api/reviewer/assignments")
      if (response.ok) {
        const data = await response.json()
        setAssignments(data.assignments)
      }
    } catch (error) {
      console.error("Failed to fetch assignments:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDecline = async (reviewId: string) => {
    if (!confirm("Are you sure you want to decline this review assignment?")) {
      return
    }

    try {
      const response = await fetch(`/api/reviewer/assignments/${reviewId}/decline`, {
        method: "POST",
      })

      if (response.ok) {
        fetchAssignments()
      }
    } catch (error) {
      console.error("Failed to decline:", error)
    }
  }

  const pendingAssignments = assignments.filter((a) => a.status === "PENDING" || a.status === "IN_PROGRESS")
  const completedAssignments = assignments.filter((a) => a.status === "COMPLETED")
  const declinedAssignments = assignments.filter((a) => a.status === "DECLINED")

  const isOverdue = (deadline: string | null) => {
    if (!deadline) return false
    return new Date(deadline) < new Date()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Review Assignments</h1>
        <p className="text-muted-foreground">Manage your assigned paper reviews</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">Pending ({pendingAssignments.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedAssignments.length})</TabsTrigger>
          <TabsTrigger value="declined">Declined ({declinedAssignments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          {pendingAssignments.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-600" />
                <h3 className="text-lg font-medium">All caught up!</h3>
                <p className="text-muted-foreground">No pending reviews at the moment.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingAssignments.map((assignment) => (
                <Card key={assignment.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{assignment.submission.title}</CardTitle>
                        <CardDescription>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline">{assignment.submission.conference.shortName}</Badge>
                            {assignment.submission.track && (
                              <Badge variant="secondary">{assignment.submission.track.name}</Badge>
                            )}
                            <Badge variant="secondary">{assignment.submission.type.replace(/_/g, " ")}</Badge>
                          </div>
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        {assignment.deadline && (
                          <div
                            className={`flex items-center gap-1 text-sm ${
                              isOverdue(assignment.deadline) ? "text-red-600" : "text-muted-foreground"
                            }`}
                          >
                            <Calendar className="h-4 w-4" />
                            Due: {new Date(assignment.deadline).toLocaleDateString()}
                            {isOverdue(assignment.deadline) && (
                              <Badge variant="destructive" className="ml-1">
                                Overdue
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium mb-2">Abstract</h4>
                        <p className="text-sm text-muted-foreground line-clamp-3">{assignment.submission.abstract}</p>
                      </div>
                      {assignment.submission.keywords.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Keywords</h4>
                          <div className="flex flex-wrap gap-1">
                            {assignment.submission.keywords.map((keyword, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="flex items-center gap-2 pt-2">
                        <Button asChild>
                          <Link href={`/reviewer/assignments/${assignment.id}`}>
                            <FileText className="h-4 w-4 mr-2" />
                            {assignment.status === "IN_PROGRESS" ? "Continue Review" : "Start Review"}
                          </Link>
                        </Button>
                        <Button variant="outline" onClick={() => handleDecline(assignment.id)}>
                          <XCircle className="h-4 w-4 mr-2" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Paper</TableHead>
                    <TableHead>Conference</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {completedAssignments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No completed reviews yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    completedAssignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell>
                          <div className="max-w-md">
                            <p className="font-medium truncate">{assignment.submission.title}</p>
                            <p className="text-sm text-muted-foreground">
                              {assignment.submission.type.replace(/_/g, " ")}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{assignment.submission.conference.shortName}</Badge>
                        </TableCell>
                        <TableCell>
                          {assignment.submittedAt ? new Date(assignment.submittedAt).toLocaleDateString() : "N/A"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">Submitted</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/reviewer/assignments/${assignment.id}`}>
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="declined" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Paper</TableHead>
                    <TableHead>Conference</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {declinedAssignments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        No declined assignments
                      </TableCell>
                    </TableRow>
                  ) : (
                    declinedAssignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell>
                          <p className="font-medium truncate max-w-md">{assignment.submission.title}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{assignment.submission.conference.shortName}</Badge>
                        </TableCell>
                        <TableCell>{new Date(assignment.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">Declined</Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

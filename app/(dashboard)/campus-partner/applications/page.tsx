"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, FileText, CheckCircle, XCircle, Clock, Mail } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import ApplicationTable from "./ApplicationTable" // Import ApplicationTable component

interface Application {
  id: string
  name: string
  email: string
  institution: string
  type: "FACULTY" | "STUDENT"
  status: "PENDING" | "APPROVED" | "REJECTED"
  appliedDate: string
  documents: string[]
}

export default function ApplicationsPage() {
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null)
  const [reviewNotes, setReviewNotes] = useState("")

  // Mock data - replace with actual API call
  const [applications, setApplications] = useState<Application[]>([
    {
      id: "1",
      name: "Dr. Sarah Johnson",
      email: "sarah.johnson@university.edu",
      institution: "Tech University",
      type: "FACULTY",
      status: "PENDING",
      appliedDate: "2025-01-10",
      documents: ["CV", "Research Statement", "ID Proof"],
    },
    {
      id: "2",
      name: "John Smith",
      email: "john.smith@student.edu",
      institution: "State College",
      type: "STUDENT",
      status: "PENDING",
      appliedDate: "2025-01-09",
      documents: ["Student ID", "Enrollment Certificate"],
    },
    {
      id: "3",
      name: "Dr. Michael Chen",
      email: "m.chen@institute.edu",
      institution: "Research Institute",
      type: "FACULTY",
      status: "APPROVED",
      appliedDate: "2025-01-05",
      documents: ["CV", "Publications List"],
    },
  ])

  const filterApplications = (status?: string) => {
    return applications.filter((app) => {
      const matchesSearch =
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.institution.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = !status || app.status === status
      return matchesSearch && matchesStatus
    })
  }

  const handleApprove = (appId: string) => {
    setApplications((prev) => prev.map((app) => (app.id === appId ? { ...app, status: "APPROVED" as const } : app)))
    toast({
      title: "Application Approved",
      description: "Invitation email will be sent to the applicant.",
    })
    setSelectedApplication(null)
  }

  const handleReject = (appId: string) => {
    setApplications((prev) => prev.map((app) => (app.id === appId ? { ...app, status: "REJECTED" as const } : app)))
    toast({
      title: "Application Rejected",
      description: "Notification email will be sent to the applicant.",
      variant: "destructive",
    })
    setSelectedApplication(null)
  }

  const getStatusBadge = (status: Application["status"]) => {
    const variants = {
      PENDING: { variant: "outline" as const, icon: Clock, className: "text-yellow-600 border-yellow-600" },
      APPROVED: { variant: "outline" as const, icon: CheckCircle, className: "text-green-600 border-green-600" },
      REJECTED: { variant: "outline" as const, icon: XCircle, className: "text-red-600 border-red-600" },
    }
    const { icon: Icon, ...props } = variants[status]
    return (
      <Badge {...props} className={`gap-1 ${props.className}`}>
        <Icon className="h-3 w-3" />
        {status}
      </Badge>
    )
  }

  const stats = {
    total: applications.length,
    pending: applications.filter((a) => a.status === "PENDING").length,
    approved: applications.filter((a) => a.status === "APPROVED").length,
    rejected: applications.filter((a) => a.status === "REJECTED").length,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Applications</h1>
        <p className="text-muted-foreground">Review and manage faculty and student applications</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Applications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Rejected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Application Queue</CardTitle>
              <CardDescription>Review pending applications and take action</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search applications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
              <TabsTrigger value="approved">Approved ({stats.approved})</TabsTrigger>
              <TabsTrigger value="rejected">Rejected ({stats.rejected})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <ApplicationTable
                applications={filterApplications()}
                onViewDetails={setSelectedApplication}
                getStatusBadge={getStatusBadge}
              />
            </TabsContent>

            <TabsContent value="pending" className="mt-4">
              <ApplicationTable
                applications={filterApplications("PENDING")}
                onViewDetails={setSelectedApplication}
                getStatusBadge={getStatusBadge}
              />
            </TabsContent>

            <TabsContent value="approved" className="mt-4">
              <ApplicationTable
                applications={filterApplications("APPROVED")}
                onViewDetails={setSelectedApplication}
                getStatusBadge={getStatusBadge}
              />
            </TabsContent>

            <TabsContent value="rejected" className="mt-4">
              <ApplicationTable
                applications={filterApplications("REJECTED")}
                onViewDetails={setSelectedApplication}
                getStatusBadge={getStatusBadge}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Application Details Dialog */}
      <Dialog open={!!selectedApplication} onOpenChange={() => setSelectedApplication(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Application Details</DialogTitle>
            <DialogDescription>Review application and take action</DialogDescription>
          </DialogHeader>

          {selectedApplication && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-muted-foreground">Applicant Name</Label>
                  <div className="font-medium">{selectedApplication.name}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <div className="font-medium">{selectedApplication.email}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Institution</Label>
                  <div className="font-medium">{selectedApplication.institution}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Type</Label>
                  <div className="font-medium">{selectedApplication.type}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Applied Date</Label>
                  <div className="font-medium">{new Date(selectedApplication.appliedDate).toLocaleDateString()}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedApplication.status)}</div>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Documents Submitted</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedApplication.documents.map((doc, idx) => (
                    <Badge key={idx} variant="secondary" className="gap-1">
                      <FileText className="h-3 w-3" />
                      {doc}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="notes">Review Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any notes about this application..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  rows={3}
                />
              </div>

              {selectedApplication.status === "PENDING" && (
                <div className="flex gap-2">
                  <Button onClick={() => handleApprove(selectedApplication.id)} className="flex-1 gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Approve & Send Invitation
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleReject(selectedApplication.id)}
                    className="flex-1 gap-2"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Application
                  </Button>
                </div>
              )}

              {selectedApplication.status === "APPROVED" && (
                <Button className="w-full gap-2">
                  <Mail className="h-4 w-4" />
                  Resend Invitation Email
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

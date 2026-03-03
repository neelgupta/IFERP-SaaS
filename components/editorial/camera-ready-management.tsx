"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckCircle, Download, Eye, MessageSquare, Search } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CameraReadySubmission {
  id: string
  paperId: string
  title: string
  authors: string[]
  conference: string
  submittedAt: string
  deadline: string
  status: "pending" | "approved" | "revision_requested"
  version: number
  fileUrl: string
}

const mockSubmissions: CameraReadySubmission[] = [
  {
    id: "cr-001",
    paperId: "2024-01-15-000002",
    title: "Blockchain-Based Academic Credential Verification System",
    authors: ["Prof. John Smith", "Dr. Emily Davis"],
    conference: "IEEE Blockchain 2024",
    submittedAt: "2024-01-18",
    deadline: "2024-02-01",
    status: "pending",
    version: 1,
    fileUrl: "/papers/cr-001.pdf",
  },
  {
    id: "cr-002",
    paperId: "2024-01-15-000006",
    title: "Neural Architecture Search for Edge Devices",
    authors: ["Dr. Rachel Green"],
    conference: "ICML 2024",
    submittedAt: "2024-01-17",
    deadline: "2024-01-25",
    status: "revision_requested",
    version: 2,
    fileUrl: "/papers/cr-002.pdf",
  },
  {
    id: "cr-003",
    paperId: "2024-01-15-000007",
    title: "Efficient Transformer Models for Real-time Translation",
    authors: ["Prof. Alex Kim", "Dr. Jennifer Wu"],
    conference: "ACL 2024",
    submittedAt: "2024-01-16",
    deadline: "2024-01-30",
    status: "approved",
    version: 1,
    fileUrl: "/papers/cr-003.pdf",
  },
]

export function CameraReadyManagement() {
  const [search, setSearch] = useState("")
  const [selectedSubmission, setSelectedSubmission] = useState<CameraReadySubmission | null>(null)
  const [revisionDialog, setRevisionDialog] = useState(false)
  const [revisionComments, setRevisionComments] = useState("")
  const { toast } = useToast()

  const filteredSubmissions = mockSubmissions.filter(
    (sub) => sub.title.toLowerCase().includes(search.toLowerCase()) || sub.paperId.includes(search),
  )

  const handleApprove = (submission: CameraReadySubmission) => {
    toast({
      title: "Camera-Ready Approved",
      description: `"${submission.title}" has been approved for publication.`,
    })
  }

  const handleRequestRevision = () => {
    if (!selectedSubmission) return

    toast({
      title: "Revision Requested",
      description: "The author has been notified to make changes.",
    })
    setRevisionDialog(false)
    setRevisionComments("")
    setSelectedSubmission(null)
  }

  const getStatusBadge = (status: CameraReadySubmission["status"]) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-amber-100 text-amber-700">Pending Review</Badge>
      case "approved":
        return <Badge className="bg-green-100 text-green-700">Approved</Badge>
      case "revision_requested":
        return <Badge className="bg-red-100 text-red-700">Revision Requested</Badge>
    }
  }

  const getDaysUntilDeadline = (deadline: string) => {
    const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return days
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Camera-Ready Management</h1>
        <p className="text-muted-foreground">Review and approve final paper submissions</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {mockSubmissions.filter((s) => s.status === "pending").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Revision Requested</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {mockSubmissions.filter((s) => s.status === "revision_requested").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {mockSubmissions.filter((s) => s.status === "approved").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockSubmissions.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <Input
              placeholder="Search by title or paper ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md"
            />
            <Button variant="secondary">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Submissions Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paper</TableHead>
                <TableHead>Authors</TableHead>
                <TableHead>Conference</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSubmissions.map((submission) => {
                const daysLeft = getDaysUntilDeadline(submission.deadline)
                return (
                  <TableRow key={submission.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium truncate max-w-xs">{submission.title}</p>
                        <p className="text-xs text-muted-foreground">#{submission.paperId}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm truncate max-w-32">
                        {submission.authors[0]}
                        {submission.authors.length > 1 && ` +${submission.authors.length - 1}`}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{submission.conference}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{submission.submittedAt}</TableCell>
                    <TableCell>
                      <div className={`text-sm ${daysLeft <= 3 ? "text-red-600 font-medium" : ""}`}>
                        {daysLeft > 0 ? `${daysLeft} days` : "Overdue"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">v{submission.version}</Badge>
                    </TableCell>
                    <TableCell>{getStatusBadge(submission.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" title="Download">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Preview">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {submission.status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-green-600"
                              title="Approve"
                              onClick={() => handleApprove(submission)}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-600"
                              title="Request Revision"
                              onClick={() => {
                                setSelectedSubmission(submission)
                                setRevisionDialog(true)
                              }}
                            >
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Revision Dialog */}
      <Dialog open={revisionDialog} onOpenChange={setRevisionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Revision</DialogTitle>
            <DialogDescription>{selectedSubmission?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Revision Comments</Label>
              <Textarea
                placeholder="Please specify what changes are required..."
                value={revisionComments}
                onChange={(e) => setRevisionComments(e.target.value)}
                rows={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevisionDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleRequestRevision} disabled={!revisionComments}>
              Send Revision Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

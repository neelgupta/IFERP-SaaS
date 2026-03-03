"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { Search, FileSearch, Upload, AlertTriangle, CheckCircle2, Clock, ExternalLink, Loader2 } from "lucide-react"
import { formatDate } from "@/lib/date-utils"

interface Submission {
  id: string
  title: string
  status: string
  plagiarismScore: number | null
  plagiarismCheckedAt: Date | null
  author: { firstName: string | null; lastName: string | null; email: string }
  conference: { shortName: string }
}

interface PlagiarismReport {
  id: string
  submissionId: string
  provider: string
  score: number
  reportUrl: string | null
  createdAt: Date
}

interface PlagiarismDashboardProps {
  submissions: Submission[]
  recentReports: PlagiarismReport[]
}

export function PlagiarismDashboard({ submissions, recentReports }: PlagiarismDashboardProps) {
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [isChecking, setIsChecking] = useState<string | null>(null)
  const [manualUpload, setManualUpload] = useState({ submissionId: "", score: "", reportUrl: "", notes: "" })
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false)
  const [isUploadingManual, setIsUploadingManual] = useState(false)
  const [localSubmissions, setLocalSubmissions] = useState(submissions)

  const handleAutomaticCheck = async (submissionId: string) => {
    setIsChecking(submissionId)
    try {
      const response = await fetch("/api/admin/plagiarism/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, provider: "turnitin" }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Check failed")
      }

      toast({
        title: "Plagiarism check completed",
        description: `Score: ${data.score.toFixed(1)}% similarity detected`,
      })

      setLocalSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId
            ? { ...s, plagiarismScore: data.score, plagiarismCheckedAt: new Date(data.checkedAt) }
            : s,
        ),
      )

      window.location.reload()
    } catch (error) {
      console.error("[v0] Plagiarism check error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to initiate check",
        variant: "destructive",
      })
    } finally {
      setIsChecking(null)
    }
  }

  const handleManualUpload = async () => {
    if (!manualUpload.submissionId || !manualUpload.score) {
      toast({
        title: "Validation Error",
        description: "Submission ID and score are required",
        variant: "destructive",
      })
      return
    }

    const score = Number.parseFloat(manualUpload.score)
    if (Number.isNaN(score) || score < 0 || score > 100) {
      toast({
        title: "Validation Error",
        description: "Score must be a number between 0 and 100",
        variant: "destructive",
      })
      return
    }

    setIsUploadingManual(true)
    try {
      const response = await fetch("/api/admin/plagiarism/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: manualUpload.submissionId,
          score: score,
          reportUrl: manualUpload.reportUrl || null,
          notes: manualUpload.notes || null,
          provider: "Manual Upload",
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Upload failed")
      }

      toast({
        title: "Report uploaded successfully",
        description: `Manual report for ${manualUpload.submissionId} saved with ${score}% similarity`,
      })

      setManualUpload({ submissionId: "", score: "", reportUrl: "", notes: "" })
      setIsManualDialogOpen(false)

      setLocalSubmissions((prev) =>
        prev.map((s) =>
          s.id === manualUpload.submissionId ? { ...s, plagiarismScore: score, plagiarismCheckedAt: new Date() } : s,
        ),
      )

      window.location.reload()
    } catch (error) {
      console.error("[v0] Manual upload error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to upload report",
        variant: "destructive",
      })
    } finally {
      setIsUploadingManual(false)
    }
  }

  const getScoreBadge = (score: number | null) => {
    if (score === null) return <Badge variant="secondary">Not Checked</Badge>
    if (score < 10) return <Badge className="bg-green-600">Low ({score.toFixed(1)}%)</Badge>
    if (score < 20) return <Badge className="bg-yellow-600">Medium ({score.toFixed(1)}%)</Badge>
    return <Badge variant="destructive">High ({score.toFixed(1)}%)</Badge>
  }

  const filteredSubmissions = localSubmissions.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.author.email.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const uncheckedSubmissions = localSubmissions.filter((s) => !s.plagiarismCheckedAt)
  const highScoreSubmissions = localSubmissions.filter((s) => s.plagiarismScore && s.plagiarismScore > 20)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Plagiarism Detection</h1>
        <p className="text-muted-foreground">Check submissions for plagiarism using Turnitin or manual review</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-blue-100">
                <FileSearch className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{localSubmissions.length}</p>
                <p className="text-sm text-muted-foreground">Total Submissions</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-yellow-100">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{uncheckedSubmissions.length}</p>
                <p className="text-sm text-muted-foreground">Pending Check</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-green-100">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{localSubmissions.length - uncheckedSubmissions.length}</p>
                <p className="text-sm text-muted-foreground">Checked</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-red-100">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{highScoreSubmissions.length}</p>
                <p className="text-sm text-muted-foreground">High Similarity</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Submissions</TabsTrigger>
          <TabsTrigger value="pending">Pending Check ({uncheckedSubmissions.length})</TabsTrigger>
          <TabsTrigger value="flagged">Flagged ({highScoreSubmissions.length})</TabsTrigger>
          <TabsTrigger value="reports">Recent Reports</TabsTrigger>
        </TabsList>

        <div className="flex items-center gap-4 my-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search submissions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Dialog open={isManualDialogOpen} onOpenChange={setIsManualDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                Manual Upload
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Upload Manual Plagiarism Report</DialogTitle>
                <DialogDescription>
                  Upload a plagiarism report that was checked outside the system (e.g., university Turnitin account)
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="submission-select">
                    Submission <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="submission-select"
                    value={manualUpload.submissionId}
                    onChange={(e) => setManualUpload({ ...manualUpload, submissionId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="">Select a submission...</option>
                    {localSubmissions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} - {s.author.firstName} {s.author.lastName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="score-input">
                    Similarity Score (%) <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="score-input"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={manualUpload.score}
                    onChange={(e) => setManualUpload({ ...manualUpload, score: e.target.value })}
                    placeholder="e.g., 15.5"
                  />
                  <p className="text-xs text-muted-foreground">Enter the plagiarism percentage (0-100)</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="report-url">Report URL (optional)</Label>
                  <Input
                    id="report-url"
                    type="url"
                    value={manualUpload.reportUrl}
                    onChange={(e) => setManualUpload({ ...manualUpload, reportUrl: e.target.value })}
                    placeholder="https://turnitin.com/report/..."
                  />
                  <p className="text-xs text-muted-foreground">Link to the external plagiarism report</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <textarea
                    id="notes"
                    value={manualUpload.notes}
                    onChange={(e) => setManualUpload({ ...manualUpload, notes: e.target.value })}
                    placeholder="Additional comments or context..."
                    className="w-full px-3 py-2 border rounded-md min-h-[80px]"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsManualDialogOpen(false)} disabled={isUploadingManual}>
                  Cancel
                </Button>
                <Button onClick={handleManualUpload} disabled={isUploadingManual}>
                  {isUploadingManual && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isUploadingManual ? "Uploading..." : "Upload Report"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="all">
          <SubmissionsTable
            submissions={filteredSubmissions}
            onCheck={handleAutomaticCheck}
            isChecking={isChecking}
            getScoreBadge={getScoreBadge}
          />
        </TabsContent>

        <TabsContent value="pending">
          <SubmissionsTable
            submissions={uncheckedSubmissions.filter(
              (s) =>
                s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.author.email.toLowerCase().includes(searchQuery.toLowerCase()),
            )}
            onCheck={handleAutomaticCheck}
            isChecking={isChecking}
            getScoreBadge={getScoreBadge}
          />
        </TabsContent>

        <TabsContent value="flagged">
          <SubmissionsTable
            submissions={highScoreSubmissions.filter(
              (s) =>
                s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.author.email.toLowerCase().includes(searchQuery.toLowerCase()),
            )}
            onCheck={handleAutomaticCheck}
            isChecking={isChecking}
            getScoreBadge={getScoreBadge}
          />
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Submission ID</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Report</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentReports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="font-mono text-sm">{report.submissionId.slice(0, 8)}...</TableCell>
                    <TableCell>
                      <Badge variant="outline">{report.provider}</Badge>
                    </TableCell>
                    <TableCell>{report.score.toFixed(1)}%</TableCell>
                    <TableCell>{formatDate(new Date(report.createdAt))}</TableCell>
                    <TableCell>
                      {report.reportUrl && (
                        <Button variant="ghost" size="sm" asChild>
                          <a href={report.reportUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function SubmissionsTable({
  submissions,
  onCheck,
  isChecking,
  getScoreBadge,
}: {
  submissions: Submission[]
  onCheck: (id: string) => void
  isChecking: string | null
  getScoreBadge: (score: number | null) => React.ReactNode
}) {
  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Author</TableHead>
            <TableHead>Conference</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Plagiarism</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {submissions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                No submissions found
              </TableCell>
            </TableRow>
          ) : (
            submissions.map((submission) => (
              <TableRow key={submission.id}>
                <TableCell className="max-w-[200px] truncate font-medium">{submission.title}</TableCell>
                <TableCell>
                  {submission.author.firstName} {submission.author.lastName}
                </TableCell>
                <TableCell>{submission.conference.shortName}</TableCell>
                <TableCell>
                  <Badge variant="outline">{submission.status}</Badge>
                </TableCell>
                <TableCell>{getScoreBadge(submission.plagiarismScore)}</TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCheck(submission.id)}
                    disabled={isChecking === submission.id}
                  >
                    {isChecking === submission.id ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Checking...
                      </>
                    ) : (
                      "Check"
                    )}
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  )
}

"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge } from "@/components/ui/status-badge"
import useSWR from "swr"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import {
  ChevronLeft,
  Download,
  FileText,
  Clock,
  Users,
  UserPlus,
  CheckCircle,
  XCircle,
  RotateCcw,
  Eye,
  Loader2,
  AlertTriangle,
  Settings,
  History,
  MessageSquare,
  FileEdit,
  BookOpen,
  Globe,
} from "lucide-react"

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error("Failed to fetch")
  return res.json()
})

const safeFormatDate = (date: any, formatStr = "PPP"): string => {
  if (!date) return "N/A"
  try {
    const parsedDate = new Date(date)
    if (isNaN(parsedDate.getTime())) return "N/A"
    return format(parsedDate, formatStr)
  } catch {
    return "N/A"
  }
}

// Service ID to name mapping
const serviceNameMap: Record<string, string> = {
  "manuscript-editing": "Manuscript Editing",
  "plagiarism-check": "Plagiarism Check",
  "journal-matching": "Journal Scope Matching",
  "proofreading": "Proofreading + Formatting",
  "peer-review": "Pre-submission Peer Review",
}

interface EditorialSubmissionDetailProps {
  submissionId: string
}

// Helper function to parse decision history from internalNotes
function parseDecisionHistory(internalNotes: string | null | undefined): Array<{
  date: string
  decision: string
  comments: string
}> {
  if (!internalNotes) return []
  
  // Parse decisions by splitting on "[Decision" markers
  const decisions: Array<{ date: string; decision: string; comments: string }> = []
  const blocks = internalNotes.split("[Decision")
  
  for (const block of blocks) {
    if (!block.trim()) continue
    
    const closingBracket = block.indexOf("]")
    if (closingBracket === -1) continue
    
    const header = block.substring(0, closingBracket)
    const rest = block.substring(closingBracket + 1).replace(/^:\s*/, "").trim()
    
    if (!rest) continue
    
    // New format: ":TYPE - TIMESTAMP"
    // Old format: " - TIMESTAMP"
    let decisionType = "Decision"
    let dateStr = ""
    
    if (header.startsWith(":")) {
      // New format
      const dashIdx = header.indexOf(" - ")
      if (dashIdx !== -1) {
        decisionType = header.substring(1, dashIdx).trim()
        dateStr = header.substring(dashIdx + 3).trim()
      }
    } else {
      // Old format
      const dashIdx = header.indexOf(" - ")
      if (dashIdx !== -1) {
        dateStr = header.substring(dashIdx + 3).trim()
      }
      // Infer decision type from comments
      const lowerRest = rest.toLowerCase()
      if (lowerRest.includes("revision") || lowerRest.includes("revise")) {
        decisionType = "Revision Requested"
      } else if (lowerRest.includes("accept")) {
        decisionType = "Accepted"
      } else if (lowerRest.includes("reject")) {
        decisionType = "Rejected"
      }
    }
    
    decisions.push({ date: dateStr, decision: decisionType, comments: rest })
  }
  
  // Sort by date descending (most recent first)
  return decisions.sort((a, b) => {
    try {
      return new Date(b.date).getTime() - new Date(a.date).getTime()
    } catch {
      return 0
    }
  })
}

export function EditorialSubmissionDetail({ submissionId }: EditorialSubmissionDetailProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [isAssigning, setIsAssigning] = useState(false)
  const [isMakingDecision, setIsMakingDecision] = useState(false)
  const [decision, setDecision] = useState<string>("")
  const [decisionComments, setDecisionComments] = useState("")

  // Fetch submission details
  const { data: submission, error, isLoading, mutate } = useSWR(
    `/api/submissions/${submissionId}`,
    fetcher
  )

  // Fetch available reviewers
  const { data: reviewersData } = useSWR(
    "/api/editorial/reviewers",
    fetcher
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error || !submission) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <h2 className="text-xl font-semibold">Submission Not Found</h2>
        <p className="text-muted-foreground">The submission you're looking for doesn't exist or you don't have access.</p>
        <Button asChild>
          <Link href="/editorial/submissions">Back to Submissions</Link>
        </Button>
      </div>
    )
  }

  // Calculate services count for tab
  const metadata = typeof submission.metadata === "string" 
    ? JSON.parse(submission.metadata) 
    : (submission.metadata || {})
  const selectedServicesCount = (metadata.selectedServices || []).length

  const handleAssignReviewer = async (reviewerId: string) => {
    setIsAssigning(true)
    try {
      const res = await fetch("/api/editorial/assign-reviewer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          reviewerId,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to assign reviewer")
      }

      toast({
        title: "Reviewer Assigned",
        description: "The reviewer has been assigned to this submission.",
      })
      mutate()
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setIsAssigning(false)
    }
  }

  const handleMakeDecision = async () => {
    if (!decision) {
      toast({
        title: "Error",
        description: "Please select a decision",
        variant: "destructive",
      })
      return
    }

    setIsMakingDecision(true)
    try {
      const res = await fetch("/api/editorial/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          decision,
          comments: decisionComments,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Failed to make decision")
      }

      toast({
        title: "Decision Recorded",
        description: `The submission has been marked as ${decision.toLowerCase().replace("_", " ")}.`,
      })

      if (data.registrationWarning) {
        toast({
          title: "Registration Warning",
          description: data.registrationWarning,
          variant: "destructive",
        })
      }
      mutate()
      setDecision("")
      setDecisionComments("")
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setIsMakingDecision(false)
    }
  }

  const reviews = submission.reviews || []
  const reviewers = reviewersData?.reviewers || []
  const completedReviews = reviews.filter((r: any) => r.status === "COMPLETED")
  const avgScore = completedReviews.length > 0
    ? (completedReviews.reduce((sum: number, r: any) => sum + (r.score || 0), 0) / completedReviews.length).toFixed(1)
    : null

  return (
    <div className="container mx-auto py-6 max-w-6xl">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" asChild className="mb-4">
          <Link href="/editorial/submissions">
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Submissions
          </Link>
        </Button>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <StatusBadge status={submission.status} />
              <Badge variant="outline">{submission.paperType || "FULL_PAPER"}</Badge>
            </div>
            <h1 className="text-2xl font-bold mb-2">{submission.title}</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>
                {submission.authors?.map((a: any) => a.name || a.fullName).join(", ") || "No authors"}
              </span>
            </div>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span>#{submission.submissionNumber || submission.id}</span>
              <span>•</span>
              <span>{submission.conference?.shortName || submission.conferenceName}</span>
              <span>•</span>
              <span>Submitted: {safeFormatDate(submission.submittedAt)}</span>
            </div>
          </div>

          {/* Review Stats */}
          <Card className="w-full md:w-auto md:min-w-[200px]">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{completedReviews.length}/{reviews.length}</div>
                  <div className="text-xs text-muted-foreground">Reviews</div>
                </div>
                {avgScore && (
                  <>
                    <Separator orientation="vertical" className="h-10" />
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{avgScore}</div>
                      <div className="text-xs text-muted-foreground">Avg Score</div>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({reviews.length})</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="services">Services ({selectedServicesCount})</TabsTrigger>
          <TabsTrigger value="decision">Decision</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Abstract */}
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Abstract</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {submission.abstract || "No abstract provided."}
                </p>
              </CardContent>
            </Card>

            {/* Submission Details */}
            <Card>
              <CardHeader>
                <CardTitle>Submission Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground shrink-0">Conference</span>
                  <span className="font-medium text-right">{submission.conference?.name || submission.conferenceName}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Track</span>
                  <span className="font-medium">{submission.track?.name || submission.track || "General"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paper Type</span>
                  <span className="font-medium">{submission.paperType || "Full Paper"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Keywords</span>
                  <span className="font-medium">{submission.keywords?.join(", ") || "None"}</span>
                </div>
              </CardContent>
            </Card>

            {/* Authors */}
            <Card>
              <CardHeader>
                <CardTitle>Authors</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {submission.authors?.map((author: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                        {(author.name || author.fullName || "?").charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">
                          {author.name || author.fullName}
                          {idx === 0 && <Badge variant="secondary" className="ml-2 text-xs">Corresponding</Badge>}
                        </p>
                        <p className="text-sm text-muted-foreground">{author.email}</p>
                        {author.affiliation && (
                          <p className="text-sm text-muted-foreground">{author.affiliation}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Reviews Tab */}
        <TabsContent value="reviews" className="space-y-4">
          {/* Assign Reviewer */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Assign Reviewer
              </CardTitle>
              <CardDescription>Select a reviewer to assign to this submission</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <Select onValueChange={handleAssignReviewer} disabled={isAssigning}>
                  <SelectTrigger className="w-[300px]">
                    <SelectValue placeholder="Select a reviewer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {reviewers.map((reviewer: any) => (
                      <SelectItem key={reviewer.id} value={reviewer.id}>
                        {reviewer.name} ({reviewer.expertise || "General"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isAssigning && <Loader2 className="h-5 w-5 animate-spin" />}
              </div>
            </CardContent>
          </Card>

          {/* Review List */}
          {reviews.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No reviewers assigned yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reviews.map((review: any, idx: number) => (
                <Card key={review.id || idx}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {review.reviewer?.name || `Reviewer ${idx + 1}`}
                        </CardTitle>
                        <CardDescription>
                          {review.reviewer?.email || ""}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        {review.status === "COMPLETED" ? (
                          <>
                            <Badge variant="default" className="bg-green-500">Completed</Badge>
                            {review.score && (
                              <Badge variant="outline" className="text-lg font-bold">
                                {review.score}/10
                              </Badge>
                            )}
                          </>
                        ) : review.status === "IN_PROGRESS" ? (
                          <Badge variant="secondary">In Progress</Badge>
                        ) : (
                          <Badge variant="outline">Pending</Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  {review.status === "COMPLETED" && (
                    <CardContent className="space-y-4">
                      {review.recommendation && (
                        <div>
                          <h4 className="font-medium mb-1">Recommendation</h4>
                          <Badge variant={
                            review.recommendation === "ACCEPT" ? "default" :
                            review.recommendation === "REJECT" ? "destructive" :
                            "secondary"
                          }>
                            {review.recommendation}
                          </Badge>
                        </div>
                      )}
                      {review.comments && (
                        <div>
                          <h4 className="font-medium mb-1">Comments</h4>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {review.comments}
                          </p>
                        </div>
                      )}
                      {review.confidentialComments && (
                        <div>
                          <h4 className="font-medium mb-1 text-orange-600">Confidential Comments (Editor Only)</h4>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {review.confidentialComments}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Files Tab */}
        <TabsContent value="files" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Files</CardTitle>
            </CardHeader>
            <CardContent>
              {submission.fileUrl ? (
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-blue-500" />
                    <div>
                      <p className="font-medium">
                        {(() => {
                          try {
                            const url = new URL(submission.fileUrl)
                            const pathParts = url.pathname.split("/")
                            const filename = pathParts[pathParts.length - 1]
                            return decodeURIComponent(filename).replace(/^\d+-/, "")
                          } catch {
                            return "Manuscript"
                          }
                        })()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Uploaded {safeFormatDate(submission.submittedAt)}
                      </p>
                    </div>
                  </div>
                  <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const link = document.createElement("a")
                        link.href = submission.fileUrl
                        link.download = "manuscript"
                        link.click()
                      }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No files uploaded.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Author Services
              </CardTitle>
              <CardDescription>
                Manage publication services requested by the author for this submission
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                // Services are stored in metadata.selectedServices as an array of service IDs
                const metadata = typeof submission.metadata === "string" 
                  ? JSON.parse(submission.metadata) 
                  : (submission.metadata || {})
                const selectedServices: string[] = metadata.selectedServices || []
                const servicesAddedAt = metadata.servicesAddedAt
                
                if (selectedServices.length > 0) {
                  return (
                    <div className="space-y-4">
                      {selectedServices.map((serviceId: string, idx: number) => {
                        const serviceName = serviceNameMap[serviceId] || serviceId.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase())
                        return (
                          <div
                            key={serviceId || idx}
                            className="flex items-center justify-between p-4 border rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              {serviceId === "plagiarism-check" ? (
                                <FileEdit className="h-8 w-8 text-blue-500" />
                              ) : serviceId === "manuscript-editing" ? (
                                <BookOpen className="h-8 w-8 text-purple-500" />
                              ) : serviceId === "journal-matching" ? (
                                <Globe className="h-8 w-8 text-green-500" />
                              ) : serviceId === "proofreading" ? (
                                <FileText className="h-8 w-8 text-orange-500" />
                              ) : serviceId === "peer-review" ? (
                                <Users className="h-8 w-8 text-indigo-500" />
                              ) : (
                                <Settings className="h-8 w-8 text-gray-500" />
                              )}
                              <div>
                                <p className="font-medium">{serviceName}</p>
                                <p className="text-sm text-muted-foreground">
                                  Status:{" "}
                                  <Badge variant="outline">Pending</Badge>
                                </p>
                                {servicesAddedAt && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    Requested: {safeFormatDate(servicesAddedAt)}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                Process
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                }
                
                return (
                  <div className="text-center py-8 text-muted-foreground">
                    <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No services requested for this submission.</p>
                    <p className="text-sm mt-2">
                      Authors can request services like plagiarism checks, manuscript
                      editing, or proofreading during submission.
                    </p>
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Decision Tab */}
        <TabsContent value="decision" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Make Decision</CardTitle>
              <CardDescription>
                Review the submission and reviews, then make a final decision.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {submission.status === "ACCEPTED" || submission.status === "REJECTED" ? (
                <>
                  <div className={`p-4 rounded-lg ${
                    submission.status === "ACCEPTED" ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
                  } border`}>
                    <div className="flex items-center gap-2">
                      {submission.status === "ACCEPTED" ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-600" />
                      )}
                      <span className="font-medium">
                        This submission has been {submission.status.toLowerCase()}.
                      </span>
                    </div>
                    {submission.decisionComments && (
                      <p className="mt-2 text-sm">{submission.decisionComments}</p>
                    )}
                  </div>

                  {submission.status === "ACCEPTED" && (
                    <div className="mt-4 flex items-center gap-3">
                      <Button variant="outline" asChild>
                        <Link href={`/admin/certificates?submissionId=${submissionId}&type=PRESENTATION`}>
                          <FileText className="h-4 w-4 mr-2" />
                          Generate Presentation Certificate
                        </Link>
                      </Button>
                      <Button variant="outline" asChild>
                        <Link href={`/admin/certificates?submissionId=${submissionId}&type=PUBLICATION`}>
                          <Download className="h-4 w-4 mr-2" />
                          Generate Publication Certificate
                        </Link>
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Decision</label>
                    <Select value={decision} onValueChange={setDecision}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select decision..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACCEPTED">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            Accept
                          </div>
                        </SelectItem>
                        <SelectItem value="REVISION_REQUESTED">
                          <div className="flex items-center gap-2">
                            <RotateCcw className="h-4 w-4 text-orange-500" />
                            Request Revision
                          </div>
                        </SelectItem>
                        <SelectItem value="REJECTED">
                          <div className="flex items-center gap-2">
                            <XCircle className="h-4 w-4 text-red-500" />
                            Reject
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Comments to Author</label>
                    <Textarea
                      placeholder="Enter comments for the author..."
                      value={decisionComments}
                      onChange={(e) => setDecisionComments(e.target.value)}
                      rows={4}
                    />
                  </div>

                  <Button
                    onClick={handleMakeDecision}
                    disabled={isMakingDecision || !decision}
                    className="w-full"
                  >
                    {isMakingDecision ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Submit Decision"
                    )}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Decision History Section */}
          {(() => {
            const decisionHistory = parseDecisionHistory(submission.internalNotes)
            if (decisionHistory.length === 0) return null
            
            return (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Decision History
                  </CardTitle>
                  <CardDescription>
                    Previous decisions and comments for this submission.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {decisionHistory.map((entry, index) => (
                      <div 
                        key={index} 
                        className={`p-4 rounded-lg border ${
                          entry.decision === "Accepted" 
                            ? "bg-green-50 border-green-200" 
                            : entry.decision === "Rejected"
                            ? "bg-red-50 border-red-200"
                            : "bg-orange-50 border-orange-200"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {entry.decision === "Accepted" ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : entry.decision === "Rejected" ? (
                              <XCircle className="h-4 w-4 text-red-600" />
                            ) : (
                              <RotateCcw className="h-4 w-4 text-orange-600" />
                            )}
                            <span className="font-medium text-sm">
                              {entry.decision}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {(() => {
                              try {
                                return format(new Date(entry.date), "MMM d, yyyy 'at' h:mm a")
                              } catch {
                                return entry.date
                              }
                            })()}
                          </span>
                        </div>
                        <div className="flex items-start gap-2 mt-2">
                          <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                          <p className="text-sm text-muted-foreground">
                            {entry.comments}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })()}
        </TabsContent>
      </Tabs>
    </div>
  )
}

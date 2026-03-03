"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { RevisionSubmissionForm } from "@/components/submissions/revision-submission-form"
import { RejectionDetailsCard } from "@/components/submissions/rejection-details-card"
import { StatusBadge } from "@/components/ui/status-badge"
import useSWR from "swr"
import { ServicesBadge } from "@/components/submissions/services-badge"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  Download,
  FileText,
  Upload,
  Clock,
  AlertCircle,
  XCircle,
  Send,
  CreditCard,
  Eye,
  Users,
  Copy,
  MessageSquare,
  CheckCircle,
  Check,
  RotateCcw,
  Paperclip,
  CheckSquare,
  Gavel,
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

const statusConfig: Record<
  string,
  {
    label: string
    variant: "default" | "secondary" | "destructive" | "outline"
    bannerBg: string
    bannerText: string
    bannerBorder: string
    icon: React.ReactNode
    message: string
  }
> = {
  DRAFT: {
    label: "Draft",
    variant: "secondary",
    bannerBg: "bg-gray-50",
    bannerText: "text-gray-800",
    bannerBorder: "border-gray-200",
    icon: <ChevronLeft className="h-5 w-5" />,
    message: "Your paper is in draft mode. Complete your submission to send it for review.",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    variant: "default",
    bannerBg: "bg-amber-50",
    bannerText: "text-amber-800",
    bannerBorder: "border-amber-200",
    icon: <Clock className="h-5 w-5" />,
    message: "Your paper is currently being reviewed. You will be notified when a decision is made.",
  },
  REVISION_REQUESTED: {
    label: "Revision Required",
    variant: "outline",
    bannerBg: "bg-orange-50",
    bannerText: "text-orange-800",
    bannerBorder: "border-orange-200",
    icon: <AlertCircle className="h-5 w-5" />,
    message: "Reviewers have requested revisions. Please address the feedback and resubmit.",
  },
  ACCEPTED: {
    label: "Accepted",
    variant: "default",
    bannerBg: "bg-green-50",
    bannerText: "text-green-800",
    bannerBorder: "border-green-200",
    icon: <CheckCircle className="h-5 w-5" />,
    message: "Congratulations! Your paper has been accepted.",
  },
  REJECTED: {
    label: "Rejected",
    variant: "destructive",
    bannerBg: "bg-red-50",
    bannerText: "text-red-800",
    bannerBorder: "border-red-200",
    icon: <XCircle className="h-5 w-5" />,
    message: "Unfortunately, your paper was not accepted. Please review the feedback below.",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    variant: "secondary",
    bannerBg: "bg-gray-50",
    bannerText: "text-gray-600",
    bannerBorder: "border-gray-200",
    icon: <XCircle className="h-5 w-5" />,
    message: "This paper has been withdrawn from consideration.",
  },
  PUBLISHED: {
    label: "Published",
    variant: "default",
    bannerBg: "bg-emerald-50",
    bannerText: "text-emerald-800",
    bannerBorder: "border-emerald-200",
    icon: <Eye className="h-5 w-5" />,
    message: "Your paper has been published in the conference proceedings.",
  },
}

const revisionStatusLabels: Record<
  string,
  { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
> = {
  pending: { label: "Pending", variant: "secondary" },
  submitted: { label: "Submitted", variant: "default" },
  under_review: { label: "Under Review", variant: "outline" },
  completed: { label: "Completed", variant: "default" },
}

const ProgressTimeline = ({
  status,
  cameraReady,
  registration,
}: {
  status: string
  cameraReady?: { status: string } | null
  registration?: boolean
}) => {
  const steps = [
    { key: "draft", label: "Draft", icon: ChevronLeft },
    { key: "submitted", label: "Submitted", icon: Send },
    { key: "review", label: "Under Review", icon: Clock },
    { key: "decision", label: "Decision", icon: CheckCircle },
    { key: "camera-ready", label: "Camera-Ready", icon: Upload },
    { key: "registered", label: "Registered", icon: CreditCard },
  ]

  const getStepStatus = (stepKey: string) => {
    const statusMap: Record<string, number> = {
      DRAFT: 0,
      UNDER_REVIEW: 2,
      REVISION_REQUESTED: 2,
      ACCEPTED: 3,
      REJECTED: 3,
      WITHDRAWN: -1,
      PUBLISHED: 5,
    }

    const currentStep = statusMap[status] ?? 0
    const stepIndex = steps.findIndex((s) => s.key === stepKey)

    if (status === "WITHDRAWN") return "inactive"
    if (status === "REJECTED" && stepIndex >= 3) return stepIndex === 3 ? "error" : "inactive"

    if (stepKey === "camera-ready" && status === "ACCEPTED") {
      if (cameraReady?.status === "approved") return "complete"
      if (cameraReady?.status === "submitted" || cameraReady?.status === "pending") return "current"
      if (cameraReady?.status === "rejected") return "error"
      return currentStep >= 3 ? "current" : "inactive"
    }

    if (stepKey === "registered" && status === "ACCEPTED") {
      if (registration) return "complete"
      if (cameraReady?.status === "approved") return "current"
      return "inactive"
    }

    if (stepIndex < currentStep) return "complete"
    if (stepIndex === currentStep) return "current"
    if (stepKey === "submitted" && currentStep >= 1) return "complete"
    return "inactive"
  }

  return (
    <div className="w-full py-4">
      <div className="grid grid-cols-6">
        {steps.map((step, index) => {
          const stepStatus = getStepStatus(step.key)
          const Icon = step.icon

          return (
            <div key={step.key} className="flex flex-col items-center">
              <div className="flex items-center w-full">
                {index === 0 ? (
                  <div className="h-0.5 flex-1" />
                ) : (
                  <div
                    className={`h-0.5 flex-1 ${
                      stepStatus === "complete" ? "bg-green-500" : stepStatus === "error" ? "bg-red-300" : "bg-gray-200"
                    }`}
                  />
                )}
                <div
                  className={`
                  relative flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all shrink-0
                  ${stepStatus === "complete" ? "bg-green-500 border-green-500 text-white" : ""}
                  ${stepStatus === "current" ? "bg-blue-500 border-blue-500 text-white" : ""}
                  ${stepStatus === "error" ? "bg-red-500 border-red-500 text-white" : ""}
                  ${stepStatus === "inactive" ? "bg-gray-100 border-gray-200 text-gray-400" : ""}
                `}
                >
                  {stepStatus === "complete" ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : stepStatus === "error" ? (
                    <XCircle className="h-5 w-5" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                {index === steps.length - 1 ? (
                  <div className="h-0.5 flex-1" />
                ) : (
                  <div
                    className={`h-0.5 flex-1 ${
                      getStepStatus(steps[index + 1].key) === "complete" || stepStatus === "complete"
                        ? "bg-green-500"
                        : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
              <span
                className={`mt-2 text-xs font-medium text-center ${
                  stepStatus === "current"
                    ? "text-blue-600"
                    : stepStatus === "complete"
                      ? "text-green-600"
                      : stepStatus === "error"
                        ? "text-red-600"
                        : "text-gray-400"
                }`}
              >
                {step.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const NextActionCard = ({
  submission,
  onCameraReadyClick,
}: {
  submission: any
  onCameraReadyClick: () => void
}) => {
  const router = useRouter()
  const { status, cameraReady, isRegistered } = submission

  // Determine the next action based on current state
  if (status === "DRAFT") {
    return (
      <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg border border-gray-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-200 rounded-full">
            <Send className="h-5 w-5 text-gray-600" />
          </div>
          <div>
            <p className="font-medium">Ready to submit?</p>
            <p className="text-sm text-muted-foreground">Complete your paper and submit for review</p>
          </div>
        </div>
        <Button
          onClick={() => {
            const conferenceId = submission.conference?.id || ""
            const conferenceName = submission.conference?.shortName || submission.conference?.name || ""
            const submissionType = submission.submissionType?.toLowerCase().includes("full") ? "full-paper" : "abstract"
            const trackId = submission.track?.id || ""
            router.push(
              `/submissions/new?conferenceId=${encodeURIComponent(conferenceId)}&conferenceName=${encodeURIComponent(conferenceName)}&submissionType=${submissionType}&trackId=${encodeURIComponent(trackId)}`,
            )
          }}
        >
          <Send className="h-4 w-4 mr-2" />
          Submit Paper
        </Button>
      </div>
    )
  }

  if (status === "REVISION_REQUESTED") {
    return (
      <div className="flex items-center justify-between p-4 bg-orange-100 rounded-lg border border-orange-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-200 rounded-full">
            <Upload className="h-5 w-5 text-orange-600" />
          </div>
          <div>
            <p className="font-medium text-orange-800">Revision Required</p>
            <p className="text-sm text-orange-700">Address reviewer feedback and submit your revised paper</p>
          </div>
        </div>
        <Button
          className="bg-orange-600 hover:bg-orange-700"
          onClick={() => {
            const conferenceId = submission.conference?.id || ""
            const conferenceName = submission.conference?.shortName || submission.conference?.name || ""
            const submissionType = submission.submissionType?.toLowerCase().includes("full") ? "full-paper" : "abstract"
            const trackId = submission.track?.id || ""
            router.push(
              `/submissions/new?conferenceId=${encodeURIComponent(conferenceId)}&conferenceName=${encodeURIComponent(conferenceName)}&submissionType=${submissionType}&trackId=${encodeURIComponent(trackId)}`,
            )
          }}
        >
          <Upload className="h-4 w-4 mr-2" />
          Submit Revision
        </Button>
      </div>
    )
  }

  if (status === "ACCEPTED") {
    if (cameraReady?.status === "rejected") {
      return (
        <div className="flex items-center justify-between p-4 bg-red-100 rounded-lg border border-red-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-200 rounded-full">
              <AlertCircle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="font-medium text-red-800">Camera-Ready Rejected</p>
              <p className="text-sm text-red-700">
                Please address the feedback and resubmit your camera-ready manuscript
              </p>
            </div>
          </div>
          <Button variant="destructive" onClick={onCameraReadyClick}>
            <Upload className="h-4 w-4 mr-2" />
            Resubmit
          </Button>
        </div>
      )
    }

    if (!cameraReady || !cameraReady.status || cameraReady.status === "pending" || cameraReady.status === "submitted") {
      const isPending = cameraReady?.status === "pending" || cameraReady?.status === "submitted"
      return (
        <div
          className={`flex items-center justify-between p-4 rounded-lg border ${
            isPending ? "bg-amber-100 border-amber-200" : "bg-blue-100 border-blue-200"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${isPending ? "bg-amber-200" : "bg-blue-200"}`}>
              <Upload className={`h-5 w-5 ${isPending ? "text-amber-600" : "text-blue-600"}`} />
            </div>
            <div>
              <p className={`font-medium ${isPending ? "text-amber-800" : "text-blue-800"}`}>
                {isPending ? "Camera-Ready Under Review" : "Upload Camera-Ready"}
              </p>
              <p className={`text-sm ${isPending ? "text-amber-700" : "text-blue-700"}`}>
                {isPending
                  ? "Your camera-ready manuscript is being reviewed"
                  : "Upload your final formatted manuscript for publication"}
              </p>
            </div>
          </div>
          <Button className={isPending ? "bg-amber-600 hover:bg-amber-700" : ""} onClick={onCameraReadyClick}>
            <Upload className="h-4 w-4 mr-2" />
            {isPending ? "Update" : "Upload"}
          </Button>
        </div>
      )
    }

    if (cameraReady?.status === "approved" && !isRegistered) {
      const conferenceId = submission.conference?.id || ""
      const conferenceName = encodeURIComponent(submission.conference?.shortName || submission.conference?.name || "")
      const paperId = submission.paperId

      return (
        <div className="flex items-center justify-between p-4 bg-green-100 rounded-lg border border-green-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-200 rounded-full">
              <CreditCard className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-green-800">Register for Conference</p>
              <p className="text-sm text-green-700">Camera-ready approved! Complete your registration to finalize</p>
            </div>
          </div>
          <Button className="bg-green-600 hover:bg-green-700" asChild>
            <Link href={`/checkout?conferenceId=${conferenceId}&conferenceName=${conferenceName}&paperId=${paperId}`}>
              <CreditCard className="h-4 w-4 mr-2" />
              Register Now
            </Link>
          </Button>
        </div>
      )
    }

    if (cameraReady?.status === "approved" && isRegistered) {
      return (
        <div className="flex items-center justify-between p-4 bg-emerald-100 rounded-lg border border-emerald-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-200 rounded-full">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-medium text-emerald-800">All Complete!</p>
              <p className="text-sm text-emerald-700">Your paper is ready for publication in the proceedings</p>
            </div>
          </div>
          <Button variant="outline" asChild>
            <Link href="/conference-passes">
              <CreditCard className="h-4 w-4 mr-2" />
              View Pass
            </Link>
          </Button>
        </div>
      )
    }
  }

  return null
}

// Service ID to name mapping
const serviceNameMap: Record<string, string> = {
  "manuscript-editing": "Manuscript Editing",
  "plagiarism-check": "Plagiarism Check",
  "journal-matching": "Journal Scope Matching",
  "proofreading": "Proofreading + Formatting",
  "peer-review": "Pre-submission Peer Review",
  "submission-assistance": "Journal Submission Assistance",
  "publication-pathway": "Publication Pathway - Scopus/WoS",
}

const SubmissionDetailClient = ({ paperId }: { paperId: string }) => {
  const [activeTab, setActiveTab] = useState("details")
  const [showRevisionForm, setShowRevisionForm] = useState(false)
  const [showCameraReadyModal, setShowCameraReadyModal] = useState(false)
  const [authorsExpanded, setAuthorsExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  // Fetch submission data from API
  const { data: apiData, error, isLoading } = useSWR(`/api/submissions/${paperId}`, fetcher)

  // Transform API data to match expected format
  const submission = apiData ? {
    ...apiData,
    paperId: apiData.submissionNumber || paperId,
    submissionType: apiData.paperType || "FULL_PAPER",
    conference: apiData.conference || { name: "Unknown Conference", shortName: "Unknown" },
    track: typeof apiData.track === 'string' 
      ? { name: apiData.track } 
      : (apiData.track || { name: "Unknown Track" }),
    authors: apiData.authors || [],
    services: (() => {
      // Parse services from metadata
      const metadata = typeof apiData.metadata === 'string' ? JSON.parse(apiData.metadata) : (apiData.metadata || {})
      const serviceIds = metadata.selectedServices || []
      return serviceIds.map((id: string) => ({
        id,
        name: serviceNameMap[id] || id,
        status: "pending"
      }))
    })(),
    reviews: apiData.reviews || [],
    revisionRounds: apiData.revisionRequests || [],
    cameraReady: null,
    registration: { isRegistered: false },
    acceptance: apiData.status === "ACCEPTED" ? {
      presentationType: "Oral Presentation",
      sessionName: "TBD",
      cameraReadyDeadline: "TBD",
      registrationDeadline: "TBD",
    } : null,
    publication: null,
    currentFile: apiData.fileUrl ? {
      name: apiData.fileName || "manuscript.pdf",
      size: apiData.fileSize || 0,
      uploadedAt: apiData.submittedAt || apiData.createdAt,
      url: apiData.fileUrl
    } : null,
    // Construct files array for the Files tab
    // Always extract filename from URL first (more reliable), then fall back to DB fileName
    files: apiData.files || (apiData.fileUrl ? [{
      id: apiData.id,
      name: (() => {
        try {
          // Extract filename from URL path (e.g., ".../1769710020134-s41469-019-0050-0.docx")
          const url = new URL(apiData.fileUrl)
          const pathParts = url.pathname.split('/')
          const urlFilename = pathParts[pathParts.length - 1]
          if (urlFilename) {
            // Remove timestamp prefix if present (e.g., "1769710020134-filename.pdf" -> "filename.pdf")
            const decoded = decodeURIComponent(urlFilename)
            const withoutTimestamp = decoded.replace(/^\d+-/, '')
            return withoutTimestamp || decoded
          }
        } catch {
          // Fall through to fallback
        }
        // Fall back to DB fileName or default
        return apiData.fileName && apiData.fileName !== "manuscript.pdf" 
          ? apiData.fileName 
          : "Uploaded Document"
      })(),
      url: apiData.fileUrl,
      size: apiData.fileSize && apiData.fileSize > 0 
        ? `${(apiData.fileSize / (1024 * 1024)).toFixed(2)} MB` 
        : "Size not available",
      type: "Manuscript",
      uploadedAt: apiData.submittedAt || apiData.createdAt,
    }] : []),
    _count: {
      reviews: apiData.reviews?.length || 0,
      coAuthors: (apiData.authors?.length || 1) - 1,
    }
  } : null

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-muted-foreground">Loading submission details...</p>
      </div>
    )
  }

  // Error or not found state
  if (error || !submission) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4">
        <h1 className="text-2xl font-bold">Submission not found</h1>
        <p className="text-muted-foreground">The submission you&apos;re looking for doesn&apos;t exist.</p>
        <Button onClick={() => router.push("/submissions")}>
          <ChevronLeft className="h-4 w-4 mr-2" />
          Back to Submissions
        </Button>
      </div>
    )
  }

  const trackName = typeof submission.track === 'string' 
    ? submission.track 
    : (submission.track?.name || "Unknown Track")

  const getStageText = () => {
    switch (submission.status) {
      case "DRAFT":
        return "Awaiting Submission"
      case "UNDER_REVIEW":
        return "Review in Progress"
      case "REVISION_REQUESTED":
        return "Revision Required"
      case "ACCEPTED":
        if (!submission.cameraReady || submission.cameraReady.status === "pending") {
          return "Camera-Ready Required"
        } else if (submission.cameraReady.status === "submitted") {
          return "Camera-Ready Under Review"
        } else if (submission.cameraReady.status === "approved") {
          if (!submission.registration?.isRegistered) {
            return "Registration Required"
          }
          return "Complete"
        } else if (submission.cameraReady.status === "rejected") {
          return "Camera-Ready Revision Required"
        }
        return null
      default:
        return null
    }
  }

  const copySubmissionId = async () => {
    try {
      await navigator.clipboard.writeText(submission.paperId)
      setCopied(true)
      toast({
        title: "Copied!",
        description: "Paper ID copied to clipboard",
      })
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to copy paper ID",
        variant: "destructive",
      })
    }
  }

  const formatAuthors = () => {
    if (!submission.authors || submission.authors.length === 0) return null

    const allAuthors = submission.authors.map((a) => a.name)
    const remaining = allAuthors.length - 2

    if (remaining <= 0) {
      // No need for expand/collapse if 2 or fewer authors
      return <span>{allAuthors.join(", ")}</span>
    }

    if (authorsExpanded) {
      // Show all authors + "Show less" button
      return (
        <>
          <span>{allAuthors.join(", ")}</span>
          <button
            onClick={() => setAuthorsExpanded(false)}
            className="ml-1 text-primary hover:underline cursor-pointer"
          >
            Show less
          </button>
        </>
      )
    }

    // Collapsed: show first 2 + "+X more" button
    const displayedAuthors = allAuthors.slice(0, 2).join(", ")
    return (
      <>
        <span>{displayedAuthors}</span>
        <button onClick={() => setAuthorsExpanded(true)} className="ml-1 text-primary hover:underline cursor-pointer">
          +{remaining} more
        </button>
      </>
    )
  }

  const stageText = getStageText()

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 pt-0 max-w-5xl mx-auto w-full">
      <Link
        href="/submissions"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground w-fit"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Submissions
      </Link>

      <Card className="py-0">
        <CardContent className="p-6 space-y-2">
          {/* Status badge and stage */}
          <div className="flex items-center gap-2">
            <StatusBadge status={submission.status} />
            {stageText && <span className="text-sm text-muted-foreground">• {stageText}</span>}
          </div>

          {/* Paper title */}
          <h1 className="text-2xl font-bold tracking-tight">{submission.title}</h1>

          {/* Authors */}
          {submission.authors && submission.authors.length > 0 && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              {formatAuthors()}
            </div>
          )}

          {/* Metadata: Conference, Track, Type, Date, and Submission ID with copy */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <span>{submission.conference.shortName}</span>
            <span>•</span>
            <span>{trackName}</span>
            <span>•</span>
            <span>{submission.submissionType === "conference-publication" ? "Conference & Publication" : (submission.submissionType?.replace("_", " ") || "Full Paper")}</span>
            <span>•</span>
            <span>{safeFormatDate(submission.createdAt || submission.submissionDate)}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              #{submission.paperId}
              <button
                onClick={copySubmissionId}
                className="p-0.5 hover:bg-muted rounded transition-colors"
                title={copied ? "Copied!" : "Copy paper ID"}
              >
                {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
              </button>
            </span>
            {submission.services && submission.services.length > 0 && (
              <>
                <span>•</span>
                <ServicesBadge services={submission.services} />
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardContent className="p-6">
          <ProgressTimeline
            status={submission.status}
            cameraReady={submission.cameraReady}
            registration={submission.registration}
          />
        </CardContent>
      </Card>

      <NextActionCard submission={submission} onCameraReadyClick={() => setShowCameraReadyModal(true)} />

      {/* Status-specific content */}
      {submission.status === "REVISION_REQUESTED" && (
        <RevisionSubmissionForm
          submissionId={submission.id}
          submissionTitle={submission.title}
          currentRound={{
            roundNumber: 1,
            requestedAt: new Date().toISOString(),
            requestedBy: "Editorial Office",
            comments:
              "Please address the following concerns raised during the review process:\n\n1. The methodology section needs more detail about the experimental setup.\n2. Please expand the literature review to include recent publications from 2023-2024.\n3. The results presentation should include statistical significance tests.\n4. Please improve the quality of Figure 2 and Figure 4.",
            attachments: [
              { name: "Review_Guidelines.pdf", url: "#", size: "245 KB" },
              { name: "Formatting_Template.docx", url: "#", size: "128 KB" },
            ],
            checklist: ["methodology", "literature", "results", "figures"],
            deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            status: "pending",
          }}
          previousRounds={[]}
          onSubmitRevision={async (data) => {
            console.log("Submitting revision:", data)
          }}
        />
      )}

      {submission.status === "REJECTED" &&
        (submission.rejection ? (
          <RejectionDetailsCard
            rejection={{
              category: submission.rejection.category,
              reason: submission.rejection.reason,
              detailedComments: submission.rejection.detailedComments,
              rejectedBy: submission.rejection.rejectedBy,
              rejectedAt:
                submission.rejection.rejectedAt instanceof Date
                  ? submission.rejection.rejectedAt.toISOString()
                  : submission.rejection.rejectedAt,
              allowResubmission: submission.rejection.allowResubmission,
            }}
            submissionTitle={submission.title}
          />
        ) : (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-800 flex items-center gap-2">
                <XCircle className="h-5 w-5" />
                Paper Rejected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Unfortunately, your paper was not accepted. Please review the feedback from the reviewers.
              </p>
            </CardContent>
          </Card>
        ))}

      {submission.status === "WITHDRAWN" && (
        <Card className="border-gray-300 bg-gray-50">
          <CardHeader>
            <CardTitle className="text-gray-700 flex items-center gap-2">
              <XCircle className="h-5 w-5" />
              Paper Withdrawn
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              This paper has been withdrawn from the conference and is no longer under consideration.
            </p>
            {submission.withdrawnAt && (
              <div className="text-sm">
                <span className="text-muted-foreground">Withdrawn on: </span>
                <span className="font-medium">{safeFormatDate(submission.withdrawnAt)}</span>
              </div>
            )}
            {submission.withdrawalReason && (
              <div className="text-sm">
                <span className="text-muted-foreground">Reason: </span>
                <span>{submission.withdrawalReason}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Camera-ready feedback for ACCEPTED papers with rejected camera-ready */}
      {submission.status === "ACCEPTED" &&
        submission.cameraReady?.status === "rejected" &&
        submission.cameraReady.feedback && (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-800 flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Camera-Ready Feedback
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-red-700 italic">"{submission.cameraReady.feedback}"</p>
            </CardContent>
          </Card>
        )}

      {/* Tabs */}
      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({submission.reviews?.length || 0})</TabsTrigger>
          <TabsTrigger value="files">Files ({submission.files?.length || 0})</TabsTrigger>
          <TabsTrigger value="services">Services ({submission.services?.length || 0})</TabsTrigger>
        </TabsList>

        {/* Reviews Tab */}
        <TabsContent value="reviews" className="space-y-4">
          {/* Editorial Decision section */}
          {submission.acceptance?.decision && (
            <Card className="border-l-4 border-l-primary">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Gavel className="h-5 w-5" />
                  <CardTitle>Editorial Decision</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <Badge
                    variant={
                      submission.acceptance.decision.toLowerCase().includes("accept") ? "default" : "destructive"
                    }
                    className="text-sm px-3 py-1"
                  >
                    {submission.acceptance.decision}
                  </Badge>
                  {submission.acceptance.date && (
                    <span className="text-sm text-muted-foreground">
                      Decision made on: {safeFormatDate(submission.acceptance.date)}
                    </span>
                  )}
                </div>
                {submission.acceptance.comments && (
                  <div>
                    <h4 className="font-medium mb-2">Comments</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {submission.acceptance.comments}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Revision History section */}
          {submission.revisionRounds && submission.revisionRounds.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-5 w-5" />
                  <CardTitle>Revision History</CardTitle>
                </div>
                <CardDescription>Track your revision submissions and responses</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {submission.revisionRounds.map((round: any) => (
                  <div key={round.roundNumber} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Round {round.roundNumber}</h4>
                      <Badge variant={revisionStatusLabels[round.status]?.variant || "secondary"}>
                        {revisionStatusLabels[round.status]?.label || round.status}
                      </Badge>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Requested:</span> {safeFormatDate(round.requestedAt)}
                      </div>
                      {round.submittedAt && (
                        <div>
                          <span className="text-muted-foreground">Submitted:</span> {safeFormatDate(round.submittedAt)}
                        </div>
                      )}
                    </div>

                    {round.comments && (
                      <div>
                        <h5 className="text-sm font-medium mb-1">Editorial Comments</h5>
                        <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">"{round.comments}"</p>
                      </div>
                    )}

                    {round.attachments && round.attachments.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                          <Paperclip className="h-3 w-3" />
                          Attachments from Editorial
                        </h5>
                        <div className="space-y-2">
                          {round.attachments.map((attachment: any) => (
                            <div
                              key={attachment.id}
                              className="flex items-center justify-between p-2 border rounded-md bg-muted/50"
                            >
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">{attachment.name}</span>
                                <span className="text-xs text-muted-foreground">({attachment.size})</span>
                              </div>
                              <Button variant="ghost" size="sm">
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {round.submittedFiles && round.submittedFiles.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium mb-2">Your Submitted Files</h5>
                        <div className="space-y-2">
                          {round.submittedFiles.map((file: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between p-2 border rounded-md">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-primary" />
                                <span className="text-sm">{file.name || file.fileName}</span>
                              </div>
                              <Button variant="ghost" size="sm">
                                <Download className="h-4 w-4 mr-1" />
                                Download
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {round.status === "pending" && (
                      <div className="pt-2">
                        <Button className="w-full sm:w-auto">
                          <Upload className="h-4 w-4 mr-2" />
                          Upload Revised Version
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {submission.reviews && submission.reviews.length > 0 ? (
            submission.reviews.map((review: any, index: number) => (
              <Card key={review.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">Review #{index + 1}</CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Score:</span>
                      <Badge variant={review.overallScore >= 7 ? "default" : "secondary"}>
                        {review.overallScore}/10
                      </Badge>
                    </div>
                  </div>
                  <CardDescription>
                    Confidence: {review.confidence || review.confidenceScore || "N/A"} • Submitted:{" "}
                    {safeFormatDate(review.submittedAt)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Summary</h4>
                    <p className="text-sm text-muted-foreground">{review.summary}</p>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-2 text-green-700">Strengths</h4>
                      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                        {review.strengths.map((s: string, i: number) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2 text-red-700">Weaknesses</h4>
                      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                        {review.weaknesses.map((w: string, i: number) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Detailed Comments</h4>
                    <p className="text-sm text-muted-foreground">{review.detailedComments}</p>
                  </div>

                  {/* Revision Requirements section */}
                  {review.revisionRequirements && review.revisionRequirements.length > 0 && (
                    <>
                      <Separator />
                      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                        <h4 className="font-medium mb-3 flex items-center gap-2 text-amber-700 dark:text-amber-400">
                          <CheckSquare className="h-4 w-4" />
                          Revision Requirements
                        </h4>
                        <ul className="space-y-2">
                          {review.revisionRequirements.map((req: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-2 text-sm">
                              <span className="text-amber-600 dark:text-amber-500 mt-0.5">•</span>
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}

                  <div className="pt-2 border-t">
                    <span className="text-sm font-medium">Recommendation: </span>
                    <Badge
                      variant={
                        review.recommendation.toLowerCase().includes("accept")
                          ? "default"
                          : review.recommendation.toLowerCase().includes("reject")
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {review.recommendation}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <MessageSquare className="h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-medium">No Reviews Yet</h3>
                <p className="text-sm text-muted-foreground">Reviews will appear here once they are submitted.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Files Tab */}
        <TabsContent value="files" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Files</CardTitle>
            </CardHeader>
            <CardContent>
              {submission.files && submission.files.length > 0 ? (
                <div className="space-y-3">
                  {submission.files.map((file: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4" />
                        <div>
                          <p className="font-medium">{file.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {file.type} • {file.size} • Uploaded {safeFormatDate(file.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (file.url) {
                            const link = document.createElement('a')
                            link.href = file.url
                            link.download = file.name || 'download'
                            link.target = '_blank'
                            document.body.appendChild(link)
                            link.click()
                            document.body.removeChild(link)
                          }
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No files uploaded yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4">
          {submission.status === "PUBLISHED" && submission.publication && (
            <Card className="border-emerald-200 bg-emerald-50">
              <CardHeader>
                <CardTitle className="text-emerald-800 flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Publication Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Published Date:</span>
                    <p className="font-medium">
                      {submission.publication?.publishedDate
                        ? safeFormatDate(submission.publication.publishedDate)
                        : "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Proceedings:</span>
                    <p className="font-medium">{submission.publication.proceedingsName}</p>
                  </div>
                  {submission.publication.doi && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground">DOI:</span>
                      <p className="font-medium font-mono text-sm">{submission.publication.doi}</p>
                    </div>
                  )}
                </div>
                {submission.publication.publicationUrl && (
                  <Button asChild>
                    <a href={submission.publication.publicationUrl} target="_blank" rel="noopener noreferrer">
                      <Link className="h-4 w-4 mr-2" />
                      View Published Paper
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Activity Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
              <CardDescription>Track the progress of your submission</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {/* Build timeline events dynamically */}
                {(() => {
                  const events: Array<{
                    id: string
                    title: string
                    description?: string
                    date: string | null
                    icon: "create" | "upload" | "submit" | "review" | "decision" | "camera" | "register" | "publish" | "service"
                    status: "completed" | "current" | "pending"
                  }> = []

                  // 1. Paper Created
                  if (submission.createdAt) {
                    events.push({
                      id: "created",
                      title: "Paper Created",
                      description: "Draft submission started",
                      date: submission.createdAt,
                      icon: "create",
                      status: "completed",
                    })
                  }

                  // 2. File Uploaded
                  if (submission.fileUrl) {
                    // Extract actual filename from URL
                    let uploadedFileName = "Manuscript uploaded"
                    try {
                      const url = new URL(submission.fileUrl)
                      const pathParts = url.pathname.split("/")
                      const urlFilename = pathParts[pathParts.length - 1]
                      if (urlFilename) {
                        const decoded = decodeURIComponent(urlFilename)
                        // Remove timestamp prefix if present (e.g., "1769710020134-filename.pdf")
                        uploadedFileName = decoded.replace(/^\d+-/, "") || decoded
                      }
                    } catch {
                      // Fall back to files array or default
                      uploadedFileName = submission.files?.[0]?.name || "Manuscript uploaded"
                    }
                    events.push({
                      id: "file-uploaded",
                      title: "File Uploaded",
                      description: uploadedFileName,
                      date: submission.submittedAt || submission.createdAt,
                      icon: "upload",
                      status: "completed",
                    })
                  }

                  // 3. Co-Authors Added
                  const authors = submission.authors || []
                  if (authors.length > 1) {
                    const coAuthorNames = authors.slice(1).map((a: any) => a.name || a.fullName).filter(Boolean).join(", ")
                    events.push({
                      id: "coauthors",
                      title: "Co-Authors Added",
                      description: coAuthorNames || `${authors.length - 1} co-author(s) added`,
                      date: submission.createdAt,
                      icon: "create",
                      status: "completed",
                    })
                  }

                  // 4. Services Selected
                  if (submission.services && submission.services.length > 0) {
                    const serviceNames = submission.services.map((s: any) => s.name).join(", ")
                    events.push({
                      id: "services",
                      title: "Services Selected",
                      description: serviceNames,
                      date: submission.createdAt,
                      icon: "service",
                      status: "completed",
                    })
                  }

                  // 5. Paper Submitted
                  if (submission.submittedAt) {
                    events.push({
                      id: "submitted",
                      title: "Paper Submitted",
                      description: `Submitted to ${submission.conference?.name || submission.conferenceName || "conference"}`,
                      date: submission.submittedAt,
                      icon: "submit",
                      status: "completed",
                    })
                  }

                  // 6. Under Review
                  if (submission.status === "UNDER_REVIEW" || submission.status === "REVISION_REQUESTED" || 
                      submission.status === "ACCEPTED" || submission.status === "REJECTED" || submission.status === "PUBLISHED") {
                    events.push({
                      id: "under-review",
                      title: "Under Review",
                      description: submission.reviewCount ? `${submission.reviewCount} reviewer(s) assigned` : "Review process started",
                      date: submission.submittedAt,
                      icon: "review",
                      status: submission.status === "UNDER_REVIEW" ? "current" : "completed",
                    })
                  }

                  // 7. Reviews Completed (if any)
                  if (submission.reviews && submission.reviews.length > 0) {
                    submission.reviews.forEach((review: any, idx: number) => {
                      if (review.completedAt || review.createdAt) {
                        events.push({
                          id: `review-${idx}`,
                          title: `Review ${idx + 1} Completed`,
                          description: review.recommendation ? `Recommendation: ${review.recommendation}` : "Review submitted",
                          date: review.completedAt || review.createdAt,
                          icon: "review",
                          status: "completed",
                        })
                      }
                    })
                  }

                  // 8. Decision Made
                  if (submission.status === "ACCEPTED" && submission.acceptedAt) {
                    events.push({
                      id: "accepted",
                      title: "Paper Accepted",
                      description: "Congratulations! Your paper has been accepted",
                      date: submission.acceptedAt,
                      icon: "decision",
                      status: "completed",
                    })
                  } else if (submission.status === "REJECTED" && submission.rejectedAt) {
                    events.push({
                      id: "rejected",
                      title: "Paper Rejected",
                      description: "Unfortunately, your paper was not accepted",
                      date: submission.rejectedAt,
                      icon: "decision",
                      status: "completed",
                    })
                  } else if (submission.status === "REVISION_REQUESTED") {
                    events.push({
                      id: "revision",
                      title: "Revision Requested",
                      description: "Please address the reviewer comments",
                      date: submission.lastRevisionAt || submission.updatedAt,
                      icon: "decision",
                      status: "current",
                    })
                  }

                  // 9. Camera-Ready Uploaded
                  if (submission.cameraReady?.status === "uploaded" || submission.cameraReadyFileUrl) {
                    events.push({
                      id: "camera-ready",
                      title: "Camera-Ready Uploaded",
                      description: "Final version submitted",
                      date: submission.cameraReady?.uploadedAt || submission.updatedAt,
                      icon: "camera",
                      status: "completed",
                    })
                  }

                  // 10. Registration Completed - Only show after paper is accepted
                  const acceptedStatuses = ["ACCEPTED", "CAMERA_READY", "REGISTERED", "PUBLISHED"]
                  if ((submission.registration || submission.registrationCategory) && 
                      acceptedStatuses.includes(submission.status)) {
                    events.push({
                      id: "registered",
                      title: "Registration Completed",
                      description: submission.registrationCategory || "Author registered for conference",
                      date: submission.updatedAt,
                      icon: "register",
                      status: "completed",
                    })
                  }

                  // 11. Published
                  if (submission.status === "PUBLISHED" && submission.publication) {
                    events.push({
                      id: "published",
                      title: "Paper Published",
                      description: submission.publication.doi ? `DOI: ${submission.publication.doi}` : "Available in proceedings",
                      date: submission.publication.publishedDate || submission.updatedAt,
                      icon: "publish",
                      status: "completed",
                    })
                  }

                  // Sort events by date (most recent first for display, but we'll reverse for timeline)
                  events.sort((a, b) => {
                    if (!a.date) return 1
                    if (!b.date) return -1
                    return new Date(a.date).getTime() - new Date(b.date).getTime()
                  })

                  // Render timeline with simple dot icons
                  return events.map((event, idx) => {
                    const isLast = idx === events.length - 1
                    const dotColors = {
                      completed: "bg-green-500",
                      current: "bg-blue-500",
                      pending: "bg-gray-300",
                    }

                    return (
                      <div key={event.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full ${dotColors[event.status]} mt-1`} />
                          {!isLast && <div className="w-px flex-1 bg-gray-200 min-h-[24px]" />}
                        </div>
                        <div className="pb-4">
                          <p className="font-medium text-sm">{event.title}</p>
                          {event.description && (
                            <p className="text-xs text-muted-foreground">{event.description}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {event.date ? safeFormatDate(event.date) : "Pending"}
                          </p>
                        </div>
                      </div>
                    )
                  })
                })()}

                {/* Show empty state if no events */}
                {!submission.createdAt && !submission.submittedAt && (
                  <p className="text-sm text-muted-foreground text-center py-4">No activity recorded yet.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services" className="space-y-4">
          {submission.services && submission.services.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Selected Services</CardTitle>
                <CardDescription>Additional services you've requested for this submission</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {submission.services.map((service: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <CheckSquare className="h-4 w-4 text-primary" />
                        <div>
                          <p className="font-medium">{service.name}</p>
                          <p className="text-sm text-muted-foreground capitalize">Status: {service.status}</p>
                        </div>
                      </div>
                      <Badge variant={service.status === "completed" ? "default" : "secondary"}>
                        {service.status === "completed" ? "Completed" : service.status === "in-progress" ? "In Progress" : "Pending"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-8">
                <p className="text-muted-foreground text-center">No additional services selected for this submission.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default SubmissionDetailClient

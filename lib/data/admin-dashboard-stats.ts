export interface SubmissionStatusData {
  status: string
  label: string
  count: number
  percentage: number
  color: string
}

export interface PipelineStage {
  stage: string
  count: number
}

export interface SubmissionTrendData {
  month: string
  submitted: number
  underReview: number
  accepted: number
  rejected: number
  revisionRequired: number
}

export interface ConferenceBreakdown {
  name: string
  total: number
  draft: number
  submitted: number
  underReview: number
  revisionRequired: number
  resubmitted: number
  accepted: number
  rejected: number
  cameraReady: number
  published: number
}

export const mockAdminDashboardStats = {
  overview: {
    totalSubmissions: 156,
    pendingReviews: 42,
    acceptedPapers: 68,
    activeReviewers: 34,
    totalRevenue: 45600,
    activeConferences: 2,
    overdueReviews: 8,
    recentSubmissions: 23,
  },

  submissionsByStatus: [
    { status: "DRAFT", label: "Draft", count: 12, percentage: 7.7, color: "#6B7280" },
    { status: "SUBMITTED", label: "Submitted", count: 18, percentage: 11.5, color: "#3B82F6" },
    { status: "UNDER_REVIEW", label: "Under Review", count: 24, percentage: 15.4, color: "#F59E0B" },
    { status: "REVISION_REQUIRED", label: "Revision Required", count: 15, percentage: 9.6, color: "#EF4444" },
    { status: "RESUBMITTED", label: "Resubmitted", count: 8, percentage: 5.1, color: "#8B5CF6" },
    { status: "ACCEPTED", label: "Accepted", count: 45, percentage: 28.8, color: "#10B981" },
    { status: "REJECTED", label: "Rejected", count: 11, percentage: 7.1, color: "#DC2626" },
    { status: "CAMERA_READY", label: "Camera Ready", count: 18, percentage: 11.5, color: "#06B6D4" },
    { status: "PUBLISHED", label: "Published", count: 5, percentage: 3.2, color: "#14B8A6" },
  ] as SubmissionStatusData[],

  pipeline: [
    { stage: "Submitted", count: 18 },
    { stage: "Under Review", count: 24 },
    { stage: "Revision Required", count: 15 },
    { stage: "Resubmitted", count: 8 },
    { stage: "Accepted", count: 45 },
    { stage: "Rejected", count: 11 },
    { stage: "Camera Ready", count: 18 },
    { stage: "Published", count: 5 },
  ] as PipelineStage[],

  submissionTrend: [
    { month: "Sep", submitted: 12, underReview: 8, accepted: 15, rejected: 2, revisionRequired: 5 },
    { month: "Oct", submitted: 18, underReview: 14, accepted: 20, rejected: 3, revisionRequired: 7 },
    { month: "Nov", submitted: 22, underReview: 19, accepted: 18, rejected: 4, revisionRequired: 9 },
    { month: "Dec", submitted: 15, underReview: 21, accepted: 25, rejected: 5, revisionRequired: 6 },
    { month: "Jan", submitted: 28, underReview: 24, accepted: 22, rejected: 6, revisionRequired: 11 },
    { month: "Feb", submitted: 18, underReview: 20, accepted: 15, rejected: 3, revisionRequired: 8 },
  ] as SubmissionTrendData[],

  byConference: [
    {
      name: "ICML 2025",
      total: 89,
      draft: 7,
      submitted: 10,
      underReview: 15,
      revisionRequired: 8,
      resubmitted: 5,
      accepted: 32,
      rejected: 6,
      cameraReady: 10,
      published: 3,
    },
    {
      name: "ACL 2025",
      total: 67,
      draft: 5,
      submitted: 8,
      underReview: 9,
      revisionRequired: 7,
      resubmitted: 3,
      accepted: 13,
      rejected: 5,
      cameraReady: 8,
      published: 2,
    },
  ] as ConferenceBreakdown[],
}

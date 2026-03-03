// Types for the review and invitation system

export type InviteStatus = "pending" | "accepted" | "declined" | "expired"

export type ReviewRecommendation = "accept" | "minor_revision" | "major_revision" | "reject"

export type AttendanceType = "physical" | "virtual"

export interface ReviewerInvite {
  id: string
  reviewerId: string
  reviewerName: string
  reviewerEmail: string
  paperId: string
  paperTitle: string
  invitedAt: Date
  expiresAt: Date // 24 hours from invitedAt
  status: InviteStatus
  respondedAt?: Date
}

export interface Review {
  id: string
  paperId: string
  paperTitle: string
  reviewerId: string
  reviewerName: string
  score: number // 1-10
  comments: string
  recommendation: ReviewRecommendation
  submittedAt: Date
  isBlind: boolean // Always true - reviewer cannot see author info
}

export interface CameraReadyRevision {
  id: string
  paperId: string
  version: number
  comments: string
  documents: {
    name: string
    url: string
    uploadedAt: Date
  }[]
  requestedBy: string
  requestedAt: Date
  authorResponse?: string
  respondedAt?: Date
}

export interface ConferencePass {
  id: string
  paperId: string
  recipientName: string
  recipientEmail: string
  passNumber: 1 | 2
  qrCode: string
  generatedAt: Date
  scannedAt?: Date
  attendanceType: AttendanceType
  isValid: boolean
}

export interface Certificate {
  id: string
  paperId: string
  paperTitle: string
  recipientName: string
  conferenceName: string
  presentationType: "physical" | "virtual"
  generatedAt: Date
  url: string
}

// Blind submission type - used when reviewer views a paper
export interface BlindSubmission {
  id: string
  paperId: string
  title: string
  abstract: string
  keywords: string[]
  track: string
  topic: string
  type: string
  fileUrl: string
  submittedAt: Date
  // NOTE: No author information exposed
}

// Editorial view of a submission - includes all details
export interface EditorialSubmission {
  id: string
  paperId: string
  title: string
  abstract: string
  keywords: string[]
  track: string
  topic: string
  type: string
  fileUrl: string
  submittedAt: Date
  authors: {
    name: string
    email: string
    affiliation: string
    isCorresponding: boolean
  }[]
  status: string
  reviewers: {
    id: string
    name: string
    email: string
    inviteStatus: InviteStatus
    review?: Review
  }[]
  decision?: {
    status: "accepted" | "rejected" | "revision_requested"
    decidedBy: string
    decidedAt: Date
    comments?: string
  }
}

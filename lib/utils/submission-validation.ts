export interface SubmissionValidation {
  canAccept: boolean
  canReject: boolean
  canRequestRevision: boolean
  canChange: boolean
  reason?: string
  warnings: string[]
}

export function validateStatusChange(
  submission: {
    status: string
    reviewerAssignments?: { assigned: number; total: number }
    _count: { reviews: number }
  },
  newStatus: string,
): SubmissionValidation {
  const warnings: string[] = []
  const reviewsAssigned = submission.reviewerAssignments?.assigned || 0
  const reviewsRequired = submission.reviewerAssignments?.total || 3
  const reviewsCompleted = submission._count.reviews

  // Validate status transitions
  let canChange = true
  let reason: string | undefined

  if (newStatus === "ACCEPTED") {
    if (submission.status === "ACCEPTED") {
      canChange = false
      reason = "Already accepted"
    }

    if (reviewsCompleted < reviewsRequired) {
      warnings.push(`Only ${reviewsCompleted}/${reviewsRequired} reviews completed`)
    }

    if (reviewsAssigned === 0) {
      warnings.push("No reviewers assigned yet")
    }
  }

  if (newStatus === "REJECTED") {
    if (submission.status === "REJECTED") {
      canChange = false
      reason = "Already rejected"
    }
  }

  if (newStatus === "REVISION_REQUIRED") {
    if (submission.status === "REJECTED") {
      canChange = false
      reason = "Cannot revise rejected"
    }

    if (submission.status === "REVISION_REQUIRED") {
      canChange = false
      reason = "Revision already requested"
    }
  }

  return {
    canAccept: submission.status !== "ACCEPTED",
    canReject: submission.status !== "REJECTED",
    canRequestRevision: submission.status !== "REJECTED" && submission.status !== "REVISION_REQUIRED",
    canChange,
    reason,
    warnings,
  }
}

export function getActionLabel(
  action: "reviewers" | "plagiarism" | "payment",
  submission: {
    reviewerAssignments?: { assigned: number; total: number }
    plagiarismScore: number | null
    paymentStatus?: string
  },
): string {
  switch (action) {
    case "reviewers": {
      const assigned = submission.reviewerAssignments?.assigned || 0
      const total = submission.reviewerAssignments?.total || 3

      if (assigned === 0) return "Assign Reviewers"
      if (assigned === total) return `Manage Reviewers (${assigned}/${total})`
      return `Assign Reviewers (${assigned}/${total})`
    }

    case "plagiarism": {
      if (submission.plagiarismScore === null) return "Run Plagiarism Check"
      return `View Report (${submission.plagiarismScore}%)`
    }

    case "payment": {
      if (submission.paymentStatus === "PENDING") return "Process Payment"
      if (submission.paymentStatus === "UNPAID") return "Request Payment"
      return "Manage Payment"
    }

    default:
      return ""
  }
}

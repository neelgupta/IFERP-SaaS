"use client"

import { getSession, hasRole } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { AdminSubmissionDetail } from "@/components/admin/admin-submission-detail"
import { mockAdminSubmissions } from "@/lib/data/admin-submissions-stats"

export default async function AdminSubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getSession()

  if (!session) {
    redirect("/login")
  }

  if (!hasRole(session.user, "ADMIN")) {
    redirect("/dashboard")
  }

  const decodedId = decodeURIComponent((await params).id)

  if (decodedId.startsWith("#")) {
    const mockSubmission = mockAdminSubmissions.find((s) => s.id === decodedId)

    if (!mockSubmission) {
      notFound()
    }

    // Transform mock data to match expected structure
    const transformedSubmission = {
      ...mockSubmission,
      submittedAt: mockSubmission.createdAt,
      abstract: `This is a demonstration submission for "${mockSubmission.title}". In a production environment, this would display the actual abstract submitted by the author.`,
      keywords: ["Machine Learning", "Artificial Intelligence", "Research"],
      authors: [
        {
          name: `${mockSubmission.author.firstName} ${mockSubmission.author.lastName}`,
          email: mockSubmission.author.email,
          affiliation: "Research University",
          isCorresponding: true,
        },
      ],
      reviews: [],
      files: [
        {
          name: `${mockSubmission.title.slice(0, 30)}...pdf`,
          size: "2.4 MB",
          uploadedAt: mockSubmission.createdAt,
        },
      ],
      timeline: [
        {
          status: "SUBMITTED",
          date: mockSubmission.createdAt,
          completed: true,
          current: false,
        },
        {
          status: mockSubmission.status,
          date: mockSubmission.createdAt,
          completed: false,
          current: true,
        },
      ],
    }

    return <AdminSubmissionDetail submission={transformedSubmission} />
  }

  notFound()
}

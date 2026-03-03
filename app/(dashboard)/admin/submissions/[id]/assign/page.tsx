"use client"

import { getSession, hasRole } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function AssignReviewersPage({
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

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-6">
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to Submission
        </button>
      </div>

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Assign Reviewers</h1>
          <p className="text-muted-foreground mt-2">Submission ID: {decodedId}</p>
        </div>

        <div className="bg-muted/50 border-2 border-dashed rounded-lg p-12 text-center">
          <p className="text-xl font-semibold mb-2">Reviewer Assignment Interface</p>
          <p className="text-muted-foreground">
            This feature allows you to assign reviewers to submissions.
            <br />
            The full reviewer management interface will be implemented here.
          </p>
        </div>
      </div>
    </div>
  )
}

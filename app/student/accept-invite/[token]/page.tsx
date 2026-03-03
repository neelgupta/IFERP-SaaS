import type { Metadata } from "next"
import { StudentAcceptInvitationForm } from "@/components/campus-partner/student-accept-invitation-form"

export const metadata: Metadata = {
  title: "Accept Student Invitation - Campus Partner Program",
  description: "Complete your student profile and activate your account",
}

export default async function StudentAcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  return (
    <div className="container max-w-2xl mx-auto py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">Welcome to Campus Partner Program</h1>
        <p className="text-muted-foreground mt-2">Complete your profile to activate your student account</p>
      </div>
      <StudentAcceptInvitationForm token={token} />
    </div>
  )
}

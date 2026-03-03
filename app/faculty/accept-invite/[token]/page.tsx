import type { Metadata } from "next"
import { FacultyAcceptInvitationForm } from "@/components/campus-partner/faculty-accept-invitation-form"

export const metadata: Metadata = {
  title: "Accept Faculty Invitation - Campus Partner Program",
  description: "Complete your faculty profile and activate your account",
}

export default async function FacultyAcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  return (
    <div className="container max-w-2xl mx-auto py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">Welcome to Campus Partner Program</h1>
        <p className="text-muted-foreground mt-2">Complete your profile to activate your faculty account</p>
      </div>
      <FacultyAcceptInvitationForm token={token} />
    </div>
  )
}

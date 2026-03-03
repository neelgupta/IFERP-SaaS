import type { Metadata } from "next"
import { FacultyLoginForm } from "@/components/auth/faculty-login-form"

export const metadata: Metadata = {
  title: "Faculty Login - Campus Partner Program",
  description: "Login to your faculty account",
}

export default function FacultyLoginPage() {
  return (
    <div className="container max-w-md mx-auto py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">Faculty Login</h1>
        <p className="text-muted-foreground mt-2">Access your Campus Partner faculty account</p>
      </div>
      <FacultyLoginForm />
    </div>
  )
}

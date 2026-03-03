import type { Metadata } from "next"
import { StudentLoginForm } from "@/components/auth/student-login-form"

export const metadata: Metadata = {
  title: "Student Login - Campus Partner Program",
  description: "Login to your student account",
}

export default function StudentLoginPage() {
  return (
    <div className="container max-w-md mx-auto py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">Student Login</h1>
        <p className="text-muted-foreground mt-2">Access your Campus Partner student account</p>
      </div>
      <StudentLoginForm />
    </div>
  )
}

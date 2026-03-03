import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { CheckCircle2, Mail, Clock } from "lucide-react"

export default function ApplicationSuccessPage({
  searchParams,
}: {
  searchParams: { id?: string }
}) {
  if (!searchParams.id) {
    redirect("/signup/campus-partner")
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-2xl space-y-6">
        <Card>
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-green-100 p-3">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-2xl">Application Submitted Successfully!</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <p className="text-center text-muted-foreground">
              Thank you for applying to our Campus Partner Program. Your application is now under review.
            </p>

            <div className="grid gap-4">
              <div className="flex gap-3 p-4 border rounded-lg">
                <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium">Check your email</p>
                  <p className="text-sm text-muted-foreground">
                    We've sent a confirmation email with your application details and next steps.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 p-4 border rounded-lg">
                <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium">Review timeline</p>
                  <p className="text-sm text-muted-foreground">
                    Our team will review your application within 2-3 business days and contact you via email.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-muted rounded-lg p-4">
              <h3 className="font-medium mb-2">What happens next?</h3>
              <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                <li>Our team reviews your application</li>
                <li>You'll receive an email with the decision</li>
                <li>If approved, you can activate your account and start onboarding</li>
                <li>Access the partner dashboard and begin inviting faculty/students</li>
              </ol>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button asChild className="flex-1">
                <Link href="/campus-partner/login">Go to Login</Link>
              </Button>
              <Button asChild variant="outline" className="flex-1 bg-transparent">
                <Link href="/">Back to Home</Link>
              </Button>
            </div>

            <p className="text-xs text-center text-muted-foreground pt-4">Application ID: {searchParams.id}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

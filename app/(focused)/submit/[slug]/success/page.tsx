"use client"

import { Suspense } from "react"
import { useParams, useSearchParams } from "next/navigation"
import Link from "next/link"
import useSWR from "swr"
import { CheckCircle2, FileText, ArrowRight, Clock, Mail, CreditCard, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export default function SubmissionSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <SubmissionSuccessContent />
    </Suspense>
  )
}

function SubmissionSuccessContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = params.slug as string
  const submissionId = searchParams.get("id")

  const { data: conference } = useSWR(
    slug ? `/api/conferences/by-slug/${slug}` : null,
    fetcher
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-4xl items-center px-4">
          <Link href="/" className="text-lg font-semibold text-foreground">
            IFERP
          </Link>
          {conference && (
            <>
              <Separator orientation="vertical" className="mx-3 h-6" />
              <span className="text-sm text-muted-foreground">{conference.name}</span>
            </>
          )}
        </div>
      </header>

      {/* Success Content */}
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="flex flex-col items-center text-center">
          {/* Success Icon */}
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>

          <h1 className="mt-6 text-2xl font-bold text-foreground text-balance">
            Paper Submitted Successfully!
          </h1>
          <p className="mt-2 text-muted-foreground text-pretty">
            Your paper has been submitted to{" "}
            <span className="font-medium text-foreground">
              {conference?.name || slug}
            </span>
            . You will receive a confirmation email shortly.
          </p>

          {submissionId && (
            <p className="mt-1 text-sm text-muted-foreground">
              Submission ID: <span className="font-mono font-medium">{submissionId}</span>
            </p>
          )}
        </div>

        {/* What Happens Next */}
        <Card className="mt-10">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold text-foreground">What happens next?</h2>
            <div className="mt-6 space-y-6">
              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100">
                  <Mail className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Confirmation Email</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    You will receive an email confirming your submission with all the details.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Peer Review</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your paper will be reviewed by the conference committee. This typically takes 2-4 weeks.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100">
                  <CreditCard className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Registration & Payment</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    If your paper is accepted, you will need to complete registration and payment to confirm your participation.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild variant="outline">
            <Link href="/author/submissions">
              <FileText className="mr-2 h-4 w-4" />
              View My Submissions
            </Link>
          </Button>
          <Button asChild>
            <Link href={`/submit/${slug}`}>
              Submit Another Paper
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </main>
    </div>
  )
}

"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

// Inline SVG icons
const AwardIcon = () => (
  <svg className="h-16 w-16 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" strokeWidth="2" />
    <path strokeWidth="2" d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

const DownloadIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
    />
  </svg>
)

const ExternalLinkIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
    />
  </svg>
)

// Helper function to format date
function formatDate(date: Date): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

// Demo certificates data
const demoCertificates = [
  {
    id: "1",
    title: "Certificate of Presentation",
    conferenceName: "ICML 2025 - International Conference on Machine Learning",
    type: "PRESENTATION",
    recipientName: "Demo User",
    paperTitle: "Machine Learning Approaches for Autonomous Systems",
    issueDate: new Date("2025-01-20"),
    verificationCode: "ICML-2025-PRES-7823",
  },
  {
    id: "2",
    title: "Certificate of Participation",
    conferenceName: "IEEE Big Data 2024",
    type: "PARTICIPATION",
    recipientName: "Demo User",
    paperTitle: null,
    issueDate: new Date("2024-12-15"),
    verificationCode: "IEEE-BD-2024-PART-4521",
  },
  {
    id: "3",
    title: "Best Paper Award",
    conferenceName: "NeurIPS 2024",
    type: "BEST_PAPER",
    recipientName: "Demo User",
    paperTitle: "Deep Neural Networks in Natural Language Processing",
    issueDate: new Date("2024-11-10"),
    verificationCode: "NIPS-2024-BP-1234",
  },
]

const typeLabels: Record<string, string> = {
  PARTICIPATION: "Participation",
  PRESENTATION: "Presentation",
  BEST_PAPER: "Best Paper",
  REVIEWER: "Reviewer",
}

export default function CertificatesPage() {
  const [certificates] = useState(demoCertificates)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Certificates</h1>
        <p className="text-sm sm:text-base text-muted-foreground">View and download your earned certificates</p>
      </div>

      {certificates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <AwardIcon />
            <h3 className="text-lg font-semibold mb-2 mt-4">No certificates yet</h3>
            <p className="text-muted-foreground text-center">
              Certificates will appear here once your papers are accepted and presented.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {certificates.map((certificate) => (
            <Card key={certificate.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base sm:text-lg">{certificate.title}</CardTitle>
                    <CardDescription className="text-xs sm:text-sm truncate">
                      {certificate.conferenceName}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {typeLabels[certificate.type] || certificate.type}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-xs sm:text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Recipient</span>
                    <span className="font-medium">{certificate.recipientName}</span>
                  </div>
                  {certificate.paperTitle && (
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground shrink-0">Paper</span>
                      <span className="font-medium truncate text-right">{certificate.paperTitle}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Issue Date</span>
                    <span>{formatDate(certificate.issueDate)}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-muted-foreground shrink-0">Verification</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded truncate">{certificate.verificationCode}</code>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1" size="sm">
                    <DownloadIcon />
                    <span className="ml-2">Download</span>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/verify?code=${encodeURIComponent(certificate.verificationCode)}`} target="_blank">
                      <ExternalLinkIcon />
                      <span className="ml-2 hidden sm:inline">Verify</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

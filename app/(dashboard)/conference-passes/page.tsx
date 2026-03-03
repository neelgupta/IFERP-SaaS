"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

const TicketIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
    />
  </svg>
)

const QrCodeIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h2M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
    />
  </svg>
)

const CalendarIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
    />
  </svg>
)

const MapPinIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
    />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)

const DownloadIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
    />
  </svg>
)

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const FileTextIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
  </svg>
)

const AwardIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" strokeWidth="2" />
    <path strokeWidth="2" d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

const GlobeIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
    />
  </svg>
)

const VideoIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
    />
  </svg>
)

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const demoPasses = [
  {
    id: "pass-1",
    recipientName: "Demo User",
    recipientEmail: "demo@example.com",
    ticketNumber: "TIS-2024-REG-001234",
    qrCode: "TIS24-QR-001234-DU",
    ticketType: "regular" as const,
    isCheckedIn: false,
    checkedInAt: null,
    hasCertificate: false,
    certificateCode: null,
    submission: {
      id: "sub-2",
      title: "Blockchain Technology in Supply Chain Management",
    },
    conference: {
      id: "conf-tis-2024",
      name: "Tech Innovation Summit 2024",
      shortName: "TIS 2024",
      venue: "San Francisco Convention Center",
      city: "San Francisco",
      country: "USA",
      startDate: new Date("2024-03-15"),
      endDate: new Date("2024-03-18"),
    },
  },
  {
    id: "pass-2",
    recipientName: "Bob Williams",
    recipientEmail: "bob@eth.ch",
    ticketNumber: "TIS-2024-REG-001235",
    qrCode: "TIS24-QR-001235-BW",
    ticketType: "regular" as const,
    isCheckedIn: true,
    checkedInAt: new Date("2024-03-15T09:30:00"),
    hasCertificate: true,
    certificateCode: "TIS-2024-PART-BW001235",
    submission: {
      id: "sub-2",
      title: "Blockchain Technology in Supply Chain Management",
    },
    conference: {
      id: "conf-tis-2024",
      name: "Tech Innovation Summit 2024",
      shortName: "TIS 2024",
      venue: "San Francisco Convention Center",
      city: "San Francisco",
      country: "USA",
      startDate: new Date("2024-03-15"),
      endDate: new Date("2024-03-18"),
    },
  },
  {
    id: "virtual-pass-1",
    recipientName: "Demo User",
    recipientEmail: "demo@example.com",
    ticketNumber: "TIS-2024-VRT-001234",
    qrCode: null,
    ticketType: "virtual" as const,
    isCheckedIn: false,
    checkedInAt: null,
    hasCertificate: false,
    certificateCode: null,
    virtualSessionId: "virtual-pass-1",
    watchProgress: 0,
    submission: {
      id: "sub-2",
      title: "Blockchain Technology in Supply Chain Management",
    },
    conference: {
      id: "conf-tis-2024",
      name: "Tech Innovation Summit 2024",
      shortName: "TIS 2024",
      venue: "San Francisco Convention Center",
      city: "San Francisco",
      country: "USA",
      startDate: new Date("2024-03-15"),
      endDate: new Date("2024-03-18"),
    },
  },
]

const typeLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  regular: { label: "Regular", variant: "default" },
  student: { label: "Student", variant: "secondary" },
  virtual: { label: "Virtual", variant: "secondary" },
}

export default function ConferencePassesPage() {
  const [passes] = useState(demoPasses)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Conference Passes</h1>
        <p className="text-muted-foreground text-sm sm:text-base">View and manage your conference passes</p>
      </div>

      {/* Info Banner */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <TicketIcon className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium">How Conference Passes Work</p>
              <ul className="mt-1 space-y-1 text-blue-700">
                <li>• Each accepted paper allows up to 2 conference passes</li>
                <li>
                  • <strong>In-person:</strong> Show your QR code at the venue for check-in
                </li>
                <li>
                  • <strong>Virtual:</strong> Join online sessions and meet 70% attendance threshold
                </li>
                <li>• Participation certificate is generated after attendance is verified</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {passes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <TicketIcon className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No conference passes yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Register for a conference after your paper is accepted to receive your pass.
            </p>
            <Button asChild>
              <a href="/submissions">View Submissions</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {passes.map((pass) => (
            <Card key={pass.id} className="overflow-hidden">
              {/* Pass Header */}
              <div
                className={`${pass.ticketType === "virtual" ? "bg-gradient-to-r from-purple-900 to-purple-800" : "bg-gradient-to-r from-zinc-900 to-zinc-800"} text-white p-4 sm:p-6`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {pass.ticketType === "virtual" ? (
                        <GlobeIcon className="h-4 w-4 opacity-80" />
                      ) : (
                        <TicketIcon className="h-4 w-4 opacity-80" />
                      )}
                      <p className="text-xs sm:text-sm opacity-80">
                        {pass.ticketType === "virtual" ? "Virtual Pass" : "Conference Pass"}
                      </p>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold mt-1">{pass.conference.shortName}</h3>
                    <p className="text-xs sm:text-sm opacity-90 line-clamp-1">{pass.conference.name}</p>
                  </div>
                  <Badge
                    variant={typeLabels[pass.ticketType]?.variant || "default"}
                    className={`${pass.ticketType === "virtual" ? "bg-purple-200 text-purple-900" : "bg-white/20 text-white"} border-0 text-xs shrink-0`}
                  >
                    {typeLabels[pass.ticketType]?.label || pass.ticketType}
                  </Badge>
                </div>
              </div>

              <CardContent className="p-4 sm:p-6 space-y-4">
                {/* Recipient & Status */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{pass.recipientName}</p>
                    <p className="text-xs text-muted-foreground truncate">{pass.recipientEmail}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {pass.ticketType === "virtual" ? (
                      <Badge variant="secondary" className="bg-purple-100 text-purple-700 text-xs">
                        <GlobeIcon className="h-3 w-3 mr-1" />
                        Online
                      </Badge>
                    ) : pass.isCheckedIn ? (
                      <Badge variant="default" className="bg-green-600 text-xs">
                        <CheckCircleIcon className="h-3 w-3 mr-1" />
                        Checked In
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        Valid
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Linked Paper */}
                {pass.submission && (
                  <div className="p-3 rounded-lg bg-muted/50 border">
                    <div className="flex items-start gap-2">
                      <FileTextIcon className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Linked Paper</p>
                        <p className="text-sm font-medium line-clamp-2">{pass.submission.title}</p>
                      </div>
                    </div>
                  </div>
                )}

                <Separator />

                {/* Ticket Details */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ticket Number</span>
                    <span className="font-mono text-xs">{pass.ticketNumber}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Date</span>
                    </div>
                    <span>
                      {formatDate(pass.conference.startDate)} - {formatDate(pass.conference.endDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {pass.ticketType === "virtual" ? (
                        <GlobeIcon className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <MapPinIcon className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="text-muted-foreground">
                        {pass.ticketType === "virtual" ? "Access" : "Location"}
                      </span>
                    </div>
                    <span className="text-right">
                      {pass.ticketType === "virtual"
                        ? "Online Streaming"
                        : `${pass.conference.city}, ${pass.conference.country}`}
                    </span>
                  </div>
                </div>

                {/* QR Code or Virtual Session Link */}
                {pass.ticketType === "virtual" ? (
                  <div className="flex items-center justify-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="text-center">
                      <VideoIcon className="h-12 w-12 mx-auto text-purple-600" />
                      <p className="text-sm font-medium text-purple-800 mt-2">Virtual Session Access</p>
                      <p className="text-xs text-purple-600 mt-1">Join sessions online and track your attendance</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center p-4 bg-muted rounded-lg">
                    <div className="text-center">
                      <QrCodeIcon className="h-20 w-20 sm:h-24 sm:w-24 mx-auto text-foreground" />
                      <p className="text-xs text-muted-foreground mt-2">Scan for verification</p>
                      <p className="font-mono text-xs">{pass.qrCode}</p>
                    </div>
                  </div>
                )}

                {/* Certificate Status */}
                {(pass.isCheckedIn || pass.ticketType === "virtual") && (
                  <div
                    className={`p-3 rounded-lg ${pass.hasCertificate ? "bg-green-50 border-green-200" : "bg-yellow-50 border-yellow-200"} border`}
                  >
                    <div className="flex items-center gap-2">
                      {pass.hasCertificate ? (
                        <>
                          <AwardIcon className="h-5 w-5 text-green-600" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-green-800">Participation Certificate Available</p>
                            <p className="text-xs text-green-700 font-mono">{pass.certificateCode}</p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="shrink-0 bg-transparent border-green-300 text-green-700 hover:bg-green-100"
                            asChild
                          >
                            <a href="/certificates">View</a>
                          </Button>
                        </>
                      ) : (
                        <>
                          <AwardIcon className="h-5 w-5 text-yellow-600" />
                          <div>
                            <p className="text-sm font-medium text-yellow-800">Certificate Pending</p>
                            <p className="text-xs text-yellow-700">
                              {pass.ticketType === "virtual"
                                ? "Complete 70% attendance to receive your certificate"
                                : "Will be generated after check-in verification"}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                  {pass.ticketType === "virtual" ? (
                    <Button className="flex-1 bg-purple-600 hover:bg-purple-700" asChild>
                      <Link href={`/virtual-session/${pass.virtualSessionId}`}>
                        <VideoIcon className="h-4 w-4 mr-2" />
                        Join Virtual Session
                      </Link>
                    </Button>
                  ) : (
                    <Button variant="outline" className="flex-1 bg-transparent">
                      <DownloadIcon className="h-4 w-4 mr-2" />
                      Download Pass
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

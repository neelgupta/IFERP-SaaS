"use client"

import { useState, useEffect, useRef } from "react"

import type React from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { formatDate, formatTime } from "@/lib/date-utils"

// Icons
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

const XCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const CameraIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
    />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
)

const UserIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
    />
  </svg>
)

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

const AwardIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" strokeWidth="2" />
    <path strokeWidth="2" d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

// Demo passes database
const demoPasses: Record<
  string,
  {
    id: string
    recipientName: string
    recipientEmail: string
    ticketNumber: string
    qrCode: string
    ticketType: string
    isCheckedIn: boolean
    checkedInAt?: Date
    conference: {
      id: string
      name: string
      shortName: string
    }
    submission?: {
      id: string
      title: string
    }
  }
> = {
  "TIS24-QR-001234-DU": {
    id: "pass-1",
    recipientName: "Demo User",
    recipientEmail: "demo@example.com",
    ticketNumber: "TIS-2024-REG-001234",
    qrCode: "TIS24-QR-001234-DU",
    ticketType: "regular",
    isCheckedIn: false,
    conference: {
      id: "conf-2",
      name: "IEEE International Conference on Blockchain",
      shortName: "TIS 2024",
    },
    submission: {
      id: "sub-2",
      title: "Blockchain Technology in Supply Chain Management",
    },
  },
  "TIS24-QR-001235-CB": {
    id: "pass-2",
    recipientName: "Charlie Brown",
    recipientEmail: "charlie@example.com",
    ticketNumber: "TIS-2024-REG-001235",
    qrCode: "TIS24-QR-001235-CB",
    ticketType: "regular",
    isCheckedIn: false,
    conference: {
      id: "conf-2",
      name: "IEEE International Conference on Blockchain",
      shortName: "TIS 2024",
    },
    submission: {
      id: "sub-2",
      title: "Blockchain Technology in Supply Chain Management",
    },
  },
  "ICML25-QR-001234": {
    id: "pass-3",
    recipientName: "Jane Smith",
    recipientEmail: "jane@example.com",
    ticketNumber: "ICML-2025-REG-001234",
    qrCode: "ICML25-QR-001234",
    ticketType: "student",
    isCheckedIn: true,
    checkedInAt: new Date("2025-07-13T09:15:00"),
    conference: {
      id: "conf-1",
      name: "International Conference on Machine Learning 2025",
      shortName: "ICML 2025",
    },
  },
}

interface ScanResult {
  status: "success" | "error" | "already_checked_in"
  message: string
  pass?: (typeof demoPasses)[string]
  certificateGenerated?: boolean
  certificateCode?: string
}

interface CheckInRecord {
  id: string
  qrCode: string
  recipientName: string
  conference: string
  checkedInAt: Date
  certificateCode?: string
}

export default function QRScannerPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [scanMode, setScanMode] = useState<"camera" | "manual">("manual")
  const [manualCode, setManualCode] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [recentCheckIns, setRecentCheckIns] = useState<CheckInRecord[]>([
    {
      id: "1",
      qrCode: "ICML25-QR-001234",
      recipientName: "Jane Smith",
      conference: "ICML 2025",
      checkedInAt: new Date("2025-07-13T09:15:00"),
      certificateCode: "ICML-2025-PART-001234",
    },
  ])
  const [stats, setStats] = useState({
    totalCheckedIn: 1,
    todayCheckedIn: 1,
    certificatesGenerated: 1,
  })

  const videoRef = useRef<HTMLVideoElement>(null)
  const [cameraActive, setCameraActive] = useState(false)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  const processQRCode = async (code: string) => {
    setIsProcessing(true)
    setScanResult(null)

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 800))

    const pass = demoPasses[code]

    if (!pass) {
      setScanResult({
        status: "error",
        message: `Invalid QR code: "${code}" not found in the system.`,
      })
      setIsProcessing(false)
      return
    }

    if (pass.isCheckedIn) {
      setScanResult({
        status: "already_checked_in",
        message: `This pass was already checked in on ${formatDate(pass.checkedInAt!)} at ${formatTime(pass.checkedInAt!)}.`,
        pass,
      })
      setIsProcessing(false)
      return
    }

    // Mark as checked in
    pass.isCheckedIn = true
    pass.checkedInAt = new Date()

    // Generate certificate code
    const certCode = `${pass.conference.shortName.replace(/\s/g, "-").toUpperCase()}-PART-${Date.now().toString(36).toUpperCase()}`

    // Add to recent check-ins
    const newCheckIn: CheckInRecord = {
      id: Date.now().toString(),
      qrCode: code,
      recipientName: pass.recipientName,
      conference: pass.conference.shortName,
      checkedInAt: pass.checkedInAt,
      certificateCode: certCode,
    }
    setRecentCheckIns((prev) => [newCheckIn, ...prev.slice(0, 9)])

    // Update stats
    setStats((prev) => ({
      totalCheckedIn: prev.totalCheckedIn + 1,
      todayCheckedIn: prev.todayCheckedIn + 1,
      certificatesGenerated: prev.certificatesGenerated + 1,
    }))

    setScanResult({
      status: "success",
      message: "Check-in successful! Participation certificate has been generated.",
      pass,
      certificateGenerated: true,
      certificateCode: certCode,
    })
    setIsProcessing(false)
    setManualCode("")
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (manualCode.trim()) {
      processQRCode(manualCode.trim())
    }
  }

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setCameraActive(true)
      }
    } catch {
      alert("Unable to access camera. Please use manual entry or check camera permissions.")
    }
  }

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
      setCameraActive(false)
    }
  }

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">QR Code Scanner</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Scan conference passes to check-in attendees and generate participation certificates
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                <TicketIcon className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalCheckedIn}</p>
                <p className="text-xs text-muted-foreground">Total Check-ins</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                <UserIcon className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.todayCheckedIn}</p>
                <p className="text-xs text-muted-foreground">Today's Check-ins</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                <AwardIcon className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.certificatesGenerated}</p>
                <p className="text-xs text-muted-foreground">Certificates Generated</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Scanner Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCodeIcon className="h-5 w-5" />
              Scan Conference Pass
            </CardTitle>
            <CardDescription>Scan QR code or enter pass code manually</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Mode Toggle */}
            <div className="flex gap-2">
              <Button
                variant={scanMode === "manual" ? "default" : "outline"}
                onClick={() => {
                  setScanMode("manual")
                  stopCamera()
                }}
                className="flex-1"
              >
                Manual Entry
              </Button>
              <Button
                variant={scanMode === "camera" ? "default" : "outline"}
                onClick={() => {
                  setScanMode("camera")
                  startCamera()
                }}
                className="flex-1"
              >
                <CameraIcon className="h-4 w-4 mr-2" />
                Camera
              </Button>
            </div>

            {scanMode === "manual" ? (
              <form onSubmit={handleManualSubmit} className="space-y-3">
                <div>
                  <Input
                    placeholder="Enter QR code (e.g., TIS24-QR-001234-DU)"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    className="font-mono"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isProcessing || !manualCode.trim()}>
                  {isProcessing ? "Processing..." : "Check In Attendee"}
                </Button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="aspect-video bg-muted rounded-lg overflow-hidden relative">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  {!cameraActive && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <CameraIcon className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">Camera initializing...</p>
                      </div>
                    </div>
                  )}
                  {cameraActive && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-48 h-48 border-2 border-white/50 rounded-lg" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-center text-muted-foreground">
                  Position the QR code within the frame to scan
                </p>
              </div>
            )}

            {/* Demo QR Codes */}
            <div className="pt-4 border-t">
              <p className="text-xs text-muted-foreground mb-2">Demo codes to test:</p>
              <div className="flex flex-wrap gap-2">
                {Object.keys(demoPasses).map((code) => (
                  <Button
                    key={code}
                    variant="outline"
                    size="sm"
                    className="font-mono text-xs bg-transparent"
                    onClick={() => {
                      setManualCode(code)
                      setScanMode("manual")
                    }}
                  >
                    {code}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Result Section */}
        <Card>
          <CardHeader>
            <CardTitle>Scan Result</CardTitle>
            <CardDescription>Check-in status and certificate generation</CardDescription>
          </CardHeader>
          <CardContent className="overflow-hidden">
            {isProcessing ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-muted-foreground">Processing...</p>
              </div>
            ) : scanResult ? (
              <div className="space-y-4">
                {/* Status Banner */}
                <div
                  className={`p-4 rounded-lg flex items-start gap-3 ${
                    scanResult.status === "success"
                      ? "bg-green-50 border border-green-200"
                      : scanResult.status === "already_checked_in"
                        ? "bg-yellow-50 border border-yellow-200"
                        : "bg-red-50 border border-red-200"
                  }`}
                >
                  {scanResult.status === "success" ? (
                    <CheckCircleIcon className="h-6 w-6 text-green-600 shrink-0" />
                  ) : scanResult.status === "already_checked_in" ? (
                    <CheckCircleIcon className="h-6 w-6 text-yellow-600 shrink-0" />
                  ) : (
                    <XCircleIcon className="h-6 w-6 text-red-600 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-medium ${
                        scanResult.status === "success"
                          ? "text-green-800"
                          : scanResult.status === "already_checked_in"
                            ? "text-yellow-800"
                            : "text-red-800"
                      }`}
                    >
                      {scanResult.status === "success"
                        ? "Check-in Successful"
                        : scanResult.status === "already_checked_in"
                          ? "Already Checked In"
                          : "Invalid Pass"}
                    </p>
                    <p
                      className={`text-sm break-words ${
                        scanResult.status === "success"
                          ? "text-green-700"
                          : scanResult.status === "already_checked_in"
                            ? "text-yellow-700"
                            : "text-red-700"
                      }`}
                    >
                      {scanResult.message}
                    </p>
                  </div>
                </div>

                {scanResult.pass && (
                  <div className="space-y-3">
                    <Separator />
                    <div className="text-sm space-y-2">
                      <div className="grid grid-cols-[100px_1fr] gap-2 items-start">
                        <span className="text-muted-foreground">Attendee</span>
                        <span className="font-medium break-words">{scanResult.pass.recipientName}</span>
                      </div>
                      <div className="grid grid-cols-[100px_1fr] gap-2 items-start">
                        <span className="text-muted-foreground">Email</span>
                        <span className="break-all">{scanResult.pass.recipientEmail}</span>
                      </div>
                      <div className="grid grid-cols-[100px_1fr] gap-2 items-start">
                        <span className="text-muted-foreground">Conference</span>
                        <span className="break-words">{scanResult.pass.conference.shortName}</span>
                      </div>
                      <div className="grid grid-cols-[100px_1fr] gap-2 items-start">
                        <span className="text-muted-foreground">Ticket Type</span>
                        <span>
                          <Badge variant="secondary" className="capitalize">
                            {scanResult.pass.ticketType}
                          </Badge>
                        </span>
                      </div>
                      <div className="grid grid-cols-[100px_1fr] gap-2 items-start">
                        <span className="text-muted-foreground">Ticket #</span>
                        <span className="font-mono text-xs break-all">{scanResult.pass.ticketNumber}</span>
                      </div>
                      {scanResult.pass.submission && (
                        <div className="grid grid-cols-[100px_1fr] gap-2 items-start">
                          <span className="text-muted-foreground">Paper</span>
                          <span className="break-words">{scanResult.pass.submission.title}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Certificate Generated */}
                {scanResult.certificateGenerated && (
                  <>
                    <Separator />
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <AwardIcon className="h-6 w-6 text-purple-600 shrink-0" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-medium text-purple-800">Certificate Generated</p>
                          <p className="text-sm text-purple-700">Participation certificate created</p>
                          <p className="font-mono text-xs text-purple-600 break-all">{scanResult.certificateCode}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-purple-700 border-purple-300 bg-transparent"
                        >
                          View Certificate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-purple-700 border-purple-300 bg-transparent"
                        >
                          Send Email
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <QrCodeIcon className="h-16 w-16 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Scan a QR code to see the result</p>
                <p className="text-xs text-muted-foreground mt-1">Use camera or enter the code manually</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Check-ins */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Check-ins</CardTitle>
          <CardDescription>Latest attendee check-ins and certificates generated</CardDescription>
        </CardHeader>
        <CardContent>
          {recentCheckIns.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No check-ins yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 font-medium">Attendee</th>
                    <th className="text-left py-2 px-3 font-medium hidden sm:table-cell">Conference</th>
                    <th className="text-left py-2 px-3 font-medium hidden md:table-cell">QR Code</th>
                    <th className="text-left py-2 px-3 font-medium">Time</th>
                    <th className="text-left py-2 px-3 font-medium">Certificate</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCheckIns.map((record) => (
                    <tr key={record.id} className="border-b last:border-0">
                      <td className="py-2 px-3">{record.recipientName}</td>
                      <td className="py-2 px-3 hidden sm:table-cell">{record.conference}</td>
                      <td className="py-2 px-3 font-mono text-xs hidden md:table-cell">{record.qrCode}</td>
                      <td className="py-2 px-3 text-muted-foreground">{formatTime(record.checkedInAt)}</td>
                      <td className="py-2 px-3">
                        {record.certificateCode ? (
                          <Badge variant="secondary" className="font-mono text-xs">
                            {record.certificateCode}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Camera,
  QrCode,
  UserCheck,
  UserX,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Printer,
  Award,
  Search,
  RefreshCw,
  Volume2,
  VolumeX,
  Scan,
  History,
} from "lucide-react"

// Mock data for conferences/sessions
const mockSessions = [
  { id: "icml-2025-day1", name: "ICML 2025 - Day 1 Registration", date: "2025-01-15" },
  { id: "icml-2025-day2", name: "ICML 2025 - Day 2 Registration", date: "2025-01-16" },
  { id: "icml-2025-keynote", name: "ICML 2025 - Keynote Session", date: "2025-01-15" },
  { id: "acl-2025-day1", name: "ACL 2025 - Day 1 Registration", date: "2025-02-20" },
]

// Mock scan results
const mockAttendees: Record<string, AttendeeInfo> = {
  "ICML-2025-0042": {
    id: "ICML-2025-0042",
    name: "Dr. John Smith",
    email: "john.smith@university.edu",
    photo: "/professional-man-photo.jpg",
    type: "Speaker",
    isVip: true,
    organization: "MIT",
    ticketStatus: "valid",
    checkedIn: false,
  },
  "ICML-2025-0156": {
    id: "ICML-2025-0156",
    name: "Jane Doe",
    email: "jane.doe@stanford.edu",
    photo: "/professional-woman-photo.jpg",
    type: "Student",
    isVip: false,
    organization: "Stanford University",
    ticketStatus: "valid",
    checkedIn: false,
  },
  "ICML-2025-0089": {
    id: "ICML-2025-0089",
    name: "Bob Wilson",
    email: "bob.wilson@company.com",
    photo: "/business-man-photo.jpg",
    type: "Regular",
    isVip: false,
    organization: "Tech Corp",
    ticketStatus: "valid",
    checkedIn: true, // Already checked in
  },
  "INVALID-001": {
    id: "INVALID-001",
    name: "Unknown",
    email: "",
    photo: "",
    type: "Unknown",
    isVip: false,
    organization: "",
    ticketStatus: "invalid",
    checkedIn: false,
  },
}

interface AttendeeInfo {
  id: string
  name: string
  email: string
  photo: string
  type: string
  isVip: boolean
  organization: string
  ticketStatus: "valid" | "invalid" | "expired"
  checkedIn: boolean
}

interface ScanRecord {
  id: string
  attendeeId: string
  attendeeName: string
  type: string
  status: "success" | "duplicate" | "invalid"
  timestamp: Date
}

export function QRScannerPage() {
  const [selectedSession, setSelectedSession] = useState(mockSessions[0].id)
  const [scanMode, setScanMode] = useState<"camera" | "manual">("camera")
  const [manualCode, setManualCode] = useState("")
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<AttendeeInfo | null>(null)
  const [scanStatus, setScanStatus] = useState<"idle" | "success" | "duplicate" | "invalid">("idle")
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([
    {
      id: "1",
      attendeeId: "ICML-2025-0042",
      attendeeName: "Dr. John Smith",
      type: "Speaker",
      status: "success",
      timestamp: new Date(Date.now() - 2 * 60000),
    },
    {
      id: "2",
      attendeeId: "ICML-2025-0156",
      attendeeName: "Jane Doe",
      type: "Student",
      status: "success",
      timestamp: new Date(Date.now() - 5 * 60000),
    },
    {
      id: "3",
      attendeeId: "ICML-2025-0089",
      attendeeName: "Bob Wilson",
      type: "Regular",
      status: "duplicate",
      timestamp: new Date(Date.now() - 8 * 60000),
    },
  ])

  // Stats
  const [stats, setStats] = useState({
    totalScans: 156,
    checkedIn: 152,
    duplicates: 3,
    invalid: 1,
  })

  // Real QR scan via check-in API
  const handleScan = async (code: string) => {
    setIsScanning(true)

    try {
      const res = await fetch("/api/event-ops/registrations/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationNumber: code }),
      })

      const data = await res.json()

      if (data.status === "success" && data.registration) {
        const reg = data.registration
        const attendee: AttendeeInfo = {
          id: reg.registrationNumber,
          name: `${reg.firstName || ""} ${reg.lastName || ""}`.trim(),
          email: reg.email || "",
          photo: "",
          type: reg.categoryName || reg.registrationType || "Attendee",
          isVip: reg.registrationType === "SPEAKER",
          organization: reg.affiliation || "",
          ticketStatus: "valid",
          checkedIn: true,
        }
        setScanResult(attendee)
        setScanStatus("success")
        setStats((prev) => ({ ...prev, totalScans: prev.totalScans + 1, checkedIn: prev.checkedIn + 1 }))
        addScanRecord(attendee.id, attendee.name, attendee.type, "success")
      } else if (data.status === "duplicate" && data.registration) {
        const reg = data.registration
        const attendee: AttendeeInfo = {
          id: reg.registrationNumber,
          name: `${reg.firstName || ""} ${reg.lastName || ""}`.trim(),
          email: reg.email || "",
          photo: "",
          type: reg.categoryName || reg.registrationType || "Attendee",
          isVip: reg.registrationType === "SPEAKER",
          organization: reg.affiliation || "",
          ticketStatus: "valid",
          checkedIn: true,
        }
        setScanResult(attendee)
        setScanStatus("duplicate")
        setStats((prev) => ({ ...prev, totalScans: prev.totalScans + 1, duplicates: prev.duplicates + 1 }))
        addScanRecord(attendee.id, attendee.name, attendee.type, "duplicate")
      } else {
        const invalidAttendee: AttendeeInfo = {
          id: code,
          name: "Unknown",
          email: "",
          photo: "",
          type: "Unknown",
          isVip: false,
          organization: "",
          ticketStatus: "invalid",
          checkedIn: false,
        }
        setScanResult(invalidAttendee)
        setScanStatus("invalid")
        setStats((prev) => ({ ...prev, totalScans: prev.totalScans + 1, invalid: prev.invalid + 1 }))
        addScanRecord(code, "Unknown", "Unknown", "invalid")
      }
    } catch {
      setScanStatus("invalid")
      setStats((prev) => ({ ...prev, totalScans: prev.totalScans + 1, invalid: prev.invalid + 1 }))
      addScanRecord(code, "Unknown", "Unknown", "invalid")
    } finally {
      setIsScanning(false)
      setManualCode("")
    }
  }

  const addScanRecord = (id: string, name: string, type: string, status: "success" | "duplicate" | "invalid") => {
    const newRecord: ScanRecord = {
      id: Date.now().toString(),
      attendeeId: id,
      attendeeName: name,
      type,
      status,
      timestamp: new Date(),
    }
    setRecentScans((prev) => [newRecord, ...prev].slice(0, 20))
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (manualCode.trim()) {
      handleScan(manualCode.trim())
    }
  }

  const handleCheckIn = () => {
    if (scanResult && scanStatus === "success") {
      // Already checked in via scan
      setScanResult(null)
      setScanStatus("idle")
    }
  }

  const resetScanner = () => {
    setScanResult(null)
    setScanStatus("idle")
    setManualCode("")
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
  }

  const getStatusBadge = (status: "success" | "duplicate" | "invalid") => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-800">Checked In</Badge>
      case "duplicate":
        return <Badge className="bg-yellow-100 text-yellow-800">Duplicate</Badge>
      case "invalid":
        return <Badge className="bg-red-100 text-red-800">Invalid</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">QR Code Scanner</h1>
          <p className="text-muted-foreground mt-1">Scan attendee QR codes to verify registration and check-in</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedSession} onValueChange={setSelectedSession}>
            <SelectTrigger className="w-[280px]">
              <SelectValue placeholder="Select session" />
            </SelectTrigger>
            <SelectContent>
              {mockSessions.map((session) => (
                <SelectItem key={session.id} value={session.id}>
                  {session.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? "Mute sounds" : "Enable sounds"}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-blue-100 p-2">
                <Scan className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalScans}</p>
                <p className="text-sm text-muted-foreground">Total Scans</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-green-100 p-2">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.checkedIn}</p>
                <p className="text-sm text-muted-foreground">Checked In</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-yellow-100 p-2">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.duplicates}</p>
                <p className="text-sm text-muted-foreground">Duplicates</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-red-100 p-2">
                <UserX className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.invalid}</p>
                <p className="text-sm text-muted-foreground">Invalid</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Scanner Area */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Scanner Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              Scanner
            </CardTitle>
            <CardDescription>Point camera at QR code or enter code manually</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Mode Toggle */}
            <Tabs value={scanMode} onValueChange={(v) => setScanMode(v as "camera" | "manual")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="camera" className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Camera
                </TabsTrigger>
                <TabsTrigger value="manual" className="flex items-center gap-2">
                  <QrCode className="h-4 w-4" />
                  Manual
                </TabsTrigger>
              </TabsList>

              <TabsContent value="camera" className="mt-4">
                {/* Camera Viewfinder */}
                <div className="relative aspect-square w-full max-w-md mx-auto rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/50 flex flex-col items-center justify-center">
                  <Camera className="h-16 w-16 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground text-center px-4">Camera access required for QR scanning</p>
                  <p className="text-sm text-muted-foreground/75 mt-2">Click below to enable camera</p>
                  <Button className="mt-4 bg-transparent" variant="outline">
                    <Camera className="h-4 w-4 mr-2" />
                    Enable Camera
                  </Button>
                </div>

                {/* Demo Scan Buttons */}
                <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-3">Demo: Click to simulate scan</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleScan("ICML-2025-0042")}
                      disabled={isScanning}
                    >
                      Valid (VIP)
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleScan("ICML-2025-0156")}
                      disabled={isScanning}
                    >
                      Valid (Student)
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleScan("ICML-2025-0089")}
                      disabled={isScanning}
                    >
                      Duplicate
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleScan("INVALID-001")} disabled={isScanning}>
                      Invalid
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="manual" className="mt-4">
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="manualCode">Ticket/Registration Code</Label>
                    <div className="flex gap-2">
                      <Input
                        id="manualCode"
                        placeholder="Enter code (e.g., ICML-2025-0042)"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        className="font-mono"
                      />
                      <Button type="submit" disabled={!manualCode.trim() || isScanning}>
                        {isScanning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">Enter the attendee's ticket code or registration ID</p>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Result Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              Scan Result
            </CardTitle>
            <CardDescription>Attendee information after scanning</CardDescription>
          </CardHeader>
          <CardContent>
            {scanStatus === "idle" && !scanResult && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-muted p-4 mb-4">
                  <QrCode className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">Scan a QR code to see attendee details</p>
              </div>
            )}

            {isScanning && (
              <div className="flex flex-col items-center justify-center py-12">
                <RefreshCw className="h-8 w-8 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Processing scan...</p>
              </div>
            )}

            {scanResult && !isScanning && (
              <div className="space-y-4">
                {/* Status Alert */}
                {scanStatus === "success" && (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-800">Valid Registration</AlertTitle>
                    <AlertDescription className="text-green-700">
                      Attendee has been checked in successfully
                    </AlertDescription>
                  </Alert>
                )}
                {scanStatus === "duplicate" && (
                  <Alert className="border-yellow-200 bg-yellow-50">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertTitle className="text-yellow-800">Already Checked In</AlertTitle>
                    <AlertDescription className="text-yellow-700">
                      This attendee has already been checked in
                    </AlertDescription>
                  </Alert>
                )}
                {scanStatus === "invalid" && (
                  <Alert className="border-red-200 bg-red-50">
                    <XCircle className="h-4 w-4 text-red-600" />
                    <AlertTitle className="text-red-800">Invalid Code</AlertTitle>
                    <AlertDescription className="text-red-700">This ticket code is not recognized</AlertDescription>
                  </Alert>
                )}

                {/* Attendee Info */}
                {scanStatus !== "invalid" && (
                  <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={scanResult.photo || "/placeholder.svg"} alt={scanResult.name} />
                      <AvatarFallback className="text-lg">
                        {scanResult.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{scanResult.name}</h3>
                        {scanResult.isVip && <Badge className="bg-purple-100 text-purple-800">VIP</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">{scanResult.email}</p>
                      <p className="text-sm text-muted-foreground">{scanResult.organization}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline">{scanResult.type}</Badge>
                        <span className="text-sm text-muted-foreground font-mono">#{scanResult.id}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2">
                  {scanStatus === "success" && (
                    <>
                      <Button className="flex-1" onClick={handleCheckIn}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Confirm Check-in
                      </Button>
                      <Button variant="outline">
                        <Printer className="h-4 w-4 mr-2" />
                        Print Badge
                      </Button>
                      <Button variant="outline">
                        <Award className="h-4 w-4 mr-2" />
                        Certificate
                      </Button>
                    </>
                  )}
                  {scanStatus === "duplicate" && (
                    <Button variant="outline" className="flex-1 bg-transparent" onClick={resetScanner}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Scan Next
                    </Button>
                  )}
                  {scanStatus === "invalid" && (
                    <>
                      <Button variant="outline" className="flex-1 bg-transparent" onClick={resetScanner}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Try Again
                      </Button>
                      <Button variant="outline">
                        <Search className="h-4 w-4 mr-2" />
                        Search Attendee
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Scans Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Recent Scans
          </CardTitle>
          <CardDescription>Last 20 scan activities for this session</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Attendee</TableHead>
                <TableHead>Ticket ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentScans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No scans yet. Start scanning to see activity here.
                  </TableCell>
                </TableRow>
              ) : (
                recentScans.map((scan) => (
                  <TableRow key={scan.id}>
                    <TableCell className="font-mono text-sm">{formatTime(scan.timestamp)}</TableCell>
                    <TableCell className="font-medium">{scan.attendeeName}</TableCell>
                    <TableCell className="font-mono text-sm">{scan.attendeeId}</TableCell>
                    <TableCell>{scan.type}</TableCell>
                    <TableCell>{getStatusBadge(scan.status)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

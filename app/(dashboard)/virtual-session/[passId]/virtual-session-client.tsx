"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { AttendanceProvider, useAttendance, type StreamType } from "@/lib/attendance-context"
import SimulatedPlayer from "@/components/video-players/simulated-player"
import YouTubePlayer from "@/components/video-players/youtube-player"
import ZoomPlayer from "@/components/video-players/zoom-player"
import AttentionCheckModal from "@/components/video-players/attention-check-modal"
import Link from "next/link"

// Icons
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

const ClockIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const AwardIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" />
    <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

// Demo session data with different stream types
const demoSessions: Record<
  string,
  {
    passId: string
    recipientName: string
    recipientEmail: string
    conference: { name: string; shortName: string }
    paper: string
    ticketType: string
    ticketNumber: string
    streamType: StreamType
    streamConfig: {
      youtubeVideoId?: string
      zoomMeetingId?: string
      zoomPasscode?: string
      sessionTitle?: string
      isLive?: boolean
    }
    sessions: Array<{ title: string; duration: string; status: string }>
  }
> = {
  "virtual-pass-1": {
    passId: "TIS-2024-VRT-001234",
    recipientName: "Demo User",
    recipientEmail: "demo@example.com",
    conference: { name: "Tech Innovation Summit 2024", shortName: "TIS 2024" },
    paper: "Blockchain Technology in Supply Chain Management",
    ticketType: "Virtual",
    ticketNumber: "TIS-2024-VRT-001234",
    streamType: "simulated", // Can be "simulated", "youtube", or "zoom"
    streamConfig: {
      sessionTitle: "Opening Keynote: The Future of Blockchain",
      isLive: true,
    },
    sessions: [
      { title: "Opening Keynote: The Future of Blockchain", duration: "1:30:00", status: "live" },
      { title: "Panel: Supply Chain Innovations", duration: "1:00:00", status: "upcoming" },
      { title: "Workshop: Smart Contract Development", duration: "2:00:00", status: "upcoming" },
    ],
  },
  "virtual-pass-2": {
    passId: "TIS-2024-VRT-001235",
    recipientName: "Jane Smith",
    recipientEmail: "jane@example.com",
    conference: { name: "Tech Innovation Summit 2024", shortName: "TIS 2024" },
    paper: "Blockchain Technology in Supply Chain Management",
    ticketType: "Virtual",
    ticketNumber: "TIS-2024-VRT-001235",
    streamType: "youtube",
    streamConfig: {
      youtubeVideoId: "jNQXAC9IVRw", // Example YouTube video
      sessionTitle: "Live Stream: TIS 2024",
      isLive: true,
    },
    sessions: [{ title: "Opening Keynote: The Future of Blockchain", duration: "1:30:00", status: "live" }],
  },
  "virtual-pass-3": {
    passId: "ICML-2025-VRT-001236",
    recipientName: "Bob Johnson",
    recipientEmail: "bob@example.com",
    conference: { name: "International Conference on Machine Learning 2025", shortName: "ICML 2025" },
    paper: "Deep Learning Approaches for NLP",
    ticketType: "Virtual",
    ticketNumber: "ICML-2025-VRT-001236",
    streamType: "zoom",
    streamConfig: {
      zoomMeetingId: "123-456-7890",
      zoomPasscode: "conf2025",
      sessionTitle: "ICML 2025 Main Session",
      isLive: true,
    },
    sessions: [
      { title: "Opening Ceremony", duration: "0:30:00", status: "live" },
      { title: "Keynote: Future of AI", duration: "1:00:00", status: "upcoming" },
    ],
  },
}

// Inner component that uses the attendance context
function VirtualSessionContent({ passId }: { passId: string }) {
  const { state, sessionDuration, minimumAttendance, getWatchPercentage, generateCertificate } = useAttendance()

  const [showAttentionCheck, setShowAttentionCheck] = useState(false)
  const [hasJoined, setHasJoined] = useState(false)

  const session = demoSessions[passId]

  // Trigger attention checks periodically (every 10 minutes of watch time)
  useEffect(() => {
    if (!state.isActive) return

    const checkInterval = 10 * 60 // 10 minutes in seconds
    const checksNeeded = Math.floor(state.watchTime / checkInterval)
    const totalChecks = state.attentionChecksPassed + state.attentionChecksFailed

    if (checksNeeded > totalChecks && !showAttentionCheck) {
      setShowAttentionCheck(true)
    }
  }, [state.watchTime, state.isActive, state.attentionChecksPassed, state.attentionChecksFailed, showAttentionCheck])

  // Auto-generate certificate when eligible
  useEffect(() => {
    if (state.certificateEligible && !state.certificateGenerated) {
      generateCertificate()
    }
  }, [state.certificateEligible, state.certificateGenerated, generateCertificate])

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const watchPercentage = getWatchPercentage()

  const handlePlayerReady = useCallback(() => {
    setHasJoined(true)
  }, [])

  const handlePlayerError = useCallback((error: string) => {
    console.error("[v0] Player error:", error)
  }, [])

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-semibold mb-2">Session Not Found</h3>
            <p className="text-muted-foreground mb-4">
              The virtual session you&apos;re looking for doesn&apos;t exist.
            </p>
            <Button asChild>
              <Link href="/conference-passes">Back to Passes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Render the appropriate player based on stream type
  const renderPlayer = () => {
    switch (session.streamType) {
      case "youtube":
        return (
          <YouTubePlayer
            videoId={session.streamConfig.youtubeVideoId || ""}
            isLive={session.streamConfig.isLive}
            onReady={handlePlayerReady}
            onError={handlePlayerError}
          />
        )
      case "zoom":
        return (
          <ZoomPlayer
            meetingId={session.streamConfig.zoomMeetingId || ""}
            passcode={session.streamConfig.zoomPasscode}
            userName={session.recipientName}
            userEmail={session.recipientEmail}
            onJoined={handlePlayerReady}
            onError={handlePlayerError}
          />
        )
      case "simulated":
      default:
        return (
          <SimulatedPlayer sessionTitle={session.sessions[0]?.title || "Live Session"} onPlay={handlePlayerReady} />
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="border-purple-300 text-purple-700 bg-purple-50">
              Virtual Attendance
            </Badge>
            <Badge className="bg-red-600 text-white">Live</Badge>
            {session.streamType !== "simulated" && (
              <Badge variant="secondary" className="capitalize">
                {session.streamType}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold">{session.conference.shortName}</h1>
          <p className="text-muted-foreground">{session.conference.name}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Attendee</p>
          <p className="font-medium">{session.recipientName}</p>
          <p className="text-xs text-muted-foreground font-mono">{session.ticketNumber}</p>
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Player */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-4">{renderPlayer()}</CardContent>
          </Card>

          {/* Session Schedule */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Session Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {session.sessions.map((s, index) => (
                  <div
                    key={index}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      s.status === "live" ? "bg-red-50 border border-red-200" : "bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <VideoIcon className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm">{s.title}</p>
                        <p className="text-xs text-muted-foreground">{s.duration}</p>
                      </div>
                    </div>
                    {s.status === "live" ? (
                      <Badge className="bg-red-600">Live Now</Badge>
                    ) : (
                      <Badge variant="outline">Upcoming</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Attendance Progress */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <ClockIcon className="w-5 h-5 text-muted-foreground" />
                <CardTitle className="text-base">Attendance Progress</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm">Watch Time</span>
                  <span className="text-sm font-medium">{watchPercentage}%</span>
                </div>
                <Progress value={watchPercentage} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">Minimum required: {minimumAttendance}%</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold">{formatTime(state.watchTime)}</p>
                  <p className="text-xs text-muted-foreground">Watch Time</p>
                </div>
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold">{state.attentionChecksPassed}</p>
                  <p className="text-xs text-muted-foreground">Checks Passed</p>
                </div>
              </div>

              {state.attentionChecksFailed > 0 && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    {state.attentionChecksFailed} attention check(s) failed.
                    {state.attentionChecksFailed >= 3 && " Certificate may not be issued."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Certificate Status */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <AwardIcon className="w-5 h-5 text-muted-foreground" />
                <CardTitle className="text-base">Certificate Status</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {state.certificateGenerated ? (
                <div className="text-center p-4 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircleIcon className="w-10 h-10 text-green-600 mx-auto mb-2" />
                  <h4 className="font-medium text-green-900">Certificate Generated!</h4>
                  <p className="text-sm text-green-700 mb-3">Your participation certificate is ready</p>
                  <code className="text-xs bg-green-100 px-2 py-1 rounded">{state.certificateId}</code>
                  <div className="mt-4 space-y-2">
                    <Button asChild className="w-full" size="sm">
                      <Link href="/certificates">View Certificate</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                    <AwardIcon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <h4 className="font-medium">Certificate Pending</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Complete {minimumAttendance}% attendance to earn your certificate
                  </p>
                  <div className="mt-3">
                    <Progress value={watchPercentage} className="h-1" />
                    <p className="text-xs text-muted-foreground mt-1">
                      {Math.max(0, minimumAttendance - watchPercentage)}% more needed
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stream Type Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Stream Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Platform</span>
                  <span className="font-medium capitalize">{session.streamType}</span>
                </div>
                {session.streamType === "zoom" && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Meeting ID</span>
                    <span className="font-mono text-xs">{session.streamConfig.zoomMeetingId}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant="outline" className="text-xs">
                    {hasJoined ? "Connected" : "Not Connected"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Attention Check Modal */}
      <AttentionCheckModal
        isOpen={showAttentionCheck}
        onClose={() => setShowAttentionCheck(false)}
        timeoutSeconds={30}
      />
    </div>
  )
}

// Main component with provider wrapper
export default function VirtualSessionClient({ passId }: { passId: string }) {
  const session = demoSessions[passId]

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-semibold mb-2">Session Not Found</h3>
            <p className="text-muted-foreground mb-4">
              The virtual session you&apos;re looking for doesn&apos;t exist.
            </p>
            <Button asChild>
              <Link href="/conference-passes">Back to Passes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Session duration: 1.5 hours = 5400 seconds
  const sessionDuration = 90 * 60

  return (
    <AttendanceProvider
      sessionDuration={sessionDuration}
      minimumAttendance={70}
      passId={passId}
      attendeeName={session.recipientName}
      conferenceName={session.conference.shortName}
    >
      <VirtualSessionContent passId={passId} />
    </AttendanceProvider>
  )
}

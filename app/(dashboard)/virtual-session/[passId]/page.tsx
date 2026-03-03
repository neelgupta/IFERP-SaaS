"use client"
import { Suspense } from "react"
import VirtualSessionClient from "./virtual-session-client"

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

const AlertIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
    />
  </svg>
)

const AwardIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" strokeWidth="2" />
    <path strokeWidth="2" d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

const PlayIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
)

const PauseIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
  </svg>
)

// Demo virtual pass data
const demoVirtualPasses: Record<
  string,
  {
    id: string
    recipientName: string
    recipientEmail: string
    ticketNumber: string
    ticketType: "virtual"
    conference: {
      id: string
      name: string
      shortName: string
      startDate: Date
      endDate: Date
    }
    submission: {
      id: string
      title: string
    }
    sessions: {
      id: string
      title: string
      startTime: Date
      endTime: Date
      duration: number // in minutes
    }[]
  }
> = {
  "virtual-pass-1": {
    id: "virtual-pass-1",
    recipientName: "Demo User",
    recipientEmail: "demo@example.com",
    ticketNumber: "TIS-2024-VRT-001234",
    ticketType: "virtual",
    conference: {
      id: "conf-tis-2024",
      name: "Tech Innovation Summit 2024",
      shortName: "TIS 2024",
      startDate: new Date("2024-03-15"),
      endDate: new Date("2024-03-18"),
    },
    submission: {
      id: "sub-2",
      title: "Blockchain Technology in Supply Chain Management",
    },
    sessions: [
      {
        id: "session-1",
        title: "Opening Keynote: The Future of Blockchain",
        startTime: new Date("2024-03-15T09:00:00"),
        endTime: new Date("2024-03-15T10:30:00"),
        duration: 90,
      },
      {
        id: "session-2",
        title: "Paper Presentation: Supply Chain Applications",
        startTime: new Date("2024-03-15T11:00:00"),
        endTime: new Date("2024-03-15T12:30:00"),
        duration: 90,
      },
      {
        id: "session-3",
        title: "Workshop: Hands-on Smart Contracts",
        startTime: new Date("2024-03-16T14:00:00"),
        endTime: new Date("2024-03-16T16:00:00"),
        duration: 120,
      },
    ],
  },
}

// Minimum attendance threshold (70%)
const ATTENDANCE_THRESHOLD = 70

// Attention check interval (10 minutes)
const ATTENTION_CHECK_INTERVAL = 10 * 60 * 1000

// Time to respond to attention check (30 seconds)
const ATTENTION_CHECK_TIMEOUT = 30 * 1000

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }
  return `${minutes}:${secs.toString().padStart(2, "0")}`
}

export default async function VirtualSessionPage({ params }: { params: Promise<{ passId: string }> }) {
  const { passId } = await params

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      }
    >
      <VirtualSessionClient passId={passId} />
    </Suspense>
  )
}

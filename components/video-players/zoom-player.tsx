"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useAttendance } from "@/lib/attendance-context"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"

interface ZoomPlayerProps {
  meetingId: string
  passcode?: string
  userName: string
  userEmail: string
  onJoined?: () => void
  onLeft?: () => void
  onError?: (error: string) => void
}

type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error"

export default function ZoomPlayer({
  meetingId,
  passcode,
  userName,
  userEmail,
  onJoined,
  onLeft,
  onError,
}: ZoomPlayerProps) {
  const { startTracking, pauseTracking, state } = useAttendance()

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("disconnected")
  const [enteredPasscode, setEnteredPasscode] = useState(passcode || "")
  const [showPasscodeInput, setShowPasscodeInput] = useState(!passcode)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [participants, setParticipants] = useState<number>(0)
  const [isMuted, setIsMuted] = useState(true)
  const [isVideoOn, setIsVideoOn] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const joinTimeRef = useRef<Date | null>(null)

  // Simulated Zoom SDK initialization
  // In production, you would use the actual Zoom Web SDK
  const initializeZoomSDK = useCallback(async () => {
    // This would be replaced with actual Zoom SDK initialization:
    // import ZoomMtgEmbedded from '@zoom/meetingsdk/embedded'
    // const client = ZoomMtgEmbedded.createClient()
    // await client.init({ zoomAppRoot: containerRef.current, ... })

    console.log("[v0] Zoom SDK would initialize here with:", {
      meetingId,
      userName,
      userEmail,
    })
  }, [meetingId, userName, userEmail])

  const handleJoinMeeting = async () => {
    if (!meetingId) {
      setErrorMessage("Meeting ID is required")
      return
    }

    if (showPasscodeInput && !enteredPasscode) {
      setErrorMessage("Passcode is required")
      return
    }

    setConnectionStatus("connecting")
    setErrorMessage(null)

    try {
      // Simulate connection delay
      await new Promise((resolve) => setTimeout(resolve, 2000))

      // In production, this would be:
      // await client.join({
      //   meetingNumber: meetingId,
      //   userName: userName,
      //   password: enteredPasscode,
      //   signature: await getSignature(meetingId),
      // })

      setConnectionStatus("connected")
      joinTimeRef.current = new Date()
      startTracking()
      setParticipants(Math.floor(Math.random() * 50) + 10) // Simulated
      onJoined?.()
    } catch {
      setConnectionStatus("error")
      setErrorMessage("Failed to join meeting. Please check your credentials.")
      onError?.("Failed to join meeting")
    }
  }

  const handleLeaveMeeting = () => {
    setConnectionStatus("disconnected")
    pauseTracking()
    onLeft?.()
  }

  const handleToggleMute = () => {
    setIsMuted(!isMuted)
    // In production: client.mute(!isMuted)
  }

  const handleToggleVideo = () => {
    setIsVideoOn(!isVideoOn)
    // In production: client.startVideo() or client.stopVideo()
  }

  // Initialize SDK on mount
  useEffect(() => {
    initializeZoomSDK()
  }, [initializeZoomSDK])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (connectionStatus === "connected") {
        pauseTracking()
      }
    }
  }, [connectionStatus, pauseTracking])

  // Not connected state - show join UI
  if (connectionStatus === "disconnected" || connectionStatus === "connecting") {
    return (
      <div ref={containerRef} className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <Card className="w-full max-w-md mx-4 bg-gray-800 border-gray-700">
            <CardContent className="p-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zm1 2v14h14V5H5zm2 2h2v2H7V7zm0 4h2v2H7v-2zm0 4h2v2H7v-2zm4-8h6v2h-6V7zm0 4h6v2h-6v-2zm0 4h6v2h-6v-2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Join Zoom Meeting</h3>
                <p className="text-gray-400 text-sm">Meeting ID: {meetingId}</p>
              </div>

              {showPasscodeInput && (
                <div className="mb-4">
                  <label className="block text-sm text-gray-300 mb-2">Meeting Passcode</label>
                  <Input
                    type="text"
                    value={enteredPasscode}
                    onChange={(e) => setEnteredPasscode(e.target.value)}
                    placeholder="Enter passcode"
                    className="bg-gray-700 border-gray-600 text-white"
                  />
                </div>
              )}

              {errorMessage && (
                <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
                  {errorMessage}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-center gap-4 text-sm text-gray-400">
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    {userName}
                  </span>
                </div>

                <Button
                  onClick={handleJoinMeeting}
                  disabled={connectionStatus === "connecting"}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {connectionStatus === "connecting" ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Connecting...
                    </span>
                  ) : (
                    "Join Meeting"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Error state
  if (connectionStatus === "error") {
    return (
      <div ref={containerRef} className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white p-6">
            <svg className="w-12 h-12 mx-auto mb-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="text-lg font-semibold mb-2">Connection Failed</h3>
            <p className="text-gray-400 mb-4">{errorMessage}</p>
            <Button onClick={() => setConnectionStatus("disconnected")} variant="outline">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Connected state - show meeting UI
  return (
    <div ref={containerRef} className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
      {/* Simulated meeting view */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900">
        {/* Participant grid (simulated) */}
        <div className="grid grid-cols-2 gap-2 p-4 h-full">
          <div className="bg-gray-700 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl font-semibold text-white">
                  {userName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </span>
              </div>
              <p className="text-white text-sm">{userName} (You)</p>
              {isMuted && <p className="text-gray-400 text-xs">Muted</p>}
            </div>
          </div>
          <div className="bg-gray-700 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-2xl font-semibold text-white">P</span>
              </div>
              <p className="text-white text-sm">Presenter</p>
              <p className="text-green-400 text-xs">Speaking</p>
            </div>
          </div>
        </div>
      </div>

      {/* Status badges */}
      <div className="absolute top-4 left-4 z-10 flex gap-2">
        <Badge className="bg-red-600 text-white">Live</Badge>
        <Badge variant="secondary">{participants} participants</Badge>
      </div>

      {/* Meeting controls */}
      <div className="absolute bottom-0 left-0 right-0 bg-gray-800/90 backdrop-blur p-4">
        <div className="flex items-center justify-center gap-4">
          {/* Mute button */}
          <button
            onClick={handleToggleMute}
            className={`p-3 rounded-full ${isMuted ? "bg-red-600" : "bg-gray-600"} hover:opacity-80 transition-opacity`}
          >
            {isMuted ? (
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
                />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
            )}
          </button>

          {/* Video button */}
          <button
            onClick={handleToggleVideo}
            className={`p-3 rounded-full ${!isVideoOn ? "bg-red-600" : "bg-gray-600"} hover:opacity-80 transition-opacity`}
          >
            {isVideoOn ? (
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                />
              </svg>
            )}
          </button>

          {/* Leave button */}
          <button
            onClick={handleLeaveMeeting}
            className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-full font-medium transition-colors"
          >
            Leave
          </button>
        </div>
      </div>
    </div>
  )
}

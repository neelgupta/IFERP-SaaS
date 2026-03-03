"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useAttendance } from "@/lib/attendance-context"
import { Badge } from "@/components/ui/badge"

interface YouTubePlayerProps {
  videoId: string
  isLive?: boolean
  onReady?: () => void
  onError?: (error: string) => void
}

declare global {
  interface Window {
    YT: {
      Player: new (
        elementId: string,
        config: {
          videoId: string
          playerVars?: Record<string, number | string>
          events?: {
            onReady?: (event: { target: YTPlayer }) => void
            onStateChange?: (event: { data: number }) => void
            onError?: (event: { data: number }) => void
          }
        },
      ) => YTPlayer
      PlayerState: {
        PLAYING: number
        PAUSED: number
        ENDED: number
        BUFFERING: number
      }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

interface YTPlayer {
  playVideo: () => void
  pauseVideo: () => void
  getCurrentTime: () => number
  getDuration: () => number
  getPlayerState: () => number
  destroy: () => void
}

export default function YouTubePlayer({ videoId, isLive = false, onReady, onError }: YouTubePlayerProps) {
  const { startTracking, pauseTracking, state } = useAttendance()

  const [isAPIReady, setIsAPIReady] = useState(false)
  const [playerState, setPlayerState] = useState<string>("loading")
  const [isTabVisible, setIsTabVisible] = useState(true)

  const playerRef = useRef<YTPlayer | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const lastTimeRef = useRef<number>(0)
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Load YouTube IFrame API
  useEffect(() => {
    if (window.YT) {
      setIsAPIReady(true)
      return
    }

    const tag = document.createElement("script")
    tag.src = "https://www.youtube.com/iframe_api"
    const firstScriptTag = document.getElementsByTagName("script")[0]
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)

    window.onYouTubeIframeAPIReady = () => {
      setIsAPIReady(true)
    }
  }, [])

  // Initialize player when API is ready
  useEffect(() => {
    if (!isAPIReady || !videoId) return

    playerRef.current = new window.YT.Player("youtube-player", {
      videoId: videoId,
      playerVars: {
        autoplay: 0,
        controls: 1,
        modestbranding: 1,
        rel: 0,
        fs: 1,
      },
      events: {
        onReady: (event) => {
          setPlayerState("ready")
          onReady?.()
        },
        onStateChange: (event) => {
          switch (event.data) {
            case window.YT.PlayerState.PLAYING:
              setPlayerState("playing")
              startTracking()
              break
            case window.YT.PlayerState.PAUSED:
              setPlayerState("paused")
              pauseTracking()
              break
            case window.YT.PlayerState.ENDED:
              setPlayerState("ended")
              pauseTracking()
              break
            case window.YT.PlayerState.BUFFERING:
              setPlayerState("buffering")
              break
          }
        },
        onError: (event) => {
          const errorMessages: Record<number, string> = {
            2: "Invalid video ID",
            5: "HTML5 player error",
            100: "Video not found",
            101: "Embedding not allowed",
            150: "Embedding not allowed",
          }
          setPlayerState("error")
          onError?.(errorMessages[event.data] || "Unknown error")
        },
      },
    })

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy()
      }
    }
  }, [isAPIReady, videoId, startTracking, pauseTracking, onReady, onError])

  // Anti-cheat: detect tab visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = !document.hidden
      setIsTabVisible(visible)

      if (!visible && playerState === "playing") {
        pauseTracking()
      } else if (visible && playerState === "playing") {
        startTracking()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [playerState, startTracking, pauseTracking])

  // Anti-cheat: verify playback position matches real time
  const verifyPlayback = useCallback(() => {
    if (!playerRef.current || playerState !== "playing") return

    const currentTime = playerRef.current.getCurrentTime()
    const timeDiff = currentTime - lastTimeRef.current

    // If video jumped forward more than 5 seconds, possible speed manipulation
    if (timeDiff > 5 && lastTimeRef.current > 0) {
      console.log("[v0] Possible playback manipulation detected")
    }

    lastTimeRef.current = currentTime
  }, [playerState])

  useEffect(() => {
    if (playerState === "playing") {
      checkIntervalRef.current = setInterval(verifyPlayback, 3000)
    } else {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
    }

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
    }
  }, [playerState, verifyPlayback])

  return (
    <div ref={containerRef} className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden">
      {/* Tab visibility warning */}
      {!isTabVisible && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
          <div className="text-center text-white p-6">
            <svg
              className="w-12 h-12 mx-auto mb-4 text-yellow-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <h3 className="text-lg font-semibold mb-2">Tab Inactive</h3>
            <p className="text-gray-400">Return to this tab to continue tracking attendance</p>
          </div>
        </div>
      )}

      {/* Status badges */}
      <div className="absolute top-4 left-4 z-10 flex gap-2">
        {isLive && <Badge className="bg-red-600 text-white">Live</Badge>}
        {playerState === "buffering" && <Badge variant="secondary">Buffering...</Badge>}
      </div>

      {/* Loading state */}
      {!isAPIReady && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white">
            <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4" />
            <p>Loading YouTube Player...</p>
          </div>
        </div>
      )}

      {/* YouTube Player Container */}
      <div id="youtube-player" className="w-full h-full" />

      {/* Error state */}
      {playerState === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <div className="text-center text-white">
            <svg className="w-12 h-12 mx-auto mb-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="text-lg font-semibold mb-2">Video Unavailable</h3>
            <p className="text-gray-400">This video cannot be played. Please contact support.</p>
          </div>
        </div>
      )}
    </div>
  )
}

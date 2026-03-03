"use client"

import type React from "react"
import { createContext, useContext, useState, useCallback, useRef, useEffect } from "react"

export type StreamType = "simulated" | "zoom" | "youtube"

interface AttendanceState {
  watchTime: number
  isActive: boolean
  attentionChecksPassed: number
  attentionChecksFailed: number
  certificateEligible: boolean
  certificateGenerated: boolean
  certificateId: string | null
}

interface AttendanceContextType {
  state: AttendanceState
  sessionDuration: number
  minimumAttendance: number
  startTracking: () => void
  pauseTracking: () => void
  recordAttentionCheck: (passed: boolean) => void
  getWatchPercentage: () => number
  generateCertificate: () => void
}

const AttendanceContext = createContext<AttendanceContextType | null>(null)

export function useAttendance() {
  const context = useContext(AttendanceContext)
  if (!context) {
    throw new Error("useAttendance must be used within an AttendanceProvider")
  }
  return context
}

interface AttendanceProviderProps {
  children: React.ReactNode
  sessionDuration: number // in seconds
  minimumAttendance: number // percentage (0-100)
  passId: string
  attendeeName: string
  conferenceName: string
}

export function AttendanceProvider({
  children,
  sessionDuration,
  minimumAttendance,
  passId,
  attendeeName,
  conferenceName,
}: AttendanceProviderProps) {
  const [state, setState] = useState<AttendanceState>({
    watchTime: 0,
    isActive: false,
    attentionChecksPassed: 0,
    attentionChecksFailed: 0,
    certificateEligible: false,
    certificateGenerated: false,
    certificateId: null,
  })

  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const getWatchPercentage = useCallback(() => {
    return Math.min(100, Math.round((state.watchTime / sessionDuration) * 100))
  }, [state.watchTime, sessionDuration])

  // Check certificate eligibility when watch time changes
  useEffect(() => {
    const percentage = getWatchPercentage()
    const maxFailedChecks = 3

    if (
      percentage >= minimumAttendance &&
      state.attentionChecksFailed < maxFailedChecks &&
      !state.certificateEligible
    ) {
      setState((prev) => ({ ...prev, certificateEligible: true }))
    }
  }, [state.watchTime, state.attentionChecksFailed, minimumAttendance, getWatchPercentage, state.certificateEligible])

  const startTracking = useCallback(() => {
    if (intervalRef.current) return

    setState((prev) => ({ ...prev, isActive: true }))

    intervalRef.current = setInterval(() => {
      setState((prev) => ({
        ...prev,
        watchTime: prev.watchTime + 1,
      }))
    }, 1000)
  }, [])

  const pauseTracking = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setState((prev) => ({ ...prev, isActive: false }))
  }, [])

  const recordAttentionCheck = useCallback((passed: boolean) => {
    setState((prev) => ({
      ...prev,
      attentionChecksPassed: passed ? prev.attentionChecksPassed + 1 : prev.attentionChecksPassed,
      attentionChecksFailed: !passed ? prev.attentionChecksFailed + 1 : prev.attentionChecksFailed,
    }))
  }, [])

  const generateCertificate = useCallback(() => {
    if (!state.certificateEligible || state.certificateGenerated) return

    // Generate certificate ID
    const certId = `${conferenceName.replace(/\s+/g, "-").toUpperCase()}-PART-${Math.random().toString(36).substring(2, 10).toUpperCase()}`

    setState((prev) => ({
      ...prev,
      certificateGenerated: true,
      certificateId: certId,
    }))
  }, [state.certificateEligible, state.certificateGenerated, conferenceName])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  return (
    <AttendanceContext.Provider
      value={{
        state,
        sessionDuration,
        minimumAttendance,
        startTracking,
        pauseTracking,
        recordAttentionCheck,
        getWatchPercentage,
        generateCertificate,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  )
}

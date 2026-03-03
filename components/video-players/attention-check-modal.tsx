"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAttendance } from "@/lib/attendance-context"

interface AttentionCheckModalProps {
  isOpen: boolean
  onClose: () => void
  timeoutSeconds?: number
}

export default function AttentionCheckModal({ isOpen, onClose, timeoutSeconds = 30 }: AttentionCheckModalProps) {
  const { recordAttentionCheck } = useAttendance()

  const [verificationCode, setVerificationCode] = useState("")
  const [userInput, setUserInput] = useState("")
  const [timeLeft, setTimeLeft] = useState(timeoutSeconds)
  const [status, setStatus] = useState<"pending" | "success" | "failed">("pending")

  // Generate random verification code
  const generateCode = useCallback(() => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    let code = ""
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }, [])

  // Initialize code when modal opens
  useEffect(() => {
    if (isOpen) {
      setVerificationCode(generateCode())
      setUserInput("")
      setTimeLeft(timeoutSeconds)
      setStatus("pending")
    }
  }, [isOpen, generateCode, timeoutSeconds])

  // Countdown timer
  useEffect(() => {
    if (!isOpen || status !== "pending") return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setStatus("failed")
          recordAttentionCheck(false)
          setTimeout(onClose, 2000)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isOpen, status, recordAttentionCheck, onClose])

  const handleSubmit = () => {
    if (userInput.toUpperCase() === verificationCode) {
      setStatus("success")
      recordAttentionCheck(true)
      setTimeout(onClose, 1500)
    } else {
      setStatus("failed")
      recordAttentionCheck(false)
      setTimeout(onClose, 2000)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4">
        {status === "pending" && (
          <>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Attention Check</h3>
              <p className="text-sm text-gray-500">Enter the code below to verify you&apos;re still watching</p>
            </div>

            <div className="bg-gray-100 rounded-lg p-4 mb-4 text-center">
              <span className="text-3xl font-mono font-bold tracking-widest text-gray-900">{verificationCode}</span>
            </div>

            <Input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value.toUpperCase())}
              placeholder="Enter code"
              maxLength={4}
              className="text-center text-xl font-mono tracking-widest mb-4"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />

            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-500">Time remaining</span>
              <span className={`text-sm font-medium ${timeLeft <= 10 ? "text-red-600" : "text-gray-700"}`}>
                {timeLeft}s
              </span>
            </div>

            <Button onClick={handleSubmit} className="w-full" disabled={userInput.length !== 4}>
              Verify
            </Button>
          </>
        )}

        {status === "success" && (
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Verified!</h3>
            <p className="text-sm text-gray-500">Attendance confirmed</p>
          </div>
        )}

        {status === "failed" && (
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Check Failed</h3>
            <p className="text-sm text-gray-500">{timeLeft === 0 ? "Time expired" : "Incorrect code"}</p>
          </div>
        )}
      </div>
    </div>
  )
}

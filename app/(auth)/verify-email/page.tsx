"use client"

import type React from "react"

import { useState, useRef, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Logo } from "@/components/ui/logo"

function OTPForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)
  const [otp, setOtp] = useState(["", "", "", "", "", ""])
  const [countdown, setCountdown] = useState(60)
  const [error, setError] = useState("")
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const email = searchParams.get("email") || ""
  const type = searchParams.get("type") || "login"
  const redirectAfterLogin = searchParams.get("redirect") || ""

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  const handleChange = (index: number, value: string) => {
    const cleanValue = value.replace(/\D/g, "")
    if (cleanValue.length > 1) {
      const digits = cleanValue.slice(0, 6).split("")
      const newOtp = [...otp]
      digits.forEach((digit, i) => {
        if (index + i < 6) {
          newOtp[index + i] = digit
        }
      })
      setOtp(newOtp)
      const focusIndex = Math.min(index + digits.length, 5)
      inputRefs.current[focusIndex]?.focus()
    } else {
      const newOtp = [...otp]
      newOtp[index] = cleanValue
      setOtp(newOtp)
      if (cleanValue && index < 5) {
        inputRefs.current[index + 1]?.focus()
      }
    }
    setError("")
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = otp.join("")

    if (code.length !== 6) {
      setError("Please enter the complete 6-digit code")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, type }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Invalid verification code")
        setOtp(["", "", "", "", "", ""])
        inputRefs.current[0]?.focus()
        setIsLoading(false)
        return
      }

      router.push(redirectAfterLogin || data.redirectTo || "/dashboard")
    } catch (err) {
      setError("Verification failed. Please try again.")
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, type }),
      })

      if (response.ok) {
        setCountdown(60)
        setError("")
      }
    } catch (err) {
      setError("Failed to resend code")
    }
  }

  return (
    <div className="border rounded-lg p-6 bg-card space-y-6">
      <p className="text-center text-sm text-muted-foreground">
        Enter the 6-digit code sent to <span className="font-medium text-foreground">{email || "your email"}</span>
      </p>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex justify-center gap-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              className="w-12 h-12 text-center text-lg font-semibold border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              disabled={isLoading}
            />
          ))}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-md font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          {isLoading ? "Verifying..." : "Verify & Continue"}
        </button>
      </form>

      <div className="text-center">
        {countdown > 0 ? (
          <p className="text-sm text-muted-foreground">Resend code in {countdown}s</p>
        ) : (
          <button type="button" onClick={handleResend} className="text-sm text-primary hover:underline">
            Resend code
          </button>
        )}
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          {/* Auth layout provides tenant theming via CSS variables */}
          <Logo size="lg" />
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Verify your email</h1>
          <p className="text-muted-foreground">We've sent a verification code to your email</p>
        </div>

        <Suspense fallback={<div className="text-center p-4">Loading...</div>}>
          <OTPForm />
        </Suspense>
      </div>
    </div>
  )
}

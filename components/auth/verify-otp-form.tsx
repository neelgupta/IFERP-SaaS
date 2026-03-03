"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useToast } from "@/hooks/use-toast"


export function VerifyOTPForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [otp, setOtp] = useState(["", "", "", "", "", ""])
  const [countdown, setCountdown] = useState(60)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const email = searchParams.get("email") || ""
  const type = searchParams.get("type") || "login"

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      const digits = value.slice(0, 6).split("")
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
      newOtp[index] = value
      setOtp(newOtp)
      if (value && index < 5) {
        inputRefs.current[index + 1]?.focus()
      }
    }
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
      toast({
        title: "Error",
        description: "Please enter the complete verification code",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      console.log("[v0] VerifyOTPForm: Submitting OTP for email =", email, "type =", type)

      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, type }),
      })

      console.log("[v0] VerifyOTPForm: Response status =", response.status)

      if (!response.ok) {
        const data = await response.json()
        console.log("[v0] VerifyOTPForm: Error response =", data)
        throw new Error(data.error || "Invalid verification code")
      }

      const data = await response.json()
      console.log("[v0] VerifyOTPForm: Success response =", data)
      console.log("[v0] VerifyOTPForm: redirectTo from API =", data.redirectTo)
      console.log("[v0] VerifyOTPForm: Final redirect target =", data.redirectTo || "/dashboard")

      toast({
        title: "Success!",
        description: type === "signup" ? "Account created successfully!" : "Signed in successfully!",
      })

      const redirectTarget = data.redirectTo || "/dashboard"
      console.log("[v0] VerifyOTPForm: Calling router.push with =", redirectTarget)
      router.push(redirectTarget)
      router.refresh()
    } catch (error) {
      console.log("[v0] VerifyOTPForm: Caught error =", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Verification failed",
        variant: "destructive",
      })
      setOtp(["", "", "", "", "", ""])
      inputRefs.current[0]?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    setIsResending(true)

    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, type }),
      })

      if (!response.ok) {
        throw new Error("Failed to resend code")
      }

      toast({
        title: "Code sent!",
        description: "A new verification code has been sent to your email.",
      })
      setCountdown(60)
    } catch {
      toast({
        title: "Error",
        description: "Failed to resend verification code",
        variant: "destructive",
      })
    } finally {
      setIsResending(false)
    }
  }

  return (
    <Card>
      <CardContent className="space-y-6 pt-6">
        <p className="text-center text-sm text-muted-foreground">
          Enter the 6-digit code sent to <span className="font-medium text-foreground">{email}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center gap-2">
            {otp.map((digit, index) => (
              <Input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                className="w-12 h-12 text-center text-lg font-semibold"
                value={digit}
                onChange={(e) => handleChange(index, e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={isLoading}
              />
            ))}
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Verifying...
              </>
            ) : (
              "Verify & Continue"
            )}
          </Button>
        </form>

        <div className="text-center">
          {countdown > 0 ? (
            <p className="text-sm text-muted-foreground">Resend code in {countdown}s</p>
          ) : (
            <Button type="button" variant="link" onClick={handleResend} disabled={isResending}>
              {isResending ? "Sending..." : "Resend code"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

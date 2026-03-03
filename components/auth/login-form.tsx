"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, CheckCircle2, Mail, Loader2 } from "lucide-react"

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const prefillEmail = searchParams.get("email") || ""
  const invitedParam = searchParams.get("invited") === "true"
  const redirectAfterLogin = searchParams.get("redirect") || ""

  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState(prefillEmail)
  const [error, setError] = useState("")
  const [step, setStep] = useState<"email" | "otp">("email")
  const [otp, setOtp] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [isInvited, setIsInvited] = useState(invitedParam)

  useEffect(() => {
    if (invitedParam) {
      sessionStorage.setItem("isInvitedUser", "true")
      setIsInvited(true)
    } else {
      const stored = sessionStorage.getItem("isInvitedUser")
      if (stored === "true") {
        setIsInvited(true)
      }
    }
  }, [invitedParam])

  // The invitation email already contains the OTP
  useEffect(() => {
    if (isInvited && prefillEmail) {
      setEmail(prefillEmail)
      setStep("otp") // Go directly to OTP input
      // Do NOT call handleSendOTP - the invite email already has the code
    }
  }, [isInvited, prefillEmail])

  const getOtpType = () => (isInvited ? "sales_team_onboarding" : "login")

  const handleSendOTP = async (emailToSend: string) => {
    if (!emailToSend) return

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailToSend, type: getOtpType() }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(data.error || "Failed to send verification code")
        setIsLoading(false)
        return
      }

      const data = await response.json()

      if (data.isDemoLogin) {
        router.push(data.redirectUrl)
        return
      }

      setOtpSent(true)
      setStep("otp")
      setIsLoading(false)
    } catch (err) {
      setError("Failed to send verification code. Please try again.")
      setIsLoading(false)
    }
  }

  // Previously this was sending a NEW OTP which invalidated the original invitation OTP

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (step === "email") {
      await handleSendOTP(email)
    }
  }

  const handleOTPSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp, type: getOtpType() }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(data.error || "Invalid verification code")
        setIsLoading(false)
        return
      }

      const data = await response.json()
      sessionStorage.removeItem("isInvitedUser")
      router.push(redirectAfterLogin || data.redirectTo || "/dashboard")
    } catch (err) {
      setError("Failed to verify code. Please try again.")
      setIsLoading(false)
    }
  }

  return (
    <Card className="bg-white border border-gray-200 shadow-sm">
      <form onSubmit={step === "email" ? handleSubmit : handleOTPSubmit}>
        <CardContent className="space-y-4 pt-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isInvited && step === "otp" && (
            <Alert className="bg-blue-50 border-blue-200">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                <strong>Welcome to the team!</strong> Enter the verification code from your invitation email.
              </AlertDescription>
            </Alert>
          )}

          {step === "email" && (
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-900">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="pl-10 text-gray-900 placeholder:text-gray-400 bg-white border-gray-300"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <p className="text-xs text-gray-500">We will send you a verification code to sign in</p>
            </div>
          )}

          {step === "otp" && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-3 rounded-md">
                <div className="flex items-center gap-2 mb-1">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <p className="text-sm text-gray-700">
                    {isInvited ? (
                      <>
                        Enter the code sent to <strong>{email}</strong>
                      </>
                    ) : (
                      <>
                        Verification code sent to <strong>{email}</strong>
                      </>
                    )}
                  </p>
                </div>
                {!isInvited && (
                  <button
                    type="button"
                    onClick={() => {
                      setStep("email")
                      setOtp("")
                      setOtpSent(false)
                    }}
                    className="text-xs text-blue-600 hover:underline mt-1"
                    disabled={isLoading}
                  >
                    Use different email
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="otp" className="text-gray-900">
                  Verification Code
                </Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  className="text-center text-2xl tracking-widest font-mono"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  required
                  disabled={isLoading}
                  autoFocus
                />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500">Enter the 6-digit code from your email</p>
                  <button
                    type="button"
                    onClick={() => handleSendOTP(email)}
                    className="text-xs text-blue-600 hover:underline"
                    disabled={isLoading}
                  >
                    {isInvited ? "Send new code" : "Resend code"}
                  </button>
                </div>
              </div>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isLoading || (step === "otp" && otp.length < 6)}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {step === "email" ? "Sending code..." : "Verifying..."}
              </>
            ) : step === "email" ? (
              "Send verification code"
            ) : (
              "Verify & Sign In"
            )}
          </Button>
        </CardContent>
      </form>
      <CardFooter className="justify-center">
        <p className="text-sm text-gray-500">
          {"Don't have an account?"}{" "}
          <Link href={redirectAfterLogin ? `/signup?redirect=${encodeURIComponent(redirectAfterLogin)}` : "/signup"} className="text-blue-600 hover:underline">
            Sign up
          </Link>
        </p>
      </CardFooter>
    </Card>
  )
}

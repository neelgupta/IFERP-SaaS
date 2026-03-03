"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"

// Icons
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

const XCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
)

const AwardIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="8" r="6" strokeWidth="2" />
    <path strokeWidth="2" d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
)

const SearchIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="8" strokeWidth="2" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35" />
  </svg>
)

const ShieldCheckIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
    />
  </svg>
)

const RefreshIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
)

const AlertTriangleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
    />
  </svg>
)

const LockIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" strokeWidth={2} />
    <path strokeWidth={2} d="M7 11V7a5 5 0 0110 0v4" />
  </svg>
)

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
}

function sanitizeInput(input: string): string {
  // Remove any HTML tags
  let sanitized = input.replace(/<[^>]*>/g, "")
  // Remove potential SQL injection characters
  sanitized = sanitized.replace(/['";\\]/g, "")
  // Remove script injection attempts
  sanitized = sanitized.replace(/javascript:/gi, "")
  sanitized = sanitized.replace(/on\w+=/gi, "")
  // Only allow alphanumeric, dashes, and underscores (typical verification code format)
  sanitized = sanitized.replace(/[^a-zA-Z0-9\-_]/g, "")
  // Limit length to prevent buffer overflow attempts
  return sanitized.substring(0, 50).toUpperCase()
}

function generateCaptcha(): { question: string; answer: number } {
  const operations = ["+", "-", "×"]
  const operation = operations[Math.floor(Math.random() * operations.length)]
  let num1: number, num2: number, answer: number

  switch (operation) {
    case "+":
      num1 = Math.floor(Math.random() * 20) + 1
      num2 = Math.floor(Math.random() * 20) + 1
      answer = num1 + num2
      break
    case "-":
      num1 = Math.floor(Math.random() * 20) + 10
      num2 = Math.floor(Math.random() * num1)
      answer = num1 - num2
      break
    case "×":
      num1 = Math.floor(Math.random() * 10) + 1
      num2 = Math.floor(Math.random() * 10) + 1
      answer = num1 * num2
      break
    default:
      num1 = 5
      num2 = 3
      answer = 8
  }

  return { question: `${num1} ${operation} ${num2} = ?`, answer }
}

// Demo certificates database
const demoCertificates: Record<
  string,
  {
    id: string
    type: string
    title: string
    recipientName: string
    conferenceName: string
    paperTitle?: string
    issueDate: Date
    verificationCode: string
  }
> = {
  "TIS-2024-PART-001234": {
    id: "cert-1",
    type: "PARTICIPATION",
    title: "Certificate of Participation",
    recipientName: "Demo User",
    conferenceName: "IEEE International Conference on Blockchain (TIS 2024)",
    paperTitle: "Blockchain Technology in Supply Chain Management",
    issueDate: new Date("2024-03-15"),
    verificationCode: "TIS-2024-PART-001234",
  },
  "ICML-2025-PRES-7823": {
    id: "cert-2",
    type: "PRESENTATION",
    title: "Certificate of Presentation",
    recipientName: "Demo User",
    conferenceName: "International Conference on Machine Learning (ICML 2025)",
    paperTitle: "Machine Learning Approaches for Autonomous Systems",
    issueDate: new Date("2025-01-20"),
    verificationCode: "ICML-2025-PRES-7823",
  },
  "IEEE-BD-2024-PART-4521": {
    id: "cert-3",
    type: "PARTICIPATION",
    title: "Certificate of Participation",
    recipientName: "Demo User",
    conferenceName: "IEEE Big Data 2024",
    issueDate: new Date("2024-12-15"),
    verificationCode: "IEEE-BD-2024-PART-4521",
  },
  "NIPS-2024-BP-1234": {
    id: "cert-4",
    type: "BEST_PAPER",
    title: "Best Paper Award",
    recipientName: "Demo User",
    conferenceName: "Neural Information Processing Systems (NeurIPS 2024)",
    paperTitle: "Deep Neural Networks in Natural Language Processing",
    issueDate: new Date("2024-11-10"),
    verificationCode: "NIPS-2024-BP-1234",
  },
}

const typeLabels: Record<string, string> = {
  PARTICIPATION: "Certificate of Participation",
  PRESENTATION: "Certificate of Presentation",
  BEST_PAPER: "Best Paper Award",
  REVIEWER: "Reviewer Certificate",
}

interface VerificationResult {
  status: "valid" | "invalid"
  certificate?: (typeof demoCertificates)[string]
}

const MAX_ATTEMPTS = 5
const LOCKOUT_DURATION = 60000 // 1 minute in milliseconds

export function VerifyClient() {
  const searchParams = useSearchParams()
  const initialCode = searchParams.get("code") || ""

  const [code, setCode] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)

  const [captcha, setCaptcha] = useState<{ question: string; answer: number } | null>(null)
  const [captchaInput, setCaptchaInput] = useState("")
  const [captchaError, setCaptchaError] = useState("")
  const [captchaVerified, setCaptchaVerified] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState<number | null>(null)
  const [timeRemaining, setTimeRemaining] = useState(0)

  // Initialize captcha on mount
  useEffect(() => {
    setCaptcha(generateCaptcha())
  }, [])

  useEffect(() => {
    if (lockedUntil) {
      const interval = setInterval(() => {
        const remaining = Math.ceil((lockedUntil - Date.now()) / 1000)
        if (remaining <= 0) {
          setLockedUntil(null)
          setAttempts(0)
          setTimeRemaining(0)
          setCaptcha(generateCaptcha())
          setCaptchaVerified(false)
          setCaptchaInput("")
        } else {
          setTimeRemaining(remaining)
        }
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [lockedUntil])

  useEffect(() => {
    if (initialCode && captchaVerified) {
      const sanitizedCode = sanitizeInput(initialCode)
      setCode(sanitizedCode)
      if (demoCertificates[sanitizedCode]) {
        setResult({ status: "valid", certificate: demoCertificates[sanitizedCode] })
      } else {
        setResult({ status: "invalid" })
        handleFailedAttempt()
      }
    } else if (initialCode) {
      setCode(sanitizeInput(initialCode))
    }
  }, [initialCode, captchaVerified])

  const handleFailedAttempt = useCallback(() => {
    const newAttempts = attempts + 1
    setAttempts(newAttempts)
    if (newAttempts >= MAX_ATTEMPTS) {
      setLockedUntil(Date.now() + LOCKOUT_DURATION)
      setTimeRemaining(Math.ceil(LOCKOUT_DURATION / 1000))
    }
  }, [attempts])

  const handleCaptchaVerify = (e: React.FormEvent) => {
    e.preventDefault()
    if (!captcha) return

    const userAnswer = Number.parseInt(captchaInput, 10)
    if (userAnswer === captcha.answer) {
      setCaptchaVerified(true)
      setCaptchaError("")
    } else {
      setCaptchaError("Incorrect answer. Please try again.")
      setCaptcha(generateCaptcha())
      setCaptchaInput("")
      handleFailedAttempt()
    }
  }

  const refreshCaptcha = () => {
    setCaptcha(generateCaptcha())
    setCaptchaInput("")
    setCaptchaError("")
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !captchaVerified || lockedUntil) return

    const sanitizedCode = sanitizeInput(code)
    if (!sanitizedCode) {
      setResult({ status: "invalid" })
      return
    }

    setIsVerifying(true)
    setResult(null)

    // Simulate API call with slight random delay to prevent timing attacks
    const delay = 500 + Math.random() * 300
    await new Promise((resolve) => setTimeout(resolve, delay))

    const certificate = demoCertificates[sanitizedCode]
    if (certificate) {
      setResult({ status: "valid", certificate })
    } else {
      setResult({ status: "invalid" })
      handleFailedAttempt()
    }
    setIsVerifying(false)
  }

  const isLocked = lockedUntil !== null && Date.now() < lockedUntil

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <div className="flex-1 w-full max-w-2xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheckIcon className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">Certificate Verification</h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            Verify the authenticity of certificates online
          </p>
        </div>

        {isLocked && (
          <Alert variant="destructive" className="mb-6">
            <AlertTriangleIcon className="h-4 w-4" />
            <AlertDescription>
              Too many failed attempts. Please wait {timeRemaining} seconds before trying again.
            </AlertDescription>
          </Alert>
        )}

        {!captchaVerified && !isLocked && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <LockIcon className="h-5 w-5" />
                Security Verification
              </CardTitle>
              <CardDescription>Please complete the security check to verify you are human</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCaptchaVerify} className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-mono font-semibold">{captcha?.question || "Loading..."}</span>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={refreshCaptcha} className="shrink-0">
                    <RefreshIcon className="h-4 w-4" />
                  </Button>
                </div>
                <Input
                  type="number"
                  placeholder="Enter your answer"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  className="text-center font-mono text-lg"
                  disabled={isLocked}
                />
                {captchaError && <p className="text-sm text-destructive text-center">{captchaError}</p>}
                <Button type="submit" className="w-full" disabled={!captchaInput || isLocked}>
                  Verify
                </Button>
                {attempts > 0 && attempts < MAX_ATTEMPTS && (
                  <p className="text-xs text-muted-foreground text-center">
                    {MAX_ATTEMPTS - attempts} attempts remaining
                  </p>
                )}
              </form>
            </CardContent>
          </Card>
        )}

        {/* Search Form - only shown after CAPTCHA is verified */}
        {captchaVerified && !isLocked && (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <SearchIcon className="h-5 w-5" />
                    Enter Verification Code
                  </CardTitle>
                  <CardDescription>Enter the verification code found on the certificate</CardDescription>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-600">
                  <CheckCircleIcon className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleVerify} className="space-y-4">
                <Input
                  placeholder="e.g., TIS-2024-PART-001234"
                  value={code}
                  onChange={(e) => setCode(sanitizeInput(e.target.value))}
                  className="font-mono"
                  maxLength={50}
                />
                <Button type="submit" className="w-full" disabled={isVerifying || !code.trim()}>
                  {isVerifying ? "Verifying..." : "Verify Certificate"}
                </Button>
              </form>

              {/* Demo codes */}
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground mb-2">Demo codes to test:</p>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(demoCertificates)
                    .slice(0, 3)
                    .map((demoCode) => (
                      <Button
                        key={demoCode}
                        variant="outline"
                        size="sm"
                        className="font-mono text-xs bg-transparent"
                        onClick={() => setCode(demoCode)}
                      >
                        {demoCode}
                      </Button>
                    ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Result */}
        {isVerifying && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-muted-foreground">Verifying certificate...</p>
            </CardContent>
          </Card>
        )}

        {!isVerifying && result && captchaVerified && (
          <Card className={result.status === "valid" ? "border-green-500" : "border-destructive"}>
            <CardContent className="p-6">
              {result.status === "valid" && result.certificate ? (
                <div className="space-y-6">
                  {/* Success Header */}
                  <div className="flex flex-col items-center text-center">
                    <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                      <CheckCircleIcon className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-green-700">Certificate Verified</h3>
                    <p className="text-muted-foreground mt-1">This is an authentic certificate</p>
                  </div>

                  {/* Certificate Details */}
                  <div className="bg-muted/50 rounded-lg p-4 sm:p-6 space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <AwardIcon className="h-6 w-6 text-primary" />
                      <Badge variant="secondary">
                        {typeLabels[result.certificate.type] || result.certificate.type}
                      </Badge>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="text-muted-foreground">Certificate Title</span>
                        <span className="font-medium">{result.certificate.title}</span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="text-muted-foreground">Recipient</span>
                        <span className="font-medium">{result.certificate.recipientName}</span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="text-muted-foreground">Conference</span>
                        <span className="font-medium text-right">{result.certificate.conferenceName}</span>
                      </div>
                      {result.certificate.paperTitle && (
                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                          <span className="text-muted-foreground">Paper Title</span>
                          <span className="font-medium text-right max-w-[60%]">{result.certificate.paperTitle}</span>
                        </div>
                      )}
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="text-muted-foreground">Issue Date</span>
                        <span className="font-medium">{formatDate(result.certificate.issueDate)}</span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="text-muted-foreground">Verification Code</span>
                        <code className="font-mono text-xs bg-muted px-2 py-1 rounded w-fit">
                          {result.certificate.verificationCode}
                        </code>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                    <XCircleIcon className="h-8 w-8 text-destructive" />
                  </div>
                  <h3 className="text-lg font-semibold">Certificate Not Found</h3>
                  <p className="text-muted-foreground mt-2">
                    The verification code does not match any certificate in our system.
                  </p>
                  <p className="text-sm text-muted-foreground mt-4">
                    Please check the code and try again. If you believe this is an error, please contact support.
                  </p>
                  {attempts > 0 && attempts < MAX_ATTEMPTS && (
                    <p className="text-xs text-amber-600 mt-2">
                      {MAX_ATTEMPTS - attempts} attempts remaining before temporary lockout
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Security Info */}
        <div className="mt-8 p-4 bg-muted/50 rounded-lg">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">Security Information</p>
              <p>This page is protected against automated attacks with CAPTCHA verification and rate limiting.</p>
              <p>All inputs are sanitized to prevent injection attacks. Your verification is secure.</p>
            </div>
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-6 text-center text-sm text-muted-foreground">
          <p>Certificates are issued for conference participation, paper presentation, and awards.</p>
          <p className="mt-1">
            For any queries, contact{" "}
            <a href="mailto:support@iferp.org" className="text-primary hover:underline">
              support@iferp.org
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

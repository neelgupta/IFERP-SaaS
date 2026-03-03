"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Mail, FileText, CheckCircle, AlertCircle, User } from "lucide-react"
import Image from "next/image"

interface InvitationData {
  valid: boolean
  author: {
    firstName: string
    lastName: string
    email: string
    role: string
  }
  submission: {
    id: string
    title: string
  }
  alreadyAccepted: boolean
}

interface Branding {
  brandName: string
  logoUrl: string | null
  primaryColor: string
}

export default function CoAuthorInvitePage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [loading, setLoading] = useState(true)
  const [invitation, setInvitation] = useState<InvitationData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [branding, setBranding] = useState<Branding>({
    brandName: "IFERP",
    logoUrl: null,
    primaryColor: "#16a34a",
  })

  // OTP states
  const [otpSending, setOtpSending] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState("")
  const [otpVerifying, setOtpVerifying] = useState(false)

  // Basic auth states
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [userType, setUserType] = useState<string>("")
  const [basicAuthSubmitting, setBasicAuthSubmitting] = useState(false)

  useEffect(() => {
    async function fetchBranding() {
      try {
        const response = await fetch("/api/public/branding")
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.branding) {
            setBranding({
              brandName: data.branding.brandName || "IFERP",
              logoUrl: data.branding.logoUrl,
              primaryColor: data.branding.primaryColor || "#16a34a",
            })
          }
        }
      } catch (err) {
        console.error("Error fetching branding:", err)
      }
    }
    fetchBranding()
  }, [])

  useEffect(() => {
    async function verifyToken() {
      try {
        const response = await fetch(`/api/coauthor/verify/${token}`)
        const data = await response.json()

        if (!response.ok) {
          setError(data.error || "Invalid invitation link")
          return
        }

        setInvitation(data)
        setFirstName(data.author.firstName || "")
        setLastName(data.author.lastName || "")
      } catch (err) {
        setError("Failed to verify invitation")
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      verifyToken()
    }
  }, [token])

  const handleSendOtp = async (method: "email" | "whatsapp") => {
    if (!invitation) return

    setOtpSending(true)
    setError(null)

    try {
      const response = await fetch("/api/coauthor/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: invitation.author.email,
          method,
          invitationToken: token,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Failed to send OTP")
        return
      }

      setOtpSent(true)
    } catch (err) {
      setError("Failed to send OTP")
    } finally {
      setOtpSending(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!invitation || !otp) return

    setOtpVerifying(true)
    setError(null)

    try {
      const response = await fetch("/api/coauthor/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: invitation.author.email,
          otp,
          invitationToken: token,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Invalid OTP")
        return
      }

      // Store session token and redirect to dashboard
      localStorage.setItem("coauthor_session", data.sessionToken)
      router.push(`/coauthor/dashboard?submission=${invitation.submission.id}`)
    } catch (err) {
      setError("Failed to verify OTP")
    } finally {
      setOtpVerifying(false)
    }
  }

  const handleBasicAuth = async () => {
    if (!firstName || !lastName || !userType) {
      setError("Please fill in all fields")
      return
    }

    setBasicAuthSubmitting(true)
    setError(null)

    try {
      const response = await fetch("/api/coauthor/basic-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationToken: token,
          firstName,
          lastName,
          userType,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Authentication failed")
        return
      }

      // Store session token and redirect to dashboard
      localStorage.setItem("coauthor_session", data.sessionToken)
      router.push(`/coauthor/dashboard?submission=${data.author.submissionId}`)
    } catch (err) {
      setError("Authentication failed")
    } finally {
      setBasicAuthSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verifying invitation...</p>
        </div>
      </div>
    )
  }

  if (error && !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <h2 className="text-xl font-semibold">Invalid Invitation</h2>
              <p className="text-muted-foreground">{error}</p>
              <Button variant="outline" onClick={() => router.push("/")}>
                Go to Homepage
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (invitation?.alreadyAccepted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <CheckCircle className="h-12 w-12 text-green-600" />
              <h2 className="text-xl font-semibold">Already Verified</h2>
              <p className="text-muted-foreground">
                You have already accepted this invitation. Please log in to access your dashboard.
              </p>
              <Button onClick={() => router.push("/coauthor/dashboard")}>
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-lg space-y-6">
        {/* Logo */}
        <div className="flex justify-center">
          {branding.logoUrl ? (
            <Image
              src={branding.logoUrl || "/placeholder.svg"}
              alt={branding.brandName}
              width={200}
              height={48}
              className="h-12 w-auto object-contain"
            />
          ) : (
            <span className="font-bold tracking-tight text-2xl">{branding.brandName}</span>
          )}
        </div>

        {/* Paper Info */}
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <FileText className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-green-800 font-medium">You have been invited as a co-author</p>
                <p className="text-sm text-green-700 mt-1 font-semibold">{invitation?.submission.title}</p>
                <p className="text-xs text-green-600 mt-1">
                  Role: <span className="capitalize">{invitation?.author.role?.toLowerCase().replace("_", " ")}</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Authentication Card */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle>Verify Your Identity</CardTitle>
            <CardDescription>
              Please verify your identity to access the paper details and track its progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Tabs defaultValue="otp" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="otp">OTP Verification</TabsTrigger>
                <TabsTrigger value="basic">Basic Details</TabsTrigger>
              </TabsList>

              <TabsContent value="otp" className="space-y-4 mt-4">
                {!otpSent ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground text-center">
                      We will send a verification code to:
                    </p>
                    <div className="bg-muted p-3 rounded-lg text-center">
                      <p className="font-medium">{invitation?.author.email}</p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        onClick={() => handleSendOtp("email")}
                        disabled={otpSending}
                        className="w-full"
                      >
                        {otpSending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Mail className="h-4 w-4 mr-2" />
                        )}
                        Send OTP via Email
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground text-center">
                      Enter the 6-digit code sent to your email
                    </p>
                    <div className="space-y-2">
                      <Label htmlFor="otp">Verification Code</Label>
                      <Input
                        id="otp"
                        type="text"
                        placeholder="000000"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="text-center text-2xl tracking-widest"
                        maxLength={6}
                      />
                    </div>
                    <Button
                      onClick={handleVerifyOtp}
                      disabled={otp.length !== 6 || otpVerifying}
                      className="w-full"
                    >
                      {otpVerifying ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      Verify & Continue
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setOtpSent(false)}
                      className="w-full"
                    >
                      Resend Code
                    </Button>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="basic" className="space-y-4 mt-4">
                <p className="text-sm text-muted-foreground text-center">
                  If you cannot access OTP, provide your details to continue
                </p>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="John"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Doe"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="userType">I am a</Label>
                    <Select value={userType} onValueChange={setUserType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="STUDENT">Student</SelectItem>
                        <SelectItem value="PROFESSIONAL">Professional / Faculty</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={handleBasicAuth}
                    disabled={!firstName || !lastName || !userType || basicAuthSubmitting}
                    className="w-full"
                  >
                    {basicAuthSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <User className="h-4 w-4 mr-2" />
                    )}
                    Continue with Basic Details
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-xs text-center text-muted-foreground">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  )
}

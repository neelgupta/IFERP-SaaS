"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Logo } from "@/components/ui/logo"
import { CheckCircle, XCircle, AlertTriangle } from "lucide-react"

interface ReviewerInviteHandlerProps {
  invitation: {
    id: string
    email: string
    token: string
    message: string | null
  }
}

export function ReviewerInviteHandler({ invitation }: ReviewerInviteHandlerProps) {
  const router = useRouter()
  const [step, setStep] = useState<"respond" | "register" | "complete">("respond")
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState("")

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    password: "",
    confirmPassword: "",
    affiliation: "",
    expertise: "",
  })

  const handleAccept = async () => {
    setProcessing(true)
    setError("")

    try {
      // Check if user exists
      const response = await fetch(`/api/reviewer/invite/${invitation.token}/check`)
      const data = await response.json()

      if (data.userExists) {
        // User exists, just add reviewer role
        const acceptResponse = await fetch(`/api/reviewer/invite/${invitation.token}/accept`, {
          method: "POST",
        })

        if (acceptResponse.ok) {
          setStep("complete")
        } else {
          const errorData = await acceptResponse.json()
          setError(errorData.error || "Failed to accept invitation")
        }
      } else {
        // New user, show registration form
        setStep("register")
      }
    } catch (err) {
      setError("An error occurred")
    } finally {
      setProcessing(false)
    }
  }

  const handleDecline = async () => {
    if (!confirm("Are you sure you want to decline this invitation?")) {
      return
    }

    setProcessing(true)
    try {
      await fetch(`/api/reviewer/invite/${invitation.token}/decline`, {
        method: "POST",
      })
      router.push("/login?message=Invitation declined")
    } catch (err) {
      setError("Failed to decline invitation")
    } finally {
      setProcessing(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match")
      return
    }

    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters")
      return
    }

    setProcessing(true)
    try {
      const response = await fetch(`/api/reviewer/invite/${invitation.token}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          password: formData.password,
          affiliation: formData.affiliation,
          expertise: formData.expertise
            .split(",")
            .map((e) => e.trim())
            .filter(Boolean),
        }),
      })

      if (response.ok) {
        setStep("complete")
      } else {
        const data = await response.json()
        setError(data.error || "Registration failed")
      }
    } catch (err) {
      setError("An error occurred")
    } finally {
      setProcessing(false)
    }
  }

  if (step === "complete") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-16 w-16 text-green-600" />
            </div>
            <CardTitle>Welcome Aboard!</CardTitle>
            <CardDescription>You have successfully joined as a reviewer.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={() => router.push("/login")}>
              Sign In to Continue
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (step === "register") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Logo className="mx-auto mb-4" />
            <CardTitle>Complete Your Registration</CardTitle>
            <CardDescription>Create your account to start reviewing</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>First Name</Label>
                  <Input
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Email</Label>
                <Input value={invitation.email} disabled />
              </div>

              <div>
                <Label>Affiliation</Label>
                <Input
                  value={formData.affiliation}
                  onChange={(e) => setFormData({ ...formData, affiliation: e.target.value })}
                  placeholder="University or Organization"
                />
              </div>

              <div>
                <Label>Areas of Expertise</Label>
                <Input
                  value={formData.expertise}
                  onChange={(e) => setFormData({ ...formData, expertise: e.target.value })}
                  placeholder="e.g., Machine Learning, Data Science, NLP"
                />
                <p className="text-xs text-muted-foreground mt-1">Comma-separated list of your expertise areas</p>
              </div>

              <div>
                <Label>Password</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label>Confirm Password</Label>
                <Input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={processing}>
                {processing ? "Creating Account..." : "Create Account & Accept"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Logo className="mx-auto mb-4" />
          <CardTitle>Reviewer Invitation</CardTitle>
          <CardDescription>You've been invited to review papers for our conferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="text-center">
            <p className="text-muted-foreground">
              Invitation sent to: <strong>{invitation.email}</strong>
            </p>
          </div>

          {invitation.message && (
            <div className="p-4 rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground italic">"{invitation.message}"</p>
            </div>
          )}

          <div className="space-y-2">
            <Button className="w-full" onClick={handleAccept} disabled={processing}>
              <CheckCircle className="h-4 w-4 mr-2" />
              {processing ? "Processing..." : "Accept Invitation"}
            </Button>
            <Button variant="outline" className="w-full bg-transparent" onClick={handleDecline} disabled={processing}>
              <XCircle className="h-4 w-4 mr-2" />
              Decline
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

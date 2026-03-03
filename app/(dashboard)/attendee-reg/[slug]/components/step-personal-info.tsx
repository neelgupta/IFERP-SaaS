"use client"

import type React from "react"
import { useState } from "react"
import { ArrowRight, ArrowLeft, Mail, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { RegistrationFormData } from "../types"

interface StepPersonalInfoProps {
  formData: RegistrationFormData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
  isLoggedIn: boolean
  onLogin: (email: string) => void
  onSendOtp: (email: string) => Promise<{ exists: boolean }>
  isAuthLoading: boolean
}

export function StepPersonalInfo({
  formData,
  onUpdate,
  onNext,
  onBack,
  isLoggedIn,
  onLogin,
  onSendOtp,
  isAuthLoading,
}: StepPersonalInfoProps) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [authStep, setAuthStep] = useState<"form" | "otp">(isLoggedIn ? "form" : "form")
  const [otp, setOtp] = useState("")
  const [authError, setAuthError] = useState("")
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [emailChecked, setEmailChecked] = useState(isLoggedIn)

  const handleCheckEmail = async () => {
    if (!formData.email.trim()) {
      setErrors({ email: "Email is required" })
      return
    }
    setOtpSending(true)
    setAuthError("")
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email, type: "login" }),
      })
      const data = await res.json()
      if (res.ok) {
        setAuthStep("otp")
      } else {
        // User doesn't exist -- send signup OTP
        const signupRes = await fetch("/api/auth/send-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email, type: "signup" }),
        })
        if (signupRes.ok) {
          setAuthStep("otp")
        } else {
          setAuthError(data.error || "Failed to send verification code")
        }
      }
    } catch {
      setAuthError("Network error. Please try again.")
    } finally {
      setOtpSending(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (otp.length < 4) {
      setAuthError("Please enter the verification code")
      return
    }
    setOtpVerifying(true)
    setAuthError("")
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          otp,
          type: "login",
          name: formData.fullName || undefined,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setEmailChecked(true)
        setAuthStep("form")
        // Pre-fill from user data if available
        if (data.user) {
          onUpdate({
            fullName: data.user.name || formData.fullName,
            phone: data.user.phone || formData.phone,
            affiliation: data.user.affiliation || formData.affiliation,
            country: data.user.country || formData.country,
          })
        }
        onLogin(formData.email)
      } else {
        setAuthError(data.error || "Invalid verification code")
      }
    } catch {
      setAuthError("Network error. Please try again.")
    } finally {
      setOtpVerifying(false)
    }
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required"
    if (!formData.email.trim()) newErrors.email = "Email is required"
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleContinue = () => {
    if (!emailChecked) {
      handleCheckEmail()
      return
    }
    if (validate()) {
      if (formData.sameWhatsappAsPhone) {
        onUpdate({
          whatsappNumber: formData.phone,
          whatsappCountryCode: formData.phoneCountryCode,
        })
      }
      onNext()
    }
  }

  // OTP verification screen
  if (authStep === "otp") {
    return (
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-secondary">
            <Mail className="h-7 w-7 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Verify your email</h2>
          <p className="text-muted-foreground">
            {"We've sent a verification code to "}
            <span className="font-medium text-foreground">{formData.email}</span>
          </p>
        </div>

        {authError && (
          <Alert variant="destructive">
            <AlertDescription>{authError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="otp">Verification Code</Label>
            <Input
              id="otp"
              value={otp}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOtp(e.target.value)}
              placeholder="Enter the code from your email"
              className="text-center text-lg tracking-widest"
              maxLength={6}
            />
          </div>
          <Button
            onClick={handleVerifyOtp}
            className="w-full"
            disabled={otpVerifying}
          >
            {otpVerifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Verifying...
              </>
            ) : (
              "Verify & Continue"
            )}
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setAuthStep("form")
              setOtp("")
              setAuthError("")
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Change email
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Personal Information</h2>
        <p className="text-muted-foreground">Tell us about yourself</p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fullName">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fullName"
              value={formData.fullName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ fullName: e.target.value })}
              placeholder="Full name"
            />
            {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">
              Email ID <span className="text-destructive">*</span>
            </Label>
            <div className="flex gap-2">
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  onUpdate({ email: e.target.value })
                  if (emailChecked) setEmailChecked(false)
                }}
                placeholder="email@example.com"
                disabled={emailChecked}
                className="flex-1"
              />
              {emailChecked && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEmailChecked(false)}
                  className="flex-shrink-0"
                >
                  Change
                </Button>
              )}
            </div>
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            {!emailChecked && (
              <p className="text-xs text-muted-foreground">
                A verification code will be sent to confirm your email
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="phone">
              Phone Number <span className="text-destructive">*</span>
            </Label>
            <div className="flex gap-2">
              <select
                value={formData.phoneCountryCode}
                onChange={(e) => onUpdate({ phoneCountryCode: e.target.value })}
                className="flex h-10 w-24 items-center rounded-md border border-input bg-background px-2 text-sm"
                aria-label="Phone country code"
              >
                <option value="+91">IN +91</option>
                <option value="+1">US +1</option>
                <option value="+44">UK +44</option>
                <option value="+61">AU +61</option>
                <option value="+81">JP +81</option>
                <option value="+86">CN +86</option>
                <option value="+49">DE +49</option>
                <option value="+33">FR +33</option>
              </select>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ phone: e.target.value })}
                placeholder="Phone number"
                className="flex-1"
              />
            </div>
            {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="whatsapp">WhatsApp Number</Label>
            <div className="flex gap-2">
              <select
                value={formData.whatsappCountryCode}
                onChange={(e) => onUpdate({ whatsappCountryCode: e.target.value })}
                className="flex h-10 w-24 items-center rounded-md border border-input bg-background px-2 text-sm"
                disabled={formData.sameWhatsappAsPhone}
                aria-label="WhatsApp country code"
              >
                <option value="+91">IN +91</option>
                <option value="+1">US +1</option>
                <option value="+44">UK +44</option>
                <option value="+61">AU +61</option>
              </select>
              <Input
                id="whatsapp"
                value={formData.sameWhatsappAsPhone ? formData.phone : formData.whatsappNumber}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ whatsappNumber: e.target.value })}
                placeholder="WhatsApp number"
                disabled={formData.sameWhatsappAsPhone}
                className="flex-1"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={formData.sameWhatsappAsPhone}
                onChange={(e) =>
                  onUpdate({
                    sameWhatsappAsPhone: e.target.checked,
                    ...(e.target.checked
                      ? { whatsappNumber: formData.phone, whatsappCountryCode: formData.phoneCountryCode }
                      : {}),
                  })
                }
                className="rounded border-input"
              />
              Same as WhatsApp number
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="affiliation">Affiliation / Organization</Label>
            <Input
              id="affiliation"
              value={formData.affiliation}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ affiliation: e.target.value })}
              placeholder="University or company"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              value={formData.country}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ country: e.target.value })}
              placeholder="Country"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleContinue} disabled={otpSending}>
          {!emailChecked ? (
            otpSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Sending code...
              </>
            ) : (
              "Verify Email & Continue"
            )
          ) : (
            <>
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

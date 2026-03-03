"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Mail, CheckCircle, ArrowRight } from "lucide-react"
import { toast } from "sonner"

interface ChangeEmailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentEmail: string
  onSuccess: (newEmail: string) => void
}

type Step = "enter-email" | "verify-old" | "verify-new" | "success"

export function ChangeEmailDialog({
  open,
  onOpenChange,
  currentEmail,
  onSuccess,
}: ChangeEmailDialogProps) {
  const [step, setStep] = useState<Step>("enter-email")
  const [newEmail, setNewEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const resetState = () => {
    setStep("enter-email")
    setNewEmail("")
    setOtp("")
    setError("")
    setIsLoading(false)
  }

  const handleClose = () => {
    resetState()
    onOpenChange(false)
  }

  const handleInitiate = async () => {
    if (!newEmail) {
      setError("Please enter a new email address")
      return
    }

    if (newEmail.toLowerCase() === currentEmail.toLowerCase()) {
      setError("New email must be different from current email")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/user/change-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "initiate", newEmail }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Failed to initiate email change")
        return
      }

      setStep("verify-old")
      setOtp("")
      toast.success("Verification code sent to your current email")
    } catch (err) {
      setError("Failed to send verification code")
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyOld = async () => {
    if (!otp || otp.length !== 6) {
      setError("Please enter the 6-digit code")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/user/change-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-old", otp, newEmail }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Invalid verification code")
        return
      }

      setStep("verify-new")
      setOtp("")
      toast.success("Verification code sent to your new email")
    } catch (err) {
      setError("Failed to verify code")
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyNew = async () => {
    if (!otp || otp.length !== 6) {
      setError("Please enter the 6-digit code")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/user/change-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify-new", otp, newEmail }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Invalid verification code")
        return
      }

      setStep("success")
      toast.success("Email changed successfully!")
      onSuccess(newEmail)
    } catch (err) {
      setError("Failed to change email")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {step === "success" ? "Email Changed!" : "Change Email Address"}
          </DialogTitle>
          <DialogDescription>
            {step === "enter-email" && "Enter your new email address. You'll need to verify both your current and new email."}
            {step === "verify-old" && `Enter the 6-digit code sent to ${currentEmail}`}
            {step === "verify-new" && `Enter the 6-digit code sent to ${newEmail}`}
            {step === "success" && "Your email has been successfully updated."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Step indicators */}
          {step !== "success" && (
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className={`flex items-center gap-1 text-xs ${step === "enter-email" ? "text-primary font-medium" : "text-muted-foreground"}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "enter-email" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  1
                </div>
                <span className="hidden sm:inline">New Email</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <div className={`flex items-center gap-1 text-xs ${step === "verify-old" ? "text-primary font-medium" : "text-muted-foreground"}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "verify-old" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  2
                </div>
                <span className="hidden sm:inline">Verify Current</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <div className={`flex items-center gap-1 text-xs ${step === "verify-new" ? "text-primary font-medium" : "text-muted-foreground"}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "verify-new" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                  3
                </div>
                <span className="hidden sm:inline">Verify New</span>
              </div>
            </div>
          )}

          {step === "enter-email" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Current Email</Label>
                <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{currentEmail}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-email">New Email Address</Label>
                <Input
                  id="new-email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => {
                    setNewEmail(e.target.value)
                    setError("")
                  }}
                  placeholder="Enter your new email"
                  disabled={isLoading}
                />
              </div>
            </div>
          )}

          {(step === "verify-old" || step === "verify-new") && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">Verification Code</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "")
                    setOtp(value)
                    setError("")
                  }}
                  placeholder="Enter 6-digit code"
                  disabled={isLoading}
                  className="text-center text-lg tracking-widest"
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Code expires in 10 minutes. Check your spam folder if you don't see it.
              </p>
            </div>
          )}

          {step === "success" && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <div className="text-center">
                <p className="font-medium">Your email has been changed to:</p>
                <p className="text-primary">{newEmail}</p>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive text-center">{error}</p>
          )}
        </div>

        <DialogFooter>
          {step === "enter-email" && (
            <>
              <Button variant="outline" onClick={handleClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button onClick={handleInitiate} disabled={isLoading || !newEmail}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </>
          )}

          {step === "verify-old" && (
            <>
              <Button variant="outline" onClick={() => setStep("enter-email")} disabled={isLoading}>
                Back
              </Button>
              <Button onClick={handleVerifyOld} disabled={isLoading || otp.length !== 6}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify & Continue"
                )}
              </Button>
            </>
          )}

          {step === "verify-new" && (
            <>
              <Button variant="outline" onClick={() => setStep("verify-old")} disabled={isLoading}>
                Back
              </Button>
              <Button onClick={handleVerifyNew} disabled={isLoading || otp.length !== 6}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Changing...
                  </>
                ) : (
                  "Change Email"
                )}
              </Button>
            </>
          )}

          {step === "success" && (
            <Button onClick={handleClose} className="w-full">
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

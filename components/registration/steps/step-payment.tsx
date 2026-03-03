"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ArrowLeft, CreditCard, Lock, Loader2, Mail, MessageCircle, ExternalLink } from "lucide-react"
import type { RegistrationFormData, ConferenceData } from "../types"

interface StepPaymentProps {
  formData: RegistrationFormData
  conference: ConferenceData
  selectedCategory: import("../types").RegistrationCategory | null
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onComplete: () => void
  onBack: () => void
}

export function StepPayment({ formData, conference, selectedCategory, onUpdate, onComplete, onBack }: StepPaymentProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPayPalFallback, setShowPayPalFallback] = useState(false)
  const [paypalLink, setPaypalLink] = useState<string | null>(null)
  const [paypalLoading, setPaypalLoading] = useState(false)
  const [registrationId, setRegistrationId] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  
  const isUSD = formData.selectedCurrency === "USD"

  const currency = formData.selectedCurrency === "USD" ? "USD" : "INR"

  const formatPrice = (amount: number): string => {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const handlePayment = async () => {
    setIsSubmitting(true)
    setError(null)

    try {
      // Step 1: Create registration record
      const regRes = await fetch("/api/payments/create-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conferenceId: conference.id,
          organizationId: conference.organizationId,
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          country: formData.country,
          affiliation: formData.affiliation,
          participationMode: formData.participationMode,
          categoryId: formData.categoryId,
          categoryName: formData.categoryName,
          pricingTier: formData.pricingTier,
          totalAmount: formData.totalAmount,
          currency,
          groupSize: formData.groupSize,
          participants: formData.coParticipants,
          paymentMethod: "ccavenue",
        }),
      })

      if (!regRes.ok) {
        const data = await regRes.json()
        throw new Error(data.error || "Failed to create registration")
      }

      const regData = await regRes.json()
      setRegistrationId(regData.registrationId)

      // Step 2: Initiate CCAvenue payment
      const payRes = await fetch("/api/payments/ccavenue/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationId: regData.registrationId,
          orderId: regData.orderId,
          amount: formData.totalAmount,
          currency,
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          country: formData.country,
          conferenceId: conference.id,
          organizationId: conference.organizationId,
          slug: regData.slug,
        }),
      })

      if (!payRes.ok) {
        const data = await payRes.json()
        // If gateway not configured, fall back to demo flow
        if (data.error?.includes("not fully configured") || data.error?.includes("No active")) {
          onUpdate({ paymentMethod: "ccavenue" })
          onComplete()
          return
        }
        throw new Error(data.error || "Failed to initiate payment")
      }

      const payData = await payRes.json()

      // Step 3: Redirect to CCAvenue via hidden form POST
      if (payData.ccavenueUrl && payData.encRequest && payData.accessCode) {
        const form = formRef.current
        if (form) {
          form.action = payData.ccavenueUrl
          const encInput = form.querySelector('input[name="encRequest"]') as HTMLInputElement
          const accInput = form.querySelector('input[name="access_code"]') as HTMLInputElement
          if (encInput) encInput.value = payData.encRequest
          if (accInput) accInput.value = payData.accessCode
          form.submit()
          return
        }
      }

      // Fallback: demo mode
      onUpdate({ paymentMethod: "ccavenue" })
      onComplete()
    } catch (err) {
      console.error("Payment error:", err)
      setError(err instanceof Error ? err.message : "Payment failed")
      setShowPayPalFallback(true)
      setIsSubmitting(false)
    }
  }

  const handlePayPalFallback = async () => {
    setPaypalLoading(true)
    setError(null)
    try {
      // If registration wasn't created yet (Step 1 failed), create it now
      let regId = registrationId
      if (!regId) {
        const regRes = await fetch("/api/payments/create-registration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conferenceId: conference.id,
            organizationId: conference.organizationId,
            fullName: formData.fullName,
            email: formData.email,
            phone: formData.phone,
            country: formData.country,
            affiliation: formData.affiliation,
            participationMode: formData.participationMode,
            categoryId: formData.categoryId,
            categoryName: formData.categoryName,
            pricingTier: formData.pricingTier,
            totalAmount: formData.totalAmount,
            currency,
            groupSize: formData.groupSize,
            participants: formData.coParticipants,
            paymentMethod: "paypal",
          }),
        })
        if (!regRes.ok) {
          const data = await regRes.json()
          throw new Error(data.error || "Failed to create registration")
        }
        const regData = await regRes.json()
        regId = regData.registrationId
        setRegistrationId(regId)
      }

      const res = await fetch("/api/payments/paypal/create-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationId: regId,
          amount: formData.totalAmount,
          currency,
          fullName: formData.fullName,
          email: formData.email,
          description: `Registration for ${conference.name} - ${formData.categoryName}`,
          conferenceId: conference.id,
          organizationId: conference.organizationId,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        if (data.error?.includes("not configured")) {
          onUpdate({ paymentMethod: "paypal" })
          onComplete()
          return
        }
        throw new Error(data.error || "Failed to create PayPal link")
      }
      const data = await res.json()
      setPaypalLink(data.approvalUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : "PayPal link creation failed")
    } finally {
      setPaypalLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3 justify-center">
        <CreditCard className="h-6 w-6" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Complete Payment</h1>
          <p className="text-muted-foreground">Review your registration and proceed to payment</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto grid md:grid-cols-[1fr,320px] gap-6">
        {/* Payment Method - CCAvenue auto-selected */}
        <div className="space-y-4">
          <h3 className="font-medium">Payment Method</h3>

          <div className="w-full flex items-center gap-4 p-4 rounded-lg border-2 border-primary bg-primary/5">
            <div className="p-2 rounded-lg bg-primary/10">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="font-medium">CCAvenue</div>
              <div className="text-sm text-muted-foreground">
                {currency === "INR"
                  ? "Cards, UPI, Net Banking (India)"
                  : "International Cards, PayPal"}
              </div>
            </div>
            <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
              <svg
                className="w-3 h-3 text-primary-foreground"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>

          <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground">
            {currency === "INR" ? (
              <p>
                You will be redirected to CCAvenue to complete your payment using Credit/Debit
                Cards, UPI, Net Banking, or Wallets.
              </p>
            ) : (
              <p>
                You will be redirected to CCAvenue to complete your international payment using
                Credit/Debit Cards or PayPal.
              </p>
            )}
          </div>

          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
              {error}
            </div>
          )}

          {/* PayPal Fallback - shown when CCAvenue fails */}
          {showPayPalFallback && (
            <div className="border-2 border-blue-200 bg-blue-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 rounded-lg">
                  <svg className="h-5 w-5 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-blue-900">Pay with PayPal instead</h4>
                  <p className="text-xs text-blue-700">CCAvenue payment had an issue. Use PayPal as an alternative.</p>
                </div>
              </div>

              {!paypalLink ? (
                <Button
                  onClick={handlePayPalFallback}
                  disabled={paypalLoading}
                  variant="outline"
                  className="w-full border-blue-300 text-blue-700 hover:bg-blue-100"
                >
                  {paypalLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating PayPal link...
                    </>
                  ) : (
                    "Generate PayPal Payment Link"
                  )}
                </Button>
              ) : (
                <div className="space-y-2">
                  <a
                    href={paypalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full p-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Pay {formatPrice(formData.totalAmount)} via PayPal
                  </a>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => {
                        window.open(`mailto:${formData.email}?subject=Payment Link&body=Complete your payment here: ${paypalLink}`)
                      }}
                    >
                      <Mail className="h-3 w-3 mr-1" />
                      Send via Email
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => {
                        const msg = encodeURIComponent(`Complete your payment for ${conference.name}: ${paypalLink}`)
                        window.open(`https://wa.me/${formData.phone}?text=${msg}`)
                      }}
                    >
                      <MessageCircle className="h-3 w-3 mr-1" />
                      Send via WhatsApp
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <Button
            onClick={handlePayment}
            disabled={isSubmitting}
            className="w-full"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 mr-2" />
                Pay {formatPrice(formData.totalAmount)} via CCAvenue
              </>
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
            <Lock className="h-3 w-3" />
            Secured with 256-bit SSL encryption
          </p>
        </div>

        {/* Registration Summary */}
        <div className="border rounded-lg p-4 h-fit">
          <h3 className="font-semibold mb-4">Registration Summary</h3>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Participant</span>
              <span className="font-medium">{formData.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium truncate max-w-[150px]" title={formData.email}>
                {formData.email}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mode</span>
              <span className="font-medium">
                {formData.participationMode === "in_person" ? "In-Person" : "Virtual"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Category</span>
              <span className="font-medium capitalize">
                {formData.categoryName || selectedCategory?.name || "---"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pricing Tier</span>
              <span className="font-medium capitalize">
                {formData.pricingTier?.replace(/_/g, " ")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Currency</span>
              <span className="font-medium">{currency}</span>
            </div>
            {formData.groupSize > 1 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Participants</span>
                <span className="font-medium">{formData.groupSize}</span>
              </div>
            )}

            <div className="border-t pt-3 mt-3">
              <div className="flex justify-between items-baseline">
                <span className="text-muted-foreground">Total</span>
                <span className="text-xl font-bold">{formatPrice(formData.totalAmount)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {formData.pricingTier?.replace(/_/g, " ")} pricing applied
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-start pt-4 max-w-4xl mx-auto">
        <Button variant="outline" onClick={onBack} disabled={isSubmitting}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>

      {/* Hidden form for CCAvenue POST redirect */}
      <form ref={formRef} method="POST" className="hidden">
        <input type="hidden" name="encRequest" value="" />
        <input type="hidden" name="access_code" value="" />
      </form>
    </div>
  )
}

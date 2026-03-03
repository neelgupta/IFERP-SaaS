"use client"

import { useState } from "react"
import { ArrowLeft, Globe, CreditCard, Lock, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { RegistrationFormData, RegistrationCategory, ConferenceData } from "../types"

interface StepPaymentProps {
  formData: RegistrationFormData
  conference: ConferenceData
  selectedCategory: RegistrationCategory | null
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onBack: () => void
  onComplete: () => void
}

export function StepPayment({
  formData,
  conference,
  selectedCategory,
  onUpdate,
  onBack,
  onComplete,
}: StepPaymentProps) {
  const [isProcessing, setIsProcessing] = useState(false)

  const getPriceForTier = (): number => {
    if (!selectedCategory) return 0
    switch (formData.pricingTier) {
      case "early_bird":
        return selectedCategory.earlyBirdPrice ?? selectedCategory.price
      case "on_spot":
        return selectedCategory.onSpotPrice ?? selectedCategory.price
      default:
        return selectedCategory.standardPrice ?? selectedCategory.price
    }
  }

  const unitPrice = getPriceForTier()
  const totalAmount = unitPrice * formData.groupSize
  const currency = selectedCategory?.currency || conference.currency || "INR"
  const currencySymbol = currency === "INR" ? "\u20B9" : currency === "USD" ? "$" : currency

  const paymentMethods = [
    {
      id: "paypal" as const,
      name: "PayPal",
      description: "International payments",
      icon: Globe,
    },
    {
      id: "ccavenue" as const,
      name: "CCAvenue",
      description: "Cards, UPI, Net Banking",
      icon: CreditCard,
    },
  ]

  const handlePay = async () => {
    if (!formData.paymentMethod) return
    setIsProcessing(true)
    onComplete()
  }

  return (
    <div className="flex flex-col items-center gap-8 py-4 lg:flex-row lg:items-start">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-foreground/5">
            <CreditCard className="h-5 w-5 text-foreground" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">Complete Payment</h2>
            <p className="text-sm text-muted-foreground">
              Review your registration and proceed to payment
            </p>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="mb-3 text-sm font-medium text-foreground">Select Payment Method</h3>
          <div className="flex flex-col gap-3">
            {paymentMethods.map((method) => {
              const Icon = method.icon
              const isSelected = formData.paymentMethod === method.id
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => onUpdate({ paymentMethod: method.id })}
                  className={`relative flex items-center gap-4 rounded-xl border-2 p-4 text-left transition-all ${
                    isSelected
                      ? "border-foreground bg-foreground/5"
                      : "border-border bg-background hover:border-foreground/30"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      isSelected
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{method.name}</p>
                    <p className="text-sm text-muted-foreground">{method.description}</p>
                  </div>
                  {isSelected && (
                    <CheckCircle2 className="absolute right-4 top-4 h-5 w-5 text-foreground" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {formData.paymentMethod === "paypal" && (
          <div className="mb-6 rounded-lg border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              You will be redirected to PayPal to complete your payment securely. Ideal for
              international participants.
            </p>
          </div>
        )}
        {formData.paymentMethod === "ccavenue" && (
          <div className="mb-6 rounded-lg border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              Pay securely using credit/debit cards, UPI, net banking, or wallets via CCAvenue.
              Recommended for Indian participants.
            </p>
          </div>
        )}

        <Button
          onClick={handlePay}
          disabled={isProcessing || !formData.paymentMethod}
          className="w-full rounded-xl py-6 text-base font-semibold"
        >
          <Lock className="mr-2 h-4 w-4" />
          {isProcessing
            ? "Processing..."
            : `Pay ${currencySymbol}${totalAmount.toLocaleString()} via ${formData.paymentMethod === "paypal" ? "PayPal" : formData.paymentMethod === "ccavenue" ? "CCAvenue" : "..."}`}
        </Button>

        <p className="mt-3 text-center text-xs text-muted-foreground">
          Secured with 256-bit SSL encryption
        </p>

        <div className="mt-6 flex items-center">
          <Button variant="outline" onClick={onBack} className="bg-transparent">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </div>

      <Card className="w-full max-w-sm lg:sticky lg:top-8">
        <CardContent className="p-6">
          <h3 className="mb-4 text-lg font-semibold text-foreground">Registration Summary</h3>
          <div className="space-y-3">
            <SummaryRow label="Participant" value={formData.fullName || "-"} />
            <SummaryRow
              label="Email"
              value={
                formData.email
                  ? formData.email.length > 20
                    ? `${formData.email.substring(0, 18)}...`
                    : formData.email
                  : "-"
              }
            />
            <SummaryRow
              label="Mode"
              value={formData.participationMode === "in_person" ? "In-Person" : "Virtual"}
            />
            <SummaryRow
              label="Participation"
              value={
                formData.presentationType === "listener"
                  ? "Listener / Audience"
                  : formData.presentationType === "speaker"
                    ? "Plenary Speaker"
                    : "-"
              }
            />
            <SummaryRow
              label="Category"
              value={
                selectedCategory
                  ? `${formData.groupSize > 1 ? "Group " : ""}${selectedCategory.name}`
                  : "-"
              }
            />
            <SummaryRow
              label="Pricing Tier"
              value={
                formData.pricingTier === "early_bird"
                  ? "Early Bird"
                  : formData.pricingTier === "on_spot"
                    ? "On-Spot"
                    : "Standard"
              }
            />
            {formData.groupSize > 1 && (
              <SummaryRow label="Group Size" value={`${formData.groupSize} participants`} />
            )}

            <div className="border-t border-border pt-3">
              {formData.groupSize > 1 && (
                <p className="mb-1 text-xs text-muted-foreground">
                  {currencySymbol}
                  {unitPrice.toLocaleString()} x {formData.groupSize} participants
                </p>
              )}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Total</span>
                <span className="text-2xl font-bold text-foreground">
                  {currencySymbol}
                  {totalAmount.toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-right text-xs text-muted-foreground">
                {formData.pricingTier === "early_bird"
                  ? "Early Bird pricing applied"
                  : formData.pricingTier === "on_spot"
                    ? "On-Spot pricing applied"
                    : "Standard pricing applied"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  )
}

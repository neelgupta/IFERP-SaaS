"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { StepLanding } from "./components/step-landing"
import { StepPersonalInfo } from "./components/step-personal-info"
import { StepParticipation } from "./components/step-participation"
import { StepPresentation } from "./components/step-presentation"
import { StepCategory } from "./components/step-category"
import { StepParticipants } from "./components/step-participants"
import { StepPayment } from "./components/step-payment"
import { StepSidebar } from "./components/step-sidebar"
import type {
  ConferenceData,
  RegistrationCategory,
  RegistrationFormData,
  RegistrationStep,
} from "./types"
import { STEP_ORDER } from "./types"

const INITIAL_FORM_DATA: RegistrationFormData = {
  fullName: "",
  email: "",
  phone: "",
  phoneCountryCode: "+91",
  whatsappNumber: "",
  whatsappCountryCode: "+91",
  sameWhatsappAsPhone: false,
  affiliation: "",
  country: "",
  participationMode: "",
  presentationType: "",
  categoryId: "",
  pricingTier: "standard",
  groupSize: 1,
  participants: [],
  paymentMethod: "",
  referralSource: "",
  utmSource: "",
  utmMedium: "",
  utmCampaign: "",
}

export default function RegistrationPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const resolvedParams = React.use(params)
  const slug = resolvedParams.slug
  const searchParams = useSearchParams()

  const [currentStep, setCurrentStep] = useState<RegistrationStep>("landing")
  const [formData, setFormData] = useState<RegistrationFormData>({
    ...INITIAL_FORM_DATA,
    referralSource: searchParams.get("ref") || "",
    utmSource: searchParams.get("utm_source") || "",
    utmMedium: searchParams.get("utm_medium") || "",
    utmCampaign: searchParams.get("utm_campaign") || "",
  })
  const [conference, setConference] = useState<ConferenceData | null>(null)
  const [categories, setCategories] = useState<RegistrationCategory[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isAuthLoading, setIsAuthLoading] = useState(false)

  useEffect(() => {
    const fetchConference = async () => {
      try {
        const res = await fetch(`/api/public/conferences/${slug}`)
        if (!res.ok) throw new Error("Conference not found")
        const data = await res.json()
        setConference(data.conference)
        setCategories(data.categories || [])

        if (data.conference?.currentTier) {
          setFormData((prev) => ({
            ...prev,
            pricingTier: data.conference.currentTier,
          }))
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load conference")
      } finally {
        setIsLoading(false)
      }
    }
    fetchConference()
  }, [slug])

  const handleLogin = useCallback((email: string) => {
    setIsLoggedIn(true)
  }, [])

  const handleSendOtp = useCallback(async (email: string): Promise<{ exists: boolean }> => {
    setIsAuthLoading(true)
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, type: "login" }),
      })
      if (res.ok) {
        return { exists: true }
      }
      return { exists: false }
    } catch {
      return { exists: false }
    } finally {
      setIsAuthLoading(false)
    }
  }, [])

  const updateFormData = useCallback((data: Partial<RegistrationFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }))
  }, [])

  const goToStep = useCallback((step: RegistrationStep) => {
    setCurrentStep(step)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  const goNext = useCallback(() => {
    const currentIndex = STEP_ORDER.indexOf(currentStep)
    if (currentIndex < STEP_ORDER.length - 1) {
      goToStep(STEP_ORDER[currentIndex + 1])
    }
  }, [currentStep, goToStep])

  const goBack = useCallback(() => {
    const currentIndex = STEP_ORDER.indexOf(currentStep)
    if (currentIndex > 0) {
      goToStep(STEP_ORDER[currentIndex - 1])
    }
  }, [currentStep, goToStep])

  const selectedCategory = categories.find((c) => c.id === formData.categoryId) || null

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

  const totalAmount = getPriceForTier() * formData.groupSize

  const handlePaymentComplete = async () => {
    // TODO: Phase 2.5 - Wire to actual payment gateway
    // For now, create the registration record
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conferenceId: conference?.id,
          organizationId: conference?.organizationId,
          slug,
          formData,
          totalAmount,
          currency: selectedCategory?.currency || conference?.currency || "INR",
        }),
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || "Registration failed")
      }

      const result = await res.json()
      // Redirect to payment gateway
      if (result.paymentUrl) {
        window.location.href = result.paymentUrl
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed")
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading conference details...</p>
        </div>
      </div>
    )
  }

  if (error || !conference) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="max-w-md text-center space-y-4">
          <h2 className="text-xl font-bold text-foreground">Conference Not Found</h2>
          <p className="text-muted-foreground">
            {error || "The conference you are looking for does not exist or registration is closed."}
          </p>
        </div>
      </div>
    )
  }

  // Landing page is full-screen without sidebar
  if (currentStep === "landing") {
    return <StepLanding conference={conference} onBegin={() => goToStep("personal_info")} />
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - hidden on mobile */}
      <div className="hidden lg:block">
        <StepSidebar
          currentStep={currentStep}
          formData={formData}
          selectedCategory={selectedCategory}
          totalAmount={totalAmount}
          currency={selectedCategory?.currency || conference.currency || "INR"}
          currentTier={formData.pricingTier || conference.currentTier || "standard"}
        />
      </div>

      {/* Header for mobile */}
      <div className="flex flex-1 flex-col">
        <header className="border-b border-border bg-background px-6 py-4">
          <h1 className="text-lg font-bold text-foreground">{conference.name}</h1>
          <p className="text-sm text-muted-foreground">
            {conference.shortDescription || conference.description}
          </p>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
          {currentStep === "personal_info" && (
            <StepPersonalInfo
              formData={formData}
              onUpdate={updateFormData}
              onNext={goNext}
              onBack={goBack}
              isLoggedIn={isLoggedIn}
              onLogin={handleLogin}
              onSendOtp={handleSendOtp}
              isAuthLoading={isAuthLoading}
            />
          )}
          {currentStep === "participation" && (
            <StepParticipation
              formData={formData}
              conference={conference}
              onUpdate={updateFormData}
              onNext={goNext}
              onBack={goBack}
            />
          )}
          {currentStep === "presentation" && (
            <StepPresentation
              formData={formData}
              onUpdate={updateFormData}
              onNext={goNext}
              onBack={goBack}
              conferenceSlug={slug}
            />
          )}
          {currentStep === "category" && (
            <StepCategory
              formData={formData}
              conference={conference}
              categories={categories}
              onUpdate={updateFormData}
              onNext={goNext}
              onBack={goBack}
            />
          )}
          {currentStep === "participants" && (
            <StepParticipants
              formData={formData}
              onUpdate={updateFormData}
              onNext={goNext}
              onBack={goBack}
            />
          )}
          {currentStep === "payment" && (
            <StepPayment
              formData={formData}
              conference={conference}
              selectedCategory={selectedCategory}
              onUpdate={updateFormData}
              onBack={goBack}
              onComplete={handlePaymentComplete}
            />
          )}
        </main>
      </div>
    </div>
  )
}

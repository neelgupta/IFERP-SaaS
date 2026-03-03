"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import useSWR from "swr"
import { StepParticipation } from "./steps/step-participation"
import { StepCategory } from "./steps/step-category"
import { StepParticipants } from "./steps/step-participants"
import { StepPayment } from "./steps/step-payment"
import { StepSidebar } from "./steps/step-sidebar"
import { RegistrationSuccess } from "./steps/registration-success"
import {
  type ConferenceData,
  type RegistrationCategory,
  type RegistrationFormData,
  type RegistrationStep,
  STEP_ORDER,
  INITIAL_FORM_DATA,
} from "./types"

interface RegistrationWizardProps {
  slug: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function RegistrationWizard({ slug }: RegistrationWizardProps) {
  const router = useRouter()
  // Start directly at participation step (personal info removed)
  const [currentStep, setCurrentStep] = useState<RegistrationStep>("participation")
  const [formData, setFormData] = useState<RegistrationFormData>(INITIAL_FORM_DATA)
  const [isProfileLoaded, setIsProfileLoaded] = useState(false)
  const [registrationComplete, setRegistrationComplete] = useState(false)
  const [registrationId, setRegistrationId] = useState<string>("")

  // Fetch conference data - using same API as abstract flow
  const { data: confData, error: confError, isLoading: isLoadingConf } = useSWR<{
    conference: ConferenceData
    categories: RegistrationCategory[]
    exchangeRate: number
  }>(`/api/conferences/by-slug/${slug}`, fetcher)

  const conference = confData?.conference
  const categories = confData?.categories || []
  const exchangeRate = confData?.exchangeRate || 83.0

  // Fetch user profile for prefilling
  const { data: profileData, isLoading: isLoadingProfile } = useSWR<{
    user: {
      firstName: string
      lastName: string
      email: string
      phone: string
      phoneCountryCode: string
      whatsappNumber: string
      whatsappCountryCode: string
      sameWhatsappAsPhone: boolean
      country: string
      affiliation: string
    }
  }>("/api/user/profile", fetcher)

  // Prefill form data from user profile when loaded
  useEffect(() => {
    if (profileData?.user && !isProfileLoaded) {
      const user = profileData.user
      const countryCode = user.phoneCountryCode || "+91"
      
      // Determine default currency based on country code
      const defaultCurrency = countryCode === "+91" ? "INR" : "USD"
      
      const prefillData = {
        fullName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        email: user.email || "",
        phone: user.phone || "",
        phoneCountryCode: countryCode,
        whatsappNumber: user.whatsappNumber || user.phone || "",
        whatsappCountryCode: user.whatsappCountryCode || countryCode,
        sameWhatsappAsPhone: user.sameWhatsappAsPhone ?? !user.whatsappNumber,
        country: user.country || "",
        affiliation: user.affiliation || "",
        selectedCurrency: defaultCurrency,
      }
      updateFormData(prefillData)
      setIsProfileLoaded(true)
    }
  }, [profileData, isProfileLoaded])

  // Calculate pricing
  const selectedCategory = categories.find((c) => c.id === formData.categoryId) || null
  const getPriceForTier = (): number => {
    if (!selectedCategory) return 0
    const isVirtual = formData.participationMode === "virtual"
    let priceINR = 0
    switch (formData.pricingTier) {
      case "early_bird":
        priceINR = (isVirtual ? selectedCategory.earlyBirdPriceVirtual : selectedCategory.earlyBirdPriceInPerson) ?? 0
        break
      case "on_spot":
        priceINR = (isVirtual ? selectedCategory.onSpotPriceVirtual : selectedCategory.onSpotPriceInPerson) ?? 0
        break
      default:
        priceINR = (isVirtual ? selectedCategory.standardPriceVirtual : selectedCategory.standardPriceInPerson) ?? 0
        break
    }
    // Convert to selected currency
    if (formData.selectedCurrency === "USD") {
      return Math.round(priceINR / exchangeRate)
    }
    return priceINR
  }
  // Use formData.totalAmount if set (from StepCategory), otherwise calculate
  const totalAmount = formData.totalAmount > 0 ? formData.totalAmount : getPriceForTier() * formData.groupSize
  const currency = formData.selectedCurrency || conference?.currency || "INR"
  const currentTier = conference?.currentTier || "standard"

  // Navigation helpers
  const goToStep = (step: RegistrationStep) => setCurrentStep(step)

  const nextStep = () => {
    const currentIndex = STEP_ORDER.indexOf(currentStep)
    if (currentIndex < STEP_ORDER.length - 1) {
      let nextIndex = currentIndex + 1
      // Skip participants step if group size is 1
      if (STEP_ORDER[nextIndex] === "participants" && formData.groupSize <= 1) {
        nextIndex++
      }
      setCurrentStep(STEP_ORDER[nextIndex])
    }
  }

  const prevStep = () => {
    const currentIndex = STEP_ORDER.indexOf(currentStep)
    if (currentIndex > 0) {
      let prevIndex = currentIndex - 1
      // Skip participants step if group size is 1
      if (STEP_ORDER[prevIndex] === "participants" && formData.groupSize <= 1) {
        prevIndex--
      }
      setCurrentStep(STEP_ORDER[prevIndex])
    }
  }

  const updateFormData = (data: Partial<RegistrationFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }))
  }

  const handleComplete = async () => {
    // Generate a demo registration ID
    const confCode = conference?.code || slug.toUpperCase()
    const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase()
    setRegistrationId(`${confCode}-${randomPart}`)
    setRegistrationComplete(true)
  }

  // Update pricing tier when conference loads
  useEffect(() => {
    if (conference?.currentTier && !formData.pricingTier) {
      updateFormData({ pricingTier: conference.currentTier })
    }
  }, [conference?.currentTier])

  // Loading state
  if (isLoadingConf || isLoadingProfile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Error state
  if (confError || !conference) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold text-foreground">Conference Not Found</h1>
          <p className="text-muted-foreground">
            {confError?.message || "The conference you're looking for is not available for registration."}
          </p>
        </div>
      </div>
    )
  }

  // Show success page after payment
  if (registrationComplete) {
    return (
      <RegistrationSuccess
        formData={formData}
        conference={conference}
        selectedCategory={selectedCategory}
        registrationId={registrationId}
        totalAmount={totalAmount}
        currency={currency}
        currentTier={currentTier}
      />
    )
  }

  // Wizard layout with sidebar
  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <StepSidebar
        currentStep={currentStep}
        formData={formData}
        selectedCategory={selectedCategory}
        totalAmount={totalAmount}
        currency={currency}
        currentTier={currentTier}
      />

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <header className="border-b border-border px-6 py-4">
          <h1 className="text-lg font-bold text-foreground">{conference.name}</h1>
          <p className="text-sm text-muted-foreground">
            {conference.shortDescription || conference.description}
          </p>
        </header>

        <div className="p-6 md:p-10">
          {currentStep === "participation" && (
            <StepParticipation
              formData={formData}
              conference={conference}
              onUpdate={updateFormData}
              onNext={nextStep}
            />
          )}

          {currentStep === "category" && (
            <StepCategory
              formData={formData}
              conference={conference}
              categories={categories}
              exchangeRate={exchangeRate}
              onUpdate={updateFormData}
              onNext={nextStep}
              onBack={prevStep}
            />
          )}

          {currentStep === "participants" && (
            <StepParticipants
              formData={formData}
              onUpdate={updateFormData}
              onNext={nextStep}
              onBack={prevStep}
            />
          )}

          {currentStep === "payment" && (
            <StepPayment
              formData={formData}
              conference={conference}
              selectedCategory={selectedCategory}
              onUpdate={updateFormData}
              onBack={prevStep}
              onComplete={handleComplete}
            />
          )}
        </div>
      </main>
    </div>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Check } from "lucide-react"
import { OnboardingStepProfile } from "./steps/step-profile"
import { OnboardingStepBranding } from "./steps/step-branding"
import { OnboardingStepPayment } from "./steps/step-payment"
import { OnboardingStepConference } from "./steps/step-conference"

interface OnboardingWizardProps {
  organizationId: string
  organizationName: string
}

const STEPS = [
  { id: "profile", title: "Your Profile", description: "Complete your admin profile" },
  { id: "branding", title: "Branding", description: "Customize your organization's look" },
  { id: "payment", title: "Payment Setup", description: "Configure payment gateways" },
  { id: "conference", title: "First Conference", description: "Create your first conference" },
]

export function OnboardingWizard({ organizationId, organizationName }: OnboardingWizardProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set())

  const progress = ((currentStep + 1) / STEPS.length) * 100

  const handleStepComplete = () => {
    setCompletedSteps((prev) => new Set(prev).add(currentStep))
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleSkip = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      handleFinish()
    }
  }

  const handleFinish = async () => {
    try {
      await fetch("/api/admin/organization/complete-onboarding", {
        method: "POST",
      })
      router.push("/admin/dashboard")
    } catch (error) {
      console.error("Failed to complete onboarding:", error)
    }
  }

  return (
    <div className="container max-w-4xl py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Welcome to {organizationName}!</h1>
        <p className="text-muted-foreground">Let's get you set up. This will only take a few minutes.</p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <Progress value={progress} className="h-2" />
        <div className="flex justify-between mt-4">
          {STEPS.map((step, index) => (
            <div
              key={step.id}
              className={`flex items-center gap-2 ${index === currentStep ? "text-primary" : "text-muted-foreground"}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                  completedSteps.has(index)
                    ? "bg-primary border-primary text-primary-foreground"
                    : index === currentStep
                      ? "border-primary"
                      : "border-muted"
                }`}
              >
                {completedSteps.has(index) ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <span className="text-sm">{index + 1}</span>
                )}
              </div>
              <span className="text-sm font-medium hidden sm:inline">{step.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Current Step Content */}
      <Card className="p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-1">{STEPS[currentStep].title}</h2>
          <p className="text-sm text-muted-foreground">{STEPS[currentStep].description}</p>
        </div>

        {currentStep === 0 && <OnboardingStepProfile onComplete={handleStepComplete} />}
        {currentStep === 1 && (
          <OnboardingStepBranding organizationId={organizationId} onComplete={handleStepComplete} />
        )}
        {currentStep === 2 && <OnboardingStepPayment organizationId={organizationId} onComplete={handleStepComplete} />}
        {currentStep === 3 && (
          <OnboardingStepConference organizationId={organizationId} onComplete={handleStepComplete} />
        )}

        <div className="flex justify-between mt-6">
          <Button variant="ghost" onClick={handleSkip}>
            Skip for now
          </Button>
          {currentStep === STEPS.length - 1 && completedSteps.has(currentStep) && (
            <Button onClick={handleFinish}>Complete Setup</Button>
          )}
        </div>
      </Card>
    </div>
  )
}

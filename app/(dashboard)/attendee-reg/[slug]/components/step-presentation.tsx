"use client"

import { ArrowRight, ArrowLeft, Users, Award, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { RegistrationFormData } from "../types"

interface StepPresentationProps {
  formData: RegistrationFormData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
  conferenceSlug: string
}

export function StepPresentation({
  formData,
  onUpdate,
  onNext,
  onBack,
  conferenceSlug,
}: StepPresentationProps) {
  const options = [
    {
      value: "listener" as const,
      label: "Listener / Audience",
      description: "Attend the conference as an audience member",
      icon: Users,
      features: [
        "Access to all sessions",
        "Networking opportunities",
        "Conference materials",
        "Attendance certificate",
      ],
    },
    {
      value: "speaker" as const,
      label: "Plenary Speaker",
      description: "Deliver a keynote or plenary speech",
      icon: Award,
      features: [
        "Featured speaking slot",
        "VIP registration benefits",
        "Speaker recognition",
        "Complimentary registration",
      ],
    },
  ]

  const handleContinue = () => {
    if (formData.presentationType) {
      onNext()
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        {formData.fullName && (
          <p className="text-sm text-muted-foreground">
            Hi <span className="font-medium text-foreground">{formData.fullName}</span>,
          </p>
        )}
        <h2 className="text-2xl font-bold text-foreground">What would you like to do at the conference?</h2>
        <p className="text-muted-foreground">Select how you would like to participate</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {options.map((option) => {
          const isSelected = formData.presentationType === option.value
          const Icon = option.icon
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onUpdate({ presentationType: option.value })}
              className={`relative flex flex-col rounded-xl border-2 p-6 text-left transition-all ${
                isSelected
                  ? "border-foreground bg-secondary/50"
                  : "border-border hover:border-muted-foreground/50"
              }`}
            >
              {isSelected && (
                <div className="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-foreground">
                  <Check className="h-3.5 w-3.5 text-background" />
                </div>
              )}
              <div className="flex items-center gap-3 mb-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  isSelected ? "bg-foreground text-background" : "bg-secondary text-muted-foreground"
                }`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{option.label}</p>
                  <p className="text-sm text-muted-foreground">{option.description}</p>
                </div>
              </div>
              <ul className="space-y-2">
                {option.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
            </button>
          )
        })}
      </div>

      <p className="text-center text-sm text-muted-foreground">
        If you wish to present a paper, click here to{" "}
        <a
          href={`/attendee-reg/${conferenceSlug}/submit-abstract`}
          className="font-medium text-foreground underline underline-offset-4 hover:text-foreground/80"
        >
          submit your abstract
        </a>
        .
      </p>

      <div className="flex items-center justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button
          onClick={handleContinue}
          disabled={!formData.presentationType}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

"use client"

import { ArrowRight, ArrowLeft, Users, Monitor, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { RegistrationFormData, ConferenceData } from "../types"

interface StepParticipationProps {
  formData: RegistrationFormData
  conference: ConferenceData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
}

export function StepParticipation({
  formData,
  conference,
  onUpdate,
  onNext,
  onBack,
}: StepParticipationProps) {
  const options = [
    {
      value: "in_person" as const,
      label: "In-Person",
      description: `Attend the conference at the venue${conference.city ? ` in ${conference.city}` : ""}`,
      icon: Users,
      features: [
        "Full access to all sessions",
        "Networking events & workshops",
        "Conference kit & refreshments",
        "Certificate of participation",
      ],
    },
    {
      value: "virtual" as const,
      label: "Virtual",
      description: "Join remotely via our online platform",
      icon: Monitor,
      features: [
        "Live streaming of all sessions",
        "Interactive Q&A participation",
        "Digital conference materials",
        "E-certificate of participation",
      ],
    },
  ]

  const handleContinue = () => {
    if (formData.participationMode) {
      onNext()
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">How would you like to attend?</h2>
        <p className="text-muted-foreground">Choose between in-person or virtual participation</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {options.map((option) => {
          const isSelected = formData.participationMode === option.value
          const Icon = option.icon
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onUpdate({ participationMode: option.value })}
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

      <div className="flex items-center justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button
          onClick={handleContinue}
          disabled={!formData.participationMode}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

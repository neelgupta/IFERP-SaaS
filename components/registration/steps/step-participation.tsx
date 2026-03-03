"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Users, Monitor, ArrowRight } from "lucide-react"
import type { RegistrationFormData, ConferenceData } from "../types"

interface StepParticipationProps {
  formData: RegistrationFormData
  conference: ConferenceData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
}

export function StepParticipation({ formData, conference, onUpdate, onNext }: StepParticipationProps) {
  const participationOptions = [
    {
      id: "in-person" as const,
      title: "In-Person",
      icon: Users,
      description: `Attend the conference at the venue${conference.venue ? ` in ${conference.venue}` : ""}`,
      benefits: [
        "Full access to all sessions",
        "Networking events & workshops",
        "Conference kit & refreshments",
        "Certificate of participation"
      ]
    },
    {
      id: "virtual" as const,
      title: "Virtual",
      icon: Monitor,
      description: "Join remotely via our online platform",
      benefits: [
        "Live streaming of all sessions",
        "Interactive Q&A participation",
        "Digital conference materials",
        "E-certificate of participation"
      ]
    }
  ]

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
          How would you like to attend?
        </h1>
        <p className="text-muted-foreground mt-2">
          Choose between in-person or virtual participation
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto">
        {participationOptions.map((option) => {
          const Icon = option.icon
          const isSelected = formData.participationMode === option.id
          
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onUpdate({ participationMode: option.id })}
              className={cn(
                "relative flex flex-col p-6 rounded-lg border-2 text-left transition-all",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              )}
            >
              {isSelected && (
                <div className="absolute top-4 right-4 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-primary-foreground" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
              
              <div className="flex items-center gap-3 mb-3">
                <div className={cn(
                  "p-2 rounded-lg",
                  isSelected ? "bg-primary/10" : "bg-muted"
                )}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-lg">{option.title}</h3>
              </div>
              
              <p className="text-sm text-muted-foreground mb-4">
                {option.description}
              </p>
              
              <ul className="space-y-2">
                {option.benefits.map((benefit, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm">
                    <span className="text-primary">•</span>
                    {benefit}
                  </li>
                ))}
              </ul>
            </button>
          )
        })}
      </div>

      <div className="flex justify-end items-center pt-4 max-w-3xl mx-auto">
        <Button 
          onClick={onNext}
          disabled={!formData.participationMode}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

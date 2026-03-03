"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Users, Mic, ArrowLeft, ArrowRight } from "lucide-react"
import Link from "next/link"
import type { RegistrationFormData, ConferenceData } from "../types"

interface StepPresentationProps {
  formData: RegistrationFormData
  conference: ConferenceData
  slug: string
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
}

export function StepPresentation({ formData, conference, slug, onUpdate, onNext, onBack }: StepPresentationProps) {
  const presentationOptions = [
    {
      id: "listener" as const,
      title: "Listener / Audience",
      icon: Users,
      description: "Attend the conference as an audience member",
      benefits: [
        "Access to all sessions",
        "Networking opportunities",
        "Conference materials",
        "Attendance certificate"
      ]
    },
    {
      id: "speaker" as const,
      title: "Plenary Speaker",
      icon: Mic,
      description: "Deliver a keynote or plenary speech",
      benefits: [
        "Featured speaking slot",
        "VIP registration benefits",
        "Speaker recognition",
        "Complimentary registration"
      ]
    }
  ]

  return (
    <div className="space-y-8">
      <div className="text-center">
        {formData.fullName && (
          <p className="text-sm text-muted-foreground mb-1">Hi {formData.fullName.split(' ')[0]},</p>
        )}
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
          What would you like to do at the conference?
        </h1>
        <p className="text-muted-foreground mt-2">
          Select how you would like to participate
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto">
        {presentationOptions.map((option) => {
          const Icon = option.icon
          const isSelected = formData.presentationType === option.id
          
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onUpdate({ presentationType: option.id })}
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

      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          If you wish to present a paper, click here to{" "}
          <Link 
            href={`/submit/${slug}?type=abstract`}
            className="text-primary underline hover:no-underline"
          >
            submit your abstract
          </Link>
          .
        </p>
      </div>

      <div className="flex justify-between items-center pt-4 max-w-3xl mx-auto">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button 
          onClick={onNext}
          disabled={!formData.presentationType}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

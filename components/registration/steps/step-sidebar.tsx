"use client"

import { cn } from "@/lib/utils"
import { Check, MapPin, Tag, Users, CreditCard } from "lucide-react"
import type { RegistrationFormData, RegistrationCategory, RegistrationStep, STEP_ORDER } from "../types"

interface StepSidebarProps {
  currentStep: RegistrationStep
  formData: RegistrationFormData
  selectedCategory: RegistrationCategory | null
  totalAmount: number
  currency: string
  currentTier: string
}

const steps = [
  { id: "participation", label: "Participation", icon: MapPin, order: 1 },
  { id: "category", label: "Category", icon: Tag, order: 2 },
  { id: "participants", label: "Participants", icon: Users, order: 3 },
  { id: "payment", label: "Payment", icon: CreditCard, order: 4 }
]

const STEP_ORDER_MAP: Record<RegistrationStep, number> = {
  participation: 1,
  category: 2,
  participants: 3,
  payment: 4
}

export function StepSidebar({ currentStep, formData, selectedCategory, totalAmount, currency, currentTier }: StepSidebarProps) {
  const currentStepOrder = STEP_ORDER_MAP[currentStep] || 0

  const formatPrice = (amount: number): string => {
    const currencyCode = currency || 'INR'
    const locale = currencyCode === 'USD' ? 'en-US' : 'en-IN'
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const getStepSubtitle = (stepId: string): string | undefined => {
    switch (stepId) {
      case "participation":
        return formData.participationMode ? (formData.participationMode === "in_person" ? "In-Person" : "Virtual") : undefined
      case "category":
        return selectedCategory?.name || undefined
      case "participants":
        return formData.groupSize > 1 ? `${formData.groupSize} participants` : undefined
      case "payment":
        return totalAmount > 0 ? formatPrice(totalAmount) : undefined
      default:
        return undefined
    }
  }

  // Skip participants step if only 1 participant
  const visibleSteps = formData.groupSize <= 1 
    ? steps.filter(s => s.id !== "participants") 
    : steps

  return (
    <div className="w-64 bg-muted/30 border-r p-6 flex flex-col">
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-muted-foreground">Registration Steps</h2>
        <p className="text-xs text-muted-foreground mt-1">
          {steps.find(s => s.id === currentStep)?.label}
        </p>
      </div>

      <nav className="space-y-1 flex-1">
        {visibleSteps.map((step) => {
          const Icon = step.icon
          const stepOrder = step.order
          const isComplete = currentStepOrder > stepOrder
          const isCurrent = currentStep === step.id
          const subtitle = getStepSubtitle(step.id)

          return (
            <div
              key={step.id}
              className={cn(
                "flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors",
                isCurrent && "bg-background shadow-sm",
                !isCurrent && !isComplete && "opacity-60"
              )}
            >
              <div className={cn(
                "flex items-center justify-center w-8 h-8 rounded-full shrink-0",
                isComplete && "bg-primary text-primary-foreground",
                isCurrent && "bg-foreground text-background",
                !isComplete && !isCurrent && "bg-muted text-muted-foreground"
              )}>
                {isComplete ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className={cn(
                  "text-sm font-medium truncate",
                  isCurrent && "text-foreground",
                  !isCurrent && "text-muted-foreground"
                )}>
                  {step.label}
                </div>
                {subtitle && (
                  <div className="text-xs text-muted-foreground truncate">
                    {subtitle}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </nav>

      {totalAmount > 0 && (
        <div className="border-t pt-4 mt-4">
          <div className="text-sm text-muted-foreground">Total</div>
          <div className="text-xl font-bold">{formatPrice(totalAmount)}</div>
          {currentTier && (
            <div className="text-xs text-muted-foreground capitalize">
              {currentTier.replace("_", " ")} pricing
            </div>
          )}
        </div>
      )}
    </div>
  )
}

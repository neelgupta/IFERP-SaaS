"use client"

import React from "react"

import { Check, User, MapPin, Mic, Tag, Users, CreditCard } from "lucide-react"
import { cn } from "@/lib/utils"
import type { RegistrationStep, RegistrationFormData, RegistrationCategory } from "../types"
import { STEP_ORDER, STEP_LABELS } from "../types"

const STEP_ICONS: Record<RegistrationStep, React.ComponentType<{ className?: string }>> = {
  landing: User,
  personal_info: User,
  participation: MapPin,
  presentation: Mic,
  category: Tag,
  participants: Users,
  payment: CreditCard,
}

interface StepSidebarProps {
  currentStep: RegistrationStep
  formData: RegistrationFormData
  selectedCategory: RegistrationCategory | null
  totalAmount: number
  currency: string
  currentTier: string
}

function getStepSubtitle(
  step: RegistrationStep,
  formData: RegistrationFormData,
  selectedCategory: RegistrationCategory | null
): string | null {
  switch (step) {
    case "personal_info":
      return formData.fullName || null
    case "participation":
      return formData.participationMode === "in_person"
        ? "In-Person"
        : formData.participationMode === "virtual"
          ? "Virtual"
          : null
    case "presentation":
      return formData.presentationType === "listener"
        ? "Listener / Audience"
        : formData.presentationType === "speaker"
          ? "Speaker"
          : null
    case "category":
      return selectedCategory?.name || null
    case "participants":
      return formData.groupSize > 1
        ? `${formData.groupSize} participants`
        : null
    case "payment":
      return null
    default:
      return null
  }
}

export function StepSidebar({
  currentStep,
  formData,
  selectedCategory,
  totalAmount,
  currency,
  currentTier,
}: StepSidebarProps) {
  const visibleSteps = STEP_ORDER.filter((s) => s !== "landing")
  const currentIndex = visibleSteps.indexOf(currentStep)

  const formatCurrency = (amount: number) => {
    if (currency === "INR") return `\u20B9${amount.toLocaleString("en-IN")}`
    if (currency === "USD") return `$${amount.toLocaleString("en-US")}`
    return `${amount.toLocaleString()} ${currency}`
  }

  const tierLabel =
    currentTier === "early_bird"
      ? "Early Bird pricing"
      : currentTier === "on_spot"
        ? "On-Spot pricing"
        : "Standard pricing"

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col border-r border-border bg-background">
      <div className="p-5 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground">Registration Steps</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          {currentStep === "landing" ? "Welcome" : STEP_LABELS[currentStep]}
        </p>
      </div>

      <nav className="flex-1 p-4">
        <ol className="space-y-1">
          {visibleSteps.map((step, index) => {
            const isCompleted = index < currentIndex
            const isCurrent = step === currentStep
            const isPending = index > currentIndex
            const Icon = STEP_ICONS[step]
            const subtitle = getStepSubtitle(step, formData, selectedCategory)

            return (
              <li key={step}>
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors",
                    isCurrent && "bg-foreground text-primary-foreground",
                    isPending && "opacity-50"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full",
                      isCompleted && "bg-foreground text-primary-foreground",
                      isCurrent && "bg-primary-foreground text-foreground",
                      isPending && "border border-muted-foreground/30"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-medium leading-tight",
                        isPending && "text-muted-foreground"
                      )}
                    >
                      {STEP_LABELS[step]}
                    </p>
                    {subtitle && (
                      <p
                        className={cn(
                          "text-xs mt-0.5 truncate",
                          isCurrent
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground"
                        )}
                      >
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </nav>

      {totalAmount > 0 && (
        <div className="p-4 border-t border-border">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-xl font-bold text-foreground">
              {formatCurrency(totalAmount)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{tierLabel}</p>
        </div>
      )}
    </aside>
  )
}

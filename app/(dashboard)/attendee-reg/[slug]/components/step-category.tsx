"use client"

import { ArrowRight, ArrowLeft, Minus, Plus, AlertTriangle, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { RegistrationFormData, RegistrationCategory, ConferenceData } from "../types"

interface StepCategoryProps {
  formData: RegistrationFormData
  conference: ConferenceData
  categories: RegistrationCategory[]
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
}

export function StepCategory({
  formData,
  conference,
  categories,
  onUpdate,
  onNext,
  onBack,
}: StepCategoryProps) {
  const selectedCategory = categories.find((c) => c.id === formData.categoryId)

  const formatCurrency = (amount: number | null) => {
    if (amount === null || amount === undefined) return "-"
    const currency = conference.currency || "INR"
    if (currency === "INR") return `\u20B9${amount.toLocaleString("en-IN")}`
    if (currency === "USD") return `$${amount.toLocaleString("en-US")}`
    return `${amount.toLocaleString()} ${currency}`
  }

  const getPriceForTier = (cat: RegistrationCategory, tier: string): number | null => {
    switch (tier) {
      case "early_bird":
        return cat.earlyBirdPrice ?? cat.price
      case "standard":
        return cat.standardPrice ?? cat.price
      case "on_spot":
        return cat.onSpotPrice ?? cat.price
      default:
        return cat.price
    }
  }

  const currentTier = conference.currentTier || "standard"

  const tiers = [
    { key: "early_bird", label: "Early Bird", isCurrent: currentTier === "early_bird" },
    { key: "standard", label: "Standard", isCurrent: currentTier === "standard" },
    { key: "on_spot", label: "On-Spot", isCurrent: currentTier === "on_spot" },
  ]

  const handleSelectCategory = (categoryId: string) => {
    const cat = categories.find((c) => c.id === categoryId)
    if (!cat) return
    onUpdate({
      categoryId,
      pricingTier: currentTier as RegistrationFormData["pricingTier"],
    })
  }

  const handleGroupSizeChange = (delta: number) => {
    if (!selectedCategory) return
    const newSize = Math.max(
      selectedCategory.minParticipants,
      Math.min(selectedCategory.maxParticipants, formData.groupSize + delta)
    )
    onUpdate({ groupSize: newSize })
  }

  const handleContinue = () => {
    if (formData.categoryId) {
      onNext()
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Select your category</h2>
        <p className="text-muted-foreground">Choose the registration type that best describes you</p>
      </div>

      {/* Pricing Table */}
      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left px-6 py-4 text-sm font-semibold text-foreground">Category</th>
              {tiers.map((tier) => (
                <th key={tier.key} className="px-4 py-4 text-center text-sm font-semibold text-foreground">
                  <span>{tier.label}</span>
                  {tier.isCurrent && (
                    <span className="ml-1.5 inline-flex items-center rounded-md border border-border px-1.5 py-0.5 text-xs font-medium text-foreground">
                      Current
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => {
              const isSelected = formData.categoryId === cat.id
              return (
                <tr
                  key={cat.id}
                  className={`border-b border-border last:border-b-0 cursor-pointer transition-colors ${
                    isSelected ? "bg-secondary/50" : "hover:bg-secondary/30"
                  }`}
                  onClick={() => handleSelectCategory(cat.id)}
                >
                  <td className="px-6 py-4">
                    <p className="font-medium text-foreground">{cat.name}</p>
                    {cat.description && (
                      <p className="text-sm text-muted-foreground">{cat.description}</p>
                    )}
                  </td>
                  {tiers.map((tier) => {
                    const price = getPriceForTier(cat, tier.key)
                    const isTierSelected = isSelected && currentTier === tier.key
                    return (
                      <td key={tier.key} className="px-4 py-4 text-center">
                        {isTierSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background">
                            {formatCurrency(price)}
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className={`text-sm ${tier.isCurrent ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                            {formatCurrency(price)}
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Student ID Warning */}
      {selectedCategory?.requiresStudentId && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            Please note : Entry will be allowed only after verifying a valid student ID card.
          </p>
        </div>
      )}

      {/* Number of Participants */}
      {selectedCategory && selectedCategory.maxParticipants > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-border px-6 py-4">
          <p className="font-medium text-foreground">Number of participants</p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 bg-transparent"
              onClick={() => handleGroupSizeChange(-1)}
              disabled={formData.groupSize <= selectedCategory.minParticipants}
            >
              <Minus className="h-4 w-4" />
              <span className="sr-only">Decrease participants</span>
            </Button>
            <span className="w-8 text-center text-lg font-semibold text-foreground">
              {formData.groupSize}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 bg-transparent"
              onClick={() => handleGroupSizeChange(1)}
              disabled={formData.groupSize >= selectedCategory.maxParticipants}
            >
              <Plus className="h-4 w-4" />
              <span className="sr-only">Increase participants</span>
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button
          onClick={handleContinue}
          disabled={!formData.categoryId}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

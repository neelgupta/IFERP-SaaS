"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ArrowLeft, ArrowRight, Check, Minus, Plus, AlertTriangle } from "lucide-react"
import type { RegistrationFormData, ConferenceData, RegistrationCategory } from "../types"

interface StepCategoryProps {
  formData: RegistrationFormData
  conference: ConferenceData
  categories: RegistrationCategory[]
  exchangeRate?: number
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
}

export function StepCategory({ formData, conference, categories, exchangeRate = 83.0, onUpdate, onNext, onBack }: StepCategoryProps) {
  const currentTier = conference.currentTier || "standard"

  const formatPrice = (amount: number, currency: string): string => {
    const currencyConfig = currency === "INR" 
      ? { locale: 'en-IN', currency: 'INR', symbol: '₹' }
      : { locale: 'en-US', currency: 'USD', symbol: '$' }
    
    return new Intl.NumberFormat(currencyConfig.locale, {
      style: 'currency',
      currency: currencyConfig.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  // Convert price from INR (DB base currency) to selected display currency
  const convertPrice = (amountINR: number, currency: string): number => {
    if (currency === "USD") {
      return Math.round(amountINR / exchangeRate)
    }
    return amountINR
  }

  const getPriceForCategory = (category: RegistrationCategory, tier: string, participationMode: string): number => {
    // Use Virtual prices for virtual mode, In-Person prices for in_person mode
    const isVirtual = participationMode === "virtual"
    
    if (isVirtual) {
      switch (tier) {
        case "early_bird":
          return category.earlyBirdPriceVirtual ?? 0
        case "on_spot":
          return category.onSpotPriceVirtual ?? 0
        default:
          return category.standardPriceVirtual ?? 0
      }
    } else {
      switch (tier) {
        case "early_bird":
          return category.earlyBirdPriceInPerson ?? 0
        case "on_spot":
          return category.onSpotPriceInPerson ?? 0
        default:
          return category.standardPriceInPerson ?? 0
      }
    }
  }

  const handleCategorySelect = (categoryId: string, tier?: "early_bird" | "standard" | "on_spot") => {
    const category = categories.find(c => c.id === categoryId)
    if (category) {
      const selectedTier = tier || currentTier
      const priceINR = getPriceForCategory(category, selectedTier, formData.participationMode)
      const displayPrice = convertPrice(priceINR, selectedCurrency)
      onUpdate({
        categoryId,
        categoryName: category.name,
        pricingTier: selectedTier as "early_bird" | "standard" | "on_spot",
        totalAmount: displayPrice * formData.groupSize,
      })
    }
  }

  const handleGroupSizeChange = (delta: number) => {
    const newSize = Math.max(1, formData.groupSize + delta)
    const category = categories.find(c => c.id === formData.categoryId)
    const priceINR = category ? getPriceForCategory(category, formData.pricingTier || currentTier, formData.participationMode) : 0
    const displayPrice = convertPrice(priceINR, selectedCurrency)
    onUpdate({ 
      groupSize: newSize,
      totalAmount: displayPrice * newSize,
    })
  }

  const handleCurrencyChange = (currency: "INR" | "USD") => {
    const category = categories.find(c => c.id === formData.categoryId)
    if (category) {
      const priceINR = getPriceForCategory(category, formData.pricingTier || currentTier, formData.participationMode)
      const displayPrice = convertPrice(priceINR, currency)
      onUpdate({ selectedCurrency: currency, totalAmount: displayPrice * formData.groupSize })
    } else {
      onUpdate({ selectedCurrency: currency })
    }
  }

  const selectedCurrency = formData.selectedCurrency || "INR"

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
          Select your category
        </h1>
        <p className="text-muted-foreground mt-2">
          Choose the registration type that best describes you
        </p>
      </div>

      {/* Currency Toggle */}
      <div className="flex items-center justify-end gap-3">
        <span className="text-sm text-muted-foreground">Display prices in:</span>
        <div className="inline-flex rounded-lg border border-border p-1 bg-muted/30">
          <button
            type="button"
            onClick={() => handleCurrencyChange("INR")}
            className={cn(
              "px-4 py-1.5 text-sm font-medium rounded-md transition-all",
              selectedCurrency === "INR"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            INR
          </button>
          <button
            type="button"
            onClick={() => handleCurrencyChange("USD")}
            className={cn(
              "px-4 py-1.5 text-sm font-medium rounded-md transition-all",
              selectedCurrency === "USD"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            USD
          </button>
        </div>
      </div>

      {/* Pricing Table */}
      <div className="border rounded-lg overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-4 bg-muted/50">
          <div className="p-4 font-medium text-foreground">Category</div>
          <div className="p-4 text-center">
            <span className="font-medium text-foreground">Early Bird</span>
            {currentTier === "early_bird" && (
              <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                Current
              </span>
            )}
          </div>
          <div className="p-4 text-center">
            <span className="font-medium text-foreground">Standard</span>
            {currentTier === "standard" && (
              <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                Current
              </span>
            )}
          </div>
          <div className="p-4 text-center">
            <span className="font-medium text-foreground">On-Spot</span>
            {currentTier === "on_spot" && (
              <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                Current
              </span>
            )}
          </div>
        </div>

        {/* Empty State */}
        {categories.length === 0 && (
          <div className="p-8 text-center">
            <div className="text-muted-foreground">
              No pricing categories available for this conference.
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Please contact the conference organizers for registration options.
            </p>
          </div>
        )}

        {/* Category Rows */}
        {categories.map((category) => {
          const isSelected = formData.categoryId === category.id
          const earlyBirdPrice = convertPrice(getPriceForCategory(category, "early_bird", formData.participationMode), selectedCurrency)
          const standardPrice = convertPrice(getPriceForCategory(category, "standard", formData.participationMode), selectedCurrency)
          const onSpotPrice = convertPrice(getPriceForCategory(category, "on_spot", formData.participationMode), selectedCurrency)

          const selectedTier = formData.pricingTier || currentTier

          return (
            <div
              key={category.id}
              className={cn(
                "grid grid-cols-4 border-t transition-all",
                isSelected 
                  ? "bg-primary/5 border-l-4 border-l-primary" 
                  : ""
              )}
            >
              <div 
                className="p-4 cursor-pointer hover:bg-muted/30"
                onClick={() => handleCategorySelect(category.id)}
              >
                <div className="font-medium text-foreground">{category.name}</div>
                <div className="text-xs text-muted-foreground">
                  {category.name.toLowerCase().includes("student") 
                    ? "Full-time students with valid ID"
                    : category.name.toLowerCase().includes("delegate")
                    ? "Researchers, faculty, and industry professionals"
                    : category.description}
                </div>
              </div>
              <div 
                onClick={() => handleCategorySelect(category.id, "early_bird")}
                className={cn(
                  "p-4 text-center border-l flex items-center justify-center cursor-pointer hover:bg-muted/30",
                  currentTier === "early_bird" ? "bg-muted/20" : ""
                )}
              >
                <div className={cn(
                  "inline-flex flex-col items-center justify-center min-w-[80px] py-2 px-3 rounded transition-colors",
                  isSelected && selectedTier === "early_bird"
                    ? "bg-zinc-900 text-white"
                    : ""
                )}>
                  <span className="font-semibold">
                    {formatPrice(earlyBirdPrice, selectedCurrency)}
                  </span>
                  {isSelected && selectedTier === "early_bird" && (
                    <Check className="w-4 h-4 mt-1" />
                  )}
                </div>
              </div>
              <div 
                onClick={() => handleCategorySelect(category.id, "standard")}
                className={cn(
                  "p-4 text-center border-l flex items-center justify-center cursor-pointer hover:bg-muted/30",
                  currentTier === "standard" ? "bg-muted/20" : ""
                )}
              >
                <div className={cn(
                  "inline-flex flex-col items-center justify-center min-w-[80px] py-2 px-3 rounded transition-colors",
                  isSelected && selectedTier === "standard"
                    ? "bg-zinc-900 text-white"
                    : ""
                )}>
                  <span className="font-semibold">
                    {formatPrice(standardPrice, selectedCurrency)}
                  </span>
                  {isSelected && selectedTier === "standard" && (
                    <Check className="w-4 h-4 mt-1" />
                  )}
                </div>
              </div>
              <div 
                onClick={() => handleCategorySelect(category.id, "on_spot")}
                className={cn(
                  "p-4 text-center border-l flex items-center justify-center cursor-pointer hover:bg-muted/30",
                  currentTier === "on_spot" ? "bg-muted/20" : ""
                )}
              >
                <div className={cn(
                  "inline-flex flex-col items-center justify-center min-w-[80px] py-2 px-3 rounded transition-colors",
                  isSelected && selectedTier === "on_spot"
                    ? "bg-zinc-900 text-white"
                    : ""
                )}>
                  <span className="font-semibold">
                    {formatPrice(onSpotPrice, selectedCurrency)}
                  </span>
                  {isSelected && selectedTier === "on_spot" && (
                    <Check className="w-4 h-4 mt-1" />
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Number of Participants */}
      {formData.categoryId && (
        <div className="border rounded-lg p-4 flex items-center justify-between">
          <span className="font-medium text-foreground">Number of participants</span>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => handleGroupSizeChange(-1)}
              disabled={formData.groupSize <= 1}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-8 text-center font-medium">{formData.groupSize}</span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => handleGroupSizeChange(1)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Student Warning */}
      {formData.categoryId && categories.find(c => c.id === formData.categoryId)?.name.toLowerCase().includes("student") && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="text-sm">
            Please note: Entry will be allowed only after verifying a valid student ID card
          </p>
        </div>
      )}

      <div className="flex justify-between items-center pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button 
          onClick={onNext}
          disabled={!formData.categoryId}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Minus, Plus, Users, User, GraduationCap, Briefcase, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export interface RegistrationCategory {
  id: string
  name: string
  slug: string
  description: string | null
  price: number
  currency: string
  isGroupCategory: boolean
  minGroupSize: number
  maxGroupSize: number | null
  perPersonPrice: number | null
  applicableFor: string // "paper_presentation" | "listener" | "speaker" | "all"
}

interface CategorySelectionProps {
  categories: RegistrationCategory[]
  selectedCategoryId: string | null
  groupSize: number
  hasPaperPresentation: boolean
  onCategoryChange: (categoryId: string) => void
  onGroupSizeChange: (size: number) => void
  onProceed: () => void
  isLoading?: boolean
}

export function CategorySelection({
  categories,
  selectedCategoryId,
  groupSize,
  hasPaperPresentation,
  onCategoryChange,
  onGroupSizeChange,
  onProceed,
  isLoading = false,
}: CategorySelectionProps) {
  // Filter categories based on whether user has paper presentation
  const filteredCategories = categories.filter((cat) => {
    if (hasPaperPresentation) {
      // If paper presentation, hide "Listener" and "Speaker" categories
      return !["listener", "speaker"].includes(cat.slug.toLowerCase())
    }
    return true
  })

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId)

  // Calculate total price
  const calculateTotal = () => {
    if (!selectedCategory) return 0
    if (selectedCategory.isGroupCategory && selectedCategory.perPersonPrice) {
      return selectedCategory.perPersonPrice * groupSize
    }
    return selectedCategory.price
  }

  const totalPrice = calculateTotal()

  // Validate group size
  const isGroupSizeValid = () => {
    if (!selectedCategory?.isGroupCategory) return true
    if (groupSize < selectedCategory.minGroupSize) return false
    if (selectedCategory.maxGroupSize && groupSize > selectedCategory.maxGroupSize) return false
    return true
  }

  const getCategoryIcon = (slug: string) => {
    if (slug.includes("student")) return <GraduationCap className="h-5 w-5" />
    if (slug.includes("group")) return <Users className="h-5 w-5" />
    if (slug.includes("delegate") || slug.includes("professional")) return <Briefcase className="h-5 w-5" />
    return <User className="h-5 w-5" />
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Select Registration Category</h3>
        <p className="text-sm text-muted-foreground">
          Choose the category that best describes your registration type
        </p>
      </div>

      {hasPaperPresentation && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Since you have a paper presentation, only Author/Presenter categories are available.
          </AlertDescription>
        </Alert>
      )}

      <RadioGroup
        value={selectedCategoryId || ""}
        onValueChange={onCategoryChange}
        className="grid gap-4 md:grid-cols-2"
      >
        {filteredCategories.map((category) => (
          <div key={category.id}>
            <RadioGroupItem
              value={category.id}
              id={category.id}
              className="peer sr-only"
            />
            <Label
              htmlFor={category.id}
              className="flex flex-col gap-3 rounded-lg border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getCategoryIcon(category.slug)}
                  <span className="font-semibold">{category.name}</span>
                </div>
                {category.isGroupCategory && (
                  <Badge variant="secondary">Group</Badge>
                )}
              </div>
              
              {category.description && (
                <p className="text-sm text-muted-foreground">{category.description}</p>
              )}
              
              <div className="flex items-center justify-between mt-2">
                <span className="text-lg font-bold text-primary">
                  {category.currency} {category.isGroupCategory && category.perPersonPrice 
                    ? `${category.perPersonPrice}/person`
                    : category.price.toLocaleString()
                  }
                </span>
                {category.isGroupCategory && (
                  <span className="text-xs text-muted-foreground">
                    Min {category.minGroupSize} members
                  </span>
                )}
              </div>
            </Label>
          </div>
        ))}
      </RadioGroup>

      {/* Group Size Selector */}
      {selectedCategory?.isGroupCategory && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Group Size</CardTitle>
            <CardDescription>
              Select the number of members in your group (minimum {selectedCategory.minGroupSize})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onGroupSizeChange(Math.max(selectedCategory.minGroupSize, groupSize - 1))}
                disabled={groupSize <= selectedCategory.minGroupSize}
              >
                <Minus className="h-4 w-4" />
              </Button>
              
              <div className="flex-1 max-w-[100px]">
                <Input
                  type="number"
                  value={groupSize}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || selectedCategory.minGroupSize
                    onGroupSizeChange(Math.max(selectedCategory.minGroupSize, val))
                  }}
                  min={selectedCategory.minGroupSize}
                  max={selectedCategory.maxGroupSize || undefined}
                  className="text-center text-lg font-semibold"
                />
              </div>
              
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onGroupSizeChange(groupSize + 1)}
                disabled={selectedCategory.maxGroupSize ? groupSize >= selectedCategory.maxGroupSize : false}
              >
                <Plus className="h-4 w-4" />
              </Button>
              
              <span className="text-sm text-muted-foreground">members</span>
            </div>

            {!isGroupSizeValid() && (
              <p className="text-sm text-destructive mt-2">
                Group size must be at least {selectedCategory.minGroupSize} members
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Price Summary */}
      {selectedCategory && (
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Category</span>
                <span>{selectedCategory.name}</span>
              </div>
              
              {selectedCategory.isGroupCategory && (
                <>
                  <div className="flex justify-between text-sm">
                    <span>Price per person</span>
                    <span>{selectedCategory.currency} {selectedCategory.perPersonPrice?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Number of members</span>
                    <span>{groupSize}</span>
                  </div>
                </>
              )}
              
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total Amount</span>
                  <span className="text-primary">
                    {selectedCategory.currency} {totalPrice.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Button
        onClick={onProceed}
        disabled={!selectedCategoryId || !isGroupSizeValid() || isLoading}
        className="w-full"
        size="lg"
      >
        {isLoading ? "Processing..." : "Proceed to Payment"}
      </Button>
    </div>
  )
}

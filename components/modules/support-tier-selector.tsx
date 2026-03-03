"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Check, Headphones, Clock, Shield } from "lucide-react"
import { cn } from "@/lib/utils"

interface SupportTierOption {
  tier: string
  name: string
  price: number
  priceLabel: string
  description: string
  sla: string
  features: string[]
  popular?: boolean
}

const supportTiers: SupportTierOption[] = [
  {
    tier: "TIER_1_SELF_SERVICE",
    name: "Self-Service",
    price: 0,
    priceLabel: "Free",
    description: "Knowledge base and FAQs",
    sla: "72 hour response",
    features: ["Knowledge base access", "FAQ section", "Platform status page", "Normal priority only"],
  },
  {
    tier: "TIER_2_BASIC",
    name: "Basic Support",
    price: 99,
    priceLabel: "$99/month",
    description: "Email support with standard SLA",
    sla: "48-72 hour response",
    features: ["All Self-Service features", "Email support tickets", "Public status tracking", "Normal priority only"],
  },
  {
    tier: "TIER_3_PROFESSIONAL",
    name: "Priority Support",
    price: 199,
    priceLabel: "$199/month",
    description: "High priority tickets with faster response",
    sla: "12-24 hour response",
    popular: true,
    features: [
      "All Basic Support features",
      "High priority tickets",
      "Priority queue placement",
      "Monthly usage reports",
      "Configuration assistance",
    ],
  },
  {
    tier: "TIER_4_ENTERPRISE",
    name: "Premium Support",
    price: 499,
    priceLabel: "$499/month",
    description: "Dedicated support with SLA guarantee",
    sla: "4-12 hour response",
    features: [
      "All Priority Support features",
      "Critical priority tickets",
      "4 hour critical response",
      "Dedicated account manager",
      "Proactive monitoring",
      "99.9% uptime SLA",
    ],
  },
]

interface SupportTierSelectorProps {
  currentTier?: string
  onSelectTier?: (tier: string) => void
}

export function SupportTierSelector({ currentTier, onSelectTier }: SupportTierSelectorProps) {
  const [selectedTier, setSelectedTier] = useState(currentTier || "TIER_1_SELF_SERVICE")

  const handleSelectTier = (tier: string) => {
    setSelectedTier(tier)
    onSelectTier?.(tier)
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="mb-2 flex items-center justify-center gap-2">
          <Headphones className="size-5 text-primary" />
          <h2 className="text-2xl font-bold">Customer Support Plans</h2>
        </div>
        <p className="text-muted-foreground">Choose the support level that best fits your needs</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {supportTiers.map((tier) => {
          const isSelected = selectedTier === tier.tier
          const isFree = tier.price === 0

          return (
            <Card
              key={tier.tier}
              className={cn(
                "relative flex flex-col transition-all hover:shadow-lg",
                isSelected && "border-primary ring-2 ring-primary ring-offset-2",
              )}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary px-3 py-1 text-xs font-semibold">POPULAR</Badge>
                </div>
              )}

              <CardHeader className="pb-4">
                <div className="mb-2 flex items-center justify-between">
                  <CardTitle className="text-lg">{tier.name}</CardTitle>
                  {isSelected && (
                    <div className="flex size-5 items-center justify-center rounded-full bg-primary">
                      <Check className="size-3 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <div className="mb-2">
                  <span className="text-3xl font-bold">{isFree ? "Free" : `$${tier.price}`}</span>
                  {!isFree && <span className="text-sm text-muted-foreground">/month</span>}
                </div>
                <CardDescription className="line-clamp-2">{tier.description}</CardDescription>

                <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="size-4" />
                  <span>{tier.sla}</span>
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col">
                <ul className="mb-6 flex-1 space-y-2">
                  {tier.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  variant={isSelected ? "default" : "outline"}
                  className="w-full"
                  onClick={() => handleSelectTier(tier.tier)}
                >
                  {isSelected ? "Current Plan" : isFree ? "Use Free Support" : "Select Plan"}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {selectedTier !== "TIER_1_SELF_SERVICE" && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="flex items-center gap-4 py-4">
            <Shield className="size-8 text-primary" />
            <div className="flex-1">
              <p className="font-semibold">{supportTiers.find((t) => t.tier === selectedTier)?.name} selected</p>
              <p className="text-sm text-muted-foreground">
                Your support tier can be changed at any time from your account settings
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

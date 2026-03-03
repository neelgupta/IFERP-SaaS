"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Shield, Info } from "lucide-react"

interface ConsentOption {
  type: "BEHAVIORAL_TRACKING" | "PERFORMANCE_MONITORING" | "CHURN_PREDICTION"
  label: string
  description: string
  required: boolean
}

const CONSENT_OPTIONS: ConsentOption[] = [
  {
    type: "PERFORMANCE_MONITORING",
    label: "Performance Diagnostics",
    description: "Allow us to collect aggregated performance metrics to improve platform reliability.",
    required: false,
  },
  {
    type: "BEHAVIORAL_TRACKING",
    label: "Usage Analytics",
    description: "Track feature usage to help us improve your experience. Data is anonymized.",
    required: false,
  },
  {
    type: "CHURN_PREDICTION",
    label: "Proactive Support Alerts",
    description: "Analyze activity patterns to send you helpful reminders and support offers.",
    required: false,
  },
]

export function PrivacyConsentBanner() {
  const [consents, setConsents] = useState<Record<string, boolean>>({})
  const [showBanner, setShowBanner] = useState(true)

  const handleConsentChange = (type: string, granted: boolean) => {
    setConsents((prev) => ({ ...prev, [type]: granted }))
  }

  const handleSaveConsents = async () => {
    console.log("[v0] Saving user consents:", consents)
    // In production, save to database
    setShowBanner(false)
  }

  const handleDeclineAll = () => {
    setShowBanner(false)
  }

  if (!showBanner) return null

  return (
    <Card className="fixed bottom-4 right-4 max-w-md p-6 shadow-lg z-50">
      <div className="flex items-start gap-3">
        <Shield className="h-5 w-5 text-primary mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold mb-2">Privacy Preferences</h3>
          <p className="text-sm text-muted-foreground mb-4">
            We respect your privacy. Choose what data you&apos;re comfortable sharing with us.
          </p>

          <div className="space-y-3 mb-4">
            {CONSENT_OPTIONS.map((option) => (
              <div key={option.type} className="flex items-start gap-2">
                <Checkbox
                  id={option.type}
                  checked={consents[option.type] || false}
                  onCheckedChange={(checked) => handleConsentChange(option.type, checked as boolean)}
                />
                <label htmlFor={option.type} className="text-sm cursor-pointer flex-1">
                  <div className="font-medium">{option.label}</div>
                  <div className="text-muted-foreground text-xs">{option.description}</div>
                </label>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
            <Info className="h-3 w-3" />
            <span>You can change these preferences anytime in Settings → Privacy.</span>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSaveConsents} size="sm" className="flex-1">
              Save Preferences
            </Button>
            <Button onClick={handleDeclineAll} variant="outline" size="sm">
              Decline All
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

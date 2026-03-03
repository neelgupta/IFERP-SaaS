"use client"

import { AlertTriangle, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { DetectedViolation } from "@/lib/messaging/contact-detection"

interface ContactWarningProps {
  violations: DetectedViolation[]
  onDismiss?: () => void
  showDismiss?: boolean
}

const violationLabels: Record<string, string> = {
  EMAIL: "Email Address",
  PHONE: "Phone Number",
  SOCIAL_MEDIA: "Social Media Link",
  WHATSAPP: "WhatsApp Number",
  SKYPE: "Skype ID",
  OTHER: "Contact Information",
}

export function ContactWarning({ violations, onDismiss, showDismiss = false }: ContactWarningProps) {
  if (violations.length === 0) return null

  const groupedViolations = violations.reduce(
    (acc, v) => {
      if (!acc[v.type]) acc[v.type] = []
      acc[v.type].push(v.content)
      return acc
    },
    {} as Record<string, string[]>,
  )

  return (
    <Alert variant="destructive" className="bg-amber-50 border-amber-200 text-amber-800">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="flex items-center justify-between">
        <span>Contact information detected</span>
        {showDismiss && onDismiss && (
          <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2" onClick={onDismiss}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </AlertTitle>
      <AlertDescription className="mt-2">
        <p className="text-sm mb-2">
          The following contact information is not allowed in messages. Please remove before sending.
        </p>
        <div className="space-y-2">
          {Object.entries(groupedViolations).map(([type, contents]) => (
            <div key={type} className="flex items-start gap-2">
              <Badge variant="outline" className="bg-amber-100 border-amber-300 text-amber-700 text-xs shrink-0">
                {violationLabels[type] || type}
              </Badge>
              <span className="text-xs font-mono break-all">{contents.join(", ")}</span>
            </div>
          ))}
        </div>
        <p className="text-xs mt-3 text-amber-600">This attempt will be logged for compliance purposes.</p>
      </AlertDescription>
    </Alert>
  )
}

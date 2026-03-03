"use client"

import { Button } from "@/components/ui/button"

export function OnboardingStepPayment({
  organizationId,
  onComplete,
}: {
  organizationId: string
  onComplete: () => void
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Payment gateways have been pre-configured with test credentials. You can update these with your production keys
        in Admin Settings → Payment Gateways.
      </p>

      <div className="border rounded-lg p-4 space-y-2">
        <h3 className="font-medium">Pre-configured Gateways:</h3>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
          <li>Stripe (Test Mode)</li>
          <li>PayPal (Test Mode)</li>
          <li>Bank Transfer</li>
        </ul>
      </div>

      <Button onClick={onComplete} className="w-full">
        Continue
      </Button>
    </div>
  )
}

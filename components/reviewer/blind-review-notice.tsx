"use client"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { EyeOff, ShieldCheck } from "lucide-react"

export function BlindReviewNotice() {
  return (
    <Alert className="bg-blue-50 border-blue-200">
      <ShieldCheck className="h-4 w-4 text-blue-600" />
      <AlertTitle className="text-blue-800">Double-Blind Review</AlertTitle>
      <AlertDescription className="text-blue-700">
        This is a double-blind review. Author identities are hidden to ensure unbiased evaluation. Please evaluate the
        paper solely based on its scientific merit.
      </AlertDescription>
    </Alert>
  )
}

export function BlindReviewBadge() {
  return (
    <div className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
      <EyeOff className="h-3 w-3" />
      Blind Review
    </div>
  )
}

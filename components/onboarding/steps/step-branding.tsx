"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function OnboardingStepBranding({
  organizationId,
  onComplete,
}: {
  organizationId: string
  onComplete: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [primaryColor, setPrimaryColor] = useState("#3b82f6")
  const [secondaryColor, setSecondaryColor] = useState("#10b981")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      await fetch("/api/admin/organization/branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryColor,
          secondaryColor,
        }),
      })
      onComplete()
    } catch (error) {
      console.error("Failed to update branding:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-muted-foreground mb-4">
        Customize your brand colors. You can upload a logo and further customize later.
      </p>

      <div>
        <Label htmlFor="primaryColor">Primary Color</Label>
        <div className="flex gap-2">
          <Input
            id="primaryColor"
            type="color"
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-20 h-10"
          />
          <Input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} />
        </div>
      </div>

      <div>
        <Label htmlFor="secondaryColor">Secondary Color</Label>
        <div className="flex gap-2">
          <Input
            id="secondaryColor"
            type="color"
            value={secondaryColor}
            onChange={(e) => setSecondaryColor(e.target.value)}
            className="w-20 h-10"
          />
          <Input value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} />
        </div>
      </div>

      <div className="p-4 border rounded-lg" style={{ backgroundColor: primaryColor }}>
        <p className="text-white font-semibold">Preview: Primary Color</p>
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Saving..." : "Continue"}
      </Button>
    </form>
  )
}

"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Loader2, CheckCircle2, XCircle, Check } from "lucide-react"
import { getPrimaryModules, getAddonModules, type PlatformModule } from "@/lib/data/platform-modules"
import { cn } from "@/lib/utils"

export function OrganizationSignupForm() {
  const router = useRouter()
  const [step, setStep] = useState(1) // 1: Module Selection, 2: Organization Details, 3: Admin Account
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [subdomainCheck, setSubdomainCheck] = useState<"idle" | "checking" | "available" | "taken">("idle")

  const [selectedModules, setSelectedModules] = useState<string[]>([])
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])

  const [formData, setFormData] = useState({
    organizationName: "",
    subdomain: "",
    adminEmail: "",
    adminPassword: "",
    adminFirstName: "",
    adminLastName: "",
  })

  const primaryModules = getPrimaryModules()
  const addonModules = getAddonModules()

  const checkSubdomainAvailability = async (subdomain: string) => {
    if (!subdomain || subdomain.length < 3) {
      setSubdomainCheck("idle")
      return
    }

    setSubdomainCheck("checking")
    try {
      const response = await fetch(`/api/tenant/check-subdomain?subdomain=${subdomain}`)
      const data = await response.json()
      setSubdomainCheck(data.available ? "available" : "taken")
    } catch (err) {
      setSubdomainCheck("idle")
    }
  }

  const handleSubdomainChange = (value: string) => {
    const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, "")
    setFormData({ ...formData, subdomain: sanitized })

    const timeoutId = setTimeout(() => {
      checkSubdomainAvailability(sanitized)
    }, 500)

    return () => clearTimeout(timeoutId)
  }

  const toggleModule = (moduleId: string) => {
    if (selectedModules.includes(moduleId)) {
      setSelectedModules(selectedModules.filter((id) => id !== moduleId))
    } else {
      setSelectedModules([...selectedModules, moduleId])
    }
  }

  const toggleAddon = (addonId: string) => {
    if (selectedAddons.includes(addonId)) {
      setSelectedAddons(selectedAddons.filter((id) => id !== addonId))
    } else {
      setSelectedAddons([...selectedAddons, addonId])
    }
  }

  const calculateTotal = () => {
    let total = 0
    selectedModules.forEach((moduleId) => {
      const module = primaryModules.find((m) => m.id === moduleId)
      if (module) total += module.price
    })
    selectedAddons.forEach((addonId) => {
      const addon = addonModules.find((a) => a.id === addonId)
      if (addon) total += addon.price
    })
    return total
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const response = await fetch("/api/tenant/provision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          selectedModules: [...selectedModules, ...selectedAddons],
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create organization")
      }

      router.push(`/onboarding?orgId=${data.organizationId}`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {step === 1 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Choose Your Primary Module</CardTitle>
              <CardDescription>
                Select at least one primary module to get started. You can add more modules later.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {primaryModules.map((module) => (
                  <ModuleCard
                    key={module.id}
                    module={module}
                    selected={selectedModules.includes(module.id)}
                    onToggle={() => toggleModule(module.id)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedModules.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Add Optional Features</CardTitle>
                <CardDescription>Enhance your platform with additional modules</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  {addonModules
                    .filter((addon) => {
                      // Check if addon requirements are met
                      return addon.requiredModules.every((req) => selectedModules.includes(req))
                    })
                    .map((addon) => (
                      <ModuleCard
                        key={addon.id}
                        module={addon}
                        selected={selectedAddons.includes(addon.id)}
                        onToggle={() => toggleAddon(addon.id)}
                        isAddon
                      />
                    ))}
                </div>
                {addonModules.filter((addon) => addon.requiredModules.every((req) => selectedModules.includes(req)))
                  .length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No compatible add-ons available for your selected modules
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {selectedModules.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {selectedModules.map((moduleId) => {
                  const module = primaryModules.find((m) => m.id === moduleId)
                  if (!module) return null
                  return (
                    <div key={module.id} className="flex justify-between text-sm">
                      <span>{module.name}</span>
                      <span className="font-medium">${module.price}/month</span>
                    </div>
                  )
                })}
                {selectedAddons.map((addonId) => {
                  const addon = addonModules.find((a) => a.id === addonId)
                  if (!addon) return null
                  return (
                    <div key={addon.id} className="flex justify-between text-sm text-muted-foreground">
                      <span>{addon.name}</span>
                      <span className="font-medium">${addon.price}/month</span>
                    </div>
                  )
                })}
                <div className="border-t pt-2 flex justify-between font-bold">
                  <span>Total</span>
                  <span>${calculateTotal()}/month</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => setStep(2)}
                  disabled={selectedModules.length === 0}
                >
                  Continue to Organization Details
                </Button>
              </CardFooter>
            </Card>
          )}
        </>
      )}

      {/* Step 2: Organization Details */}
      {step === 2 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Organization Details</CardTitle>
              <CardDescription>Basic information about your organization</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="organizationName">Organization Name</Label>
                <Input
                  id="organizationName"
                  placeholder="ACME Conferences"
                  value={formData.organizationName}
                  onChange={(e) => setFormData({ ...formData, organizationName: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subdomain">Subdomain</Label>
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Input
                      id="subdomain"
                      placeholder="acme"
                      value={formData.subdomain}
                      onChange={(e) => handleSubdomainChange(e.target.value)}
                      required
                      minLength={3}
                      pattern="[a-z0-9-]+"
                    />
                    {subdomainCheck === "checking" && (
                      <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                    {subdomainCheck === "available" && (
                      <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-green-600" />
                    )}
                    {subdomainCheck === "taken" && <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-600" />}
                  </div>
                  <div className="flex items-center px-3 bg-muted rounded-md border">
                    <span className="text-sm text-muted-foreground">.iferp.ai</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  This will be your platform URL. Only lowercase letters, numbers, and hyphens allowed.
                </p>
              </div>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button type="button" variant="outline" className="w-full bg-transparent" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                type="button"
                className="w-full"
                onClick={() => setStep(3)}
                disabled={!formData.organizationName || !formData.subdomain || subdomainCheck !== "available"}
              >
                Continue to Admin Account
              </Button>
            </CardFooter>
          </Card>
        </>
      )}

      {/* Step 3: Admin Account */}
      {step === 3 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Admin Account</CardTitle>
              <CardDescription>Create your administrator account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="adminFirstName">First Name</Label>
                  <Input
                    id="adminFirstName"
                    value={formData.adminFirstName}
                    onChange={(e) => setFormData({ ...formData, adminFirstName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminLastName">Last Name</Label>
                  <Input
                    id="adminLastName"
                    value={formData.adminLastName}
                    onChange={(e) => setFormData({ ...formData, adminLastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminEmail">Email</Label>
                <Input
                  id="adminEmail"
                  type="email"
                  value={formData.adminEmail}
                  onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminPassword">Password</Label>
                <Input
                  id="adminPassword"
                  type="password"
                  value={formData.adminPassword}
                  onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                  required
                  minLength={8}
                />
                <p className="text-xs text-muted-foreground">Minimum 8 characters</p>
              </div>
            </CardContent>
          </Card>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2">
            <Button type="button" variant="outline" className="w-full bg-transparent" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Your Platform...
                </>
              ) : (
                "Create Organization"
              )}
            </Button>
          </div>
        </>
      )}
    </form>
  )
}

function ModuleCard({
  module,
  selected,
  onToggle,
  isAddon = false,
}: {
  module: PlatformModule
  selected: boolean
  onToggle: () => void
  isAddon?: boolean
}) {
  return (
    <Card
      className={cn("cursor-pointer transition-all hover:border-primary/50", selected && "border-primary bg-primary/5")}
      onClick={onToggle}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-base flex items-center gap-2">
              {module.name}
              {module.status === "BETA" && (
                <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">Beta</span>
              )}
            </CardTitle>
            <CardDescription className="mt-1.5">{module.description}</CardDescription>
          </div>
          <div
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors",
              selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/20",
            )}
          >
            {selected && <Check className="h-3 w-3" />}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold">${module.price}</span>
          <span className="text-sm text-muted-foreground">/month</span>
        </div>
        {module.requiredModules.length > 0 && (
          <p className="text-xs text-muted-foreground mt-2">Requires: {module.requiredModules.join(", ")}</p>
        )}
      </CardContent>
    </Card>
  )
}

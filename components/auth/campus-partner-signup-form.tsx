"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { Mail, User, Phone, Building2, MapPin, CheckCircle2 } from "lucide-react"
import { getPrice, getPricingZone, REGION_PRICING } from "@/lib/campus-partner/pricing"
import type { CampusPlan } from "@/lib/campus-partner/types"

const INSTITUTION_TYPES = ["UNIVERSITY", "COLLEGE", "INSTITUTE"]

const COUNTRIES = [
  "India",
  "USA",
  "UK",
  "Singapore",
  "Malaysia",
  "UAE",
  "Saudi Arabia",
  "Australia",
  "Canada",
  "Germany",
  "France",
  "Japan",
  "South Korea",
  "China",
  "Pakistan",
  "Bangladesh",
  "Sri Lanka",
  "South Africa",
  "Nigeria",
  "Kenya",
  "Egypt",
  "Other",
]

const PLANS: Array<{
  id: CampusPlan
  name: string
  description: string
  highlights: string[]
}> = [
  {
    id: "SPARK",
    name: "Campus Spark",
    description: "Perfect for getting started",
    highlights: ["5 Prime Memberships", "10 IFDP Seats", "5 Plagiarism Checks", "1 Academic Event"],
  },
  {
    id: "RISE",
    name: "Campus Rise",
    description: "Enhanced features for growth",
    highlights: ["10 Prime Memberships", "25 IFDP Seats", "10 Plagiarism Checks", "2 Academic Events", "1 Scholarship"],
  },
  {
    id: "EXCEL",
    name: "Campus Excel",
    description: "Advanced partnership benefits",
    highlights: [
      "20 Prime Memberships",
      "50 IFDP Seats",
      "20 Plagiarism Checks",
      "3 Academic Events",
      "Co-Host Opportunity",
    ],
  },
  {
    id: "GLOBAL",
    name: "Campus Global",
    description: "Complete partnership experience",
    highlights: [
      "30 Prime Memberships",
      "100 IFDP Seats",
      "30 Plagiarism Checks",
      "4 Academic Events",
      "2 Scholarships",
      "White-Label Solutions",
    ],
  },
]

export function CampusPartnerSignupForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    institutionName: "",
    institutionType: "UNIVERSITY",
    contactPersonName: "",
    contactPersonDesignation: "",
    email: "",
    phone: "",
    country: "India",
    state: "",
    plan: "SPARK" as CampusPlan,
    isTrial: false,
  })

  const pricingZone = getPricingZone(formData.country)
  const price = getPrice(formData.country, formData.plan)
  const pricing = REGION_PRICING[pricingZone]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/campus-partner/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Failed to submit application")
        setIsLoading(false)
        return
      }

      // Redirect to verification page
      router.push(`/campus-partner/application-success?id=${data.id}`)
    } catch (err) {
      setError("Failed to submit application. Please try again.")
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              {step === 1 ? "Institution Details" : step === 2 ? "Contact Information" : "Select Plan"}
            </CardTitle>
            <div className="text-sm text-muted-foreground">Step {step} of 3</div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="institutionName">Institution Name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="institutionName"
                    placeholder="Stanford University"
                    className="pl-10"
                    value={formData.institutionName}
                    onChange={(e) => setFormData({ ...formData, institutionName: e.target.value })}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="institutionType">Institution Type</Label>
                <select
                  id="institutionType"
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  value={formData.institutionType}
                  onChange={(e) => setFormData({ ...formData, institutionType: e.target.value })}
                  required
                  disabled={isLoading}
                >
                  {INSTITUTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0) + type.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <select
                    id="country"
                    className="w-full h-10 px-3 rounded-md border border-input bg-background"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    required
                    disabled={isLoading}
                  >
                    {COUNTRIES.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">State/Province</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="state"
                      placeholder="California"
                      className="pl-10"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contactPersonName">Contact Person Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="contactPersonName"
                    placeholder="Dr. John Smith"
                    className="pl-10"
                    value={formData.contactPersonName}
                    onChange={(e) => setFormData({ ...formData, contactPersonName: e.target.value })}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contactPersonDesignation">Designation</Label>
                <Input
                  id="contactPersonDesignation"
                  placeholder="Dean of Academic Affairs"
                  value={formData.contactPersonDesignation}
                  onChange={(e) => setFormData({ ...formData, contactPersonDesignation: e.target.value })}
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Official Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="dean@university.edu"
                    className="pl-10"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    className="pl-10"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-blue-900">14-Day Free Trial Available</p>
                    <p className="text-sm text-blue-700">
                      Start with a free trial. No payment required upfront. You can upgrade to a paid plan anytime.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isTrial}
                    onChange={(e) => setFormData({ ...formData, isTrial: e.target.checked })}
                    className="rounded border-input"
                  />
                  <span>Start with 14-day free trial</span>
                </Label>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {PLANS.map((plan) => {
                  const planPrice = pricing[plan.id]
                  const isSelected = formData.plan === plan.id

                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, plan: plan.id })}
                      className={`text-left p-4 rounded-lg border-2 transition-colors ${
                        isSelected ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                      }`}
                      disabled={isLoading}
                    >
                      <div className="space-y-3">
                        <div>
                          <h3 className="font-semibold text-lg">{plan.name}</h3>
                          <p className="text-sm text-muted-foreground">{plan.description}</p>
                        </div>

                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-bold">${planPrice}</span>
                          <span className="text-sm text-muted-foreground">/year</span>
                        </div>

                        <ul className="space-y-1.5">
                          {plan.highlights.map((highlight, i) => (
                            <li key={i} className="text-sm flex items-start gap-2">
                              <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>

                        {isSelected && (
                          <div className="pt-2">
                            <span className="text-sm font-medium text-primary">Selected</span>
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>

              {!formData.isTrial && (
                <div className="bg-muted rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Total Annual Cost</p>
                      <p className="text-sm text-muted-foreground">
                        {pricingZone === "ZONE_1"
                          ? "Southeast Asia & Africa pricing"
                          : pricingZone === "ZONE_2"
                            ? "MENA pricing"
                            : "Europe/Americas pricing"}
                      </p>
                    </div>
                    <p className="text-3xl font-bold">${price}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between">
          {step > 1 && (
            <Button type="button" variant="outline" onClick={() => setStep(step - 1)} disabled={isLoading}>
              Back
            </Button>
          )}

          <div className="flex-1" />

          {step < 3 ? (
            <Button type="button" onClick={() => setStep(step + 1)} disabled={isLoading}>
              Continue
            </Button>
          ) : (
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Submitting...
                </>
              ) : (
                "Submit Application"
              )}
            </Button>
          )}
        </CardFooter>
      </Card>

      <p className="text-xs text-center text-muted-foreground mt-4">
        By submitting this application, you agree to our{" "}
        <Link href="/terms" className="text-primary hover:underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-primary hover:underline">
          Privacy Policy
        </Link>
      </p>
    </form>
  )
}

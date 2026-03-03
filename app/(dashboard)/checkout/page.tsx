"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronsUpDown } from "lucide-react"
import { CreditCard } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { COUNTRIES } from "@/lib/constants/countries"
import { detectCurrency, type Currency } from "@/lib/services/currency-service"
import { useConferences } from "@/hooks/use-conferences"

// Inline SVG icons
const BuildingIcon = () => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
    />
  </svg>
)

const CreditCardIcon = () => (
  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
    />
  </svg>
)

const GlobeIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
    />
  </svg>
)

const CheckCircleIcon = () => (
  <svg className="h-4 w-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m6 2a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
    />
  </svg>
)

const ChevronDownIcon = () => (
  <svg className="h-4 w-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
)

const CheckIcon = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
)

// Demo data
const demoUser = {
  id: "demo-user",
  email: "demo@example.com",
  firstName: "Demo",
  lastName: "User",
  phone: "+1 234 567 8900", // User has phone saved in profile
  country: "India", // Default to India
  // Billing info from profile (could be empty if not saved before)
  billingInfo: {
    address: "",
    state: "",
    zipCode: "",
    organization: "",
  },
}



// Service pricing
const registrationPricing = {
  earlyBird: { USD: 250, INR: 18000 },
  regular: { USD: 350, INR: 25000 },
  student: { USD: 200, INR: 15000 },
  virtual: { USD: 150, INR: 10000 },
}

interface CartItem {
  id: string
  type: string
  name: string
  price: number
  quantity: number
}

// Country list for dropdown
const countries = COUNTRIES.map((c) => c.name)

export default function CheckoutPage() {
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { conferences: realConferences } = useConferences()
  const checkoutConferences = realConferences.map((c) => ({
    id: c.id,
    name: c.name,
    shortName: c.acronym,
    location: [c.city, c.country].filter(Boolean).join(", ") || "",
    dates: c.startDate ? new Date(c.startDate).toLocaleDateString() : "",
  }))
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [countryOpen, setCountryOpen] = useState(false)

  const [selectedConference, setSelectedConference] = useState<string>("")
  const [isConferenceLocked, setIsConferenceLocked] = useState(false)
  const [linkedPaperId, setLinkedPaperId] = useState<string | null>(null)
  const hasProcessedParams = useRef(false)
  const [registrationType, setRegistrationType] = useState<string>("earlyBird")
  const [paymentMethod, setPaymentMethod] = useState<string>("stripe")

  const [addOns, setAddOns] = useState({
    manuscriptEditing: false,
    plagiarismCheck: false,
    journalScopeMatching: false,
    proofreadingFormatting: false,
    peerReviewFeedback: false,
    submissionAssistance: false,
    publicationPathway: false,
  })

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const userHasPhone = Boolean(demoUser.phone && demoUser.phone.trim() !== "")

  const [billingInfo, setBillingInfo] = useState({
    firstName: demoUser.firstName,
    lastName: demoUser.lastName,
    email: demoUser.email,
    phone: demoUser.phone,
    address: demoUser.billingInfo?.address || "",
    state: demoUser.billingInfo?.state || "",
    zipCode: demoUser.billingInfo?.zipCode || "",
    country: demoUser.country || "India", // Default to India
    organization: demoUser.billingInfo?.organization || "",
  })

  const currency: Currency = detectCurrency(billingInfo.country)

  const effectivePaymentMethod = billingInfo.country === "India" ? "ccavenue" : "stripe"

  const saveCountryToProfile = async (country: string) => {
    try {
      const response = await fetch("/api/user/update-country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          updatedFrom: "checkout",
        }),
      })

      if (response.ok) {
        console.log("[v0] Country saved to profile:", country)
        toast({
          title: "Country updated",
          description: "Your country preference has been saved",
          duration: 2000,
        })
      }
    } catch (error) {
      console.error("[v0] Failed to save country:", error)
      // Don't block checkout if save fails, just log it
    }
  }

  const handleCountryChange = (newCountry: string) => {
    setBillingInfo({ ...billingInfo, country: newCountry })
    setCountryOpen(false)

    // Clear field error if present
    if (fieldErrors.country) {
      setFieldErrors({ ...fieldErrors, country: "" })
    }

    // Auto-save to profile (background)
    saveCountryToProfile(newCountry)
  }

  const saveBillingInfoToProfile = () => {
    console.log("Saving billing info to profile:", {
      phone: billingInfo.phone,
      address: billingInfo.address,
      state: billingInfo.state,
      zipCode: billingInfo.zipCode,
      country: billingInfo.country,
      organization: billingInfo.organization,
    })
  }

  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (!billingInfo.firstName) {
      errors.firstName = "First name is required"
    }
    if (!billingInfo.lastName) {
      errors.lastName = "Last name is required"
    }
    if (!billingInfo.email) {
      errors.email = "Email is required"
    }
    if (!billingInfo.phone) {
      errors.phone = "Phone is required"
    }
    if (!billingInfo.country) {
      errors.country = "Country is required"
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async () => {
    setError("")

    if (!selectedConference) {
      setError("Please select a conference")
      return
    }

    if (!validateForm()) {
      setError("Please fill in all required billing information")
      return
    }

    setIsLoading(true)

    saveBillingInfoToProfile()

    setTimeout(() => {
      setIsLoading(false)
      router.push("/payments/success?demo=true")
    }, 1500)
  }

  useEffect(() => {
    if (hasProcessedParams.current) return
    hasProcessedParams.current = true

    const conferenceIdFromUrl = searchParams.get("conferenceId")
    const conferenceNameFromUrl = searchParams.get("conferenceName")
    const paperIdFromUrl = searchParams.get("paperId")

    if (conferenceIdFromUrl || conferenceNameFromUrl) {
      const matchedConference = checkoutConferences.find(
        (c) =>
          c.id === conferenceIdFromUrl ||
          c.shortName === conferenceNameFromUrl ||
          c.name.toLowerCase().includes(conferenceNameFromUrl?.toLowerCase() || ""),
      )
      if (matchedConference) {
        setSelectedConference(matchedConference.id)
        setIsConferenceLocked(true)
      }
    }

    if (paperIdFromUrl) {
      setLinkedPaperId(paperIdFromUrl)
    }
  }, [searchParams])

  const cartItems: Array<{
    id: string
    type: string
    name: string
    price: number
    quantity: number
  }> = []

  if (selectedConference && registrationType) {
    const regPrice = registrationPricing[registrationType as keyof typeof registrationPricing][currency]
    cartItems.push({
      id: "registration",
      type: "registration",
      name: `Conference Registration (${registrationType.charAt(0).toUpperCase() + registrationType.slice(1)})`,
      price: regPrice,
      quantity: 1,
    })
  }

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const selectedAddOnServices = [
    { key: "manuscriptEditing", name: "Manuscript Editing" },
    { key: "plagiarismCheck", name: "Plagiarism Check + Detailed Report" },
    { key: "journalScopeMatching", name: "Journal Scope Matching" },
    { key: "proofreadingFormatting", name: "Proofreading + Formatting" },
    { key: "peerReviewFeedback", name: "Pre-submission Peer Review Feedback" },
    { key: "submissionAssistance", name: "Journal Submission Assistance" },
    { key: "publicationPathway", name: "Publication Pathway - Scopus/WoS" },
  ].filter((service) => addOns[service.key as keyof typeof addOns])

  return (
    <div className="container mx-auto px-4 py-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Checkout</h1>
        <p className="text-muted-foreground text-sm sm:text-base">Complete your registration and payment</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Conference Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <BuildingIcon />
                Conference Selection
              </CardTitle>
              <CardDescription>Select the conference you want to register for</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Conference</Label>
                <select
                  value={selectedConference}
                  onChange={(e) => setSelectedConference(e.target.value)}
                  disabled={isConferenceLocked}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a conference</option>
                  {checkoutConferences.map((conf) => (
                    <option key={conf.id} value={conf.id}>
                      {conf.shortName} - {conf.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label>Registration Type</Label>
                <RadioGroup
                  value={registrationType}
                  onValueChange={setRegistrationType}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-4"
                >
                  <div>
                    <RadioGroupItem value="earlyBird" id="earlyBird" className="peer sr-only" />
                    <Label
                      htmlFor="earlyBird"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary cursor-pointer"
                    >
                      <span className="font-semibold">Early Bird</span>
                      <span className="text-sm text-muted-foreground">
                        {currency} {registrationPricing.earlyBird[currency]}
                      </span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="regular" id="regular" className="peer sr-only" />
                    <Label
                      htmlFor="regular"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary cursor-pointer"
                    >
                      <span className="font-semibold">Regular</span>
                      <span className="text-sm text-muted-foreground">
                        {currency} {registrationPricing.regular[currency]}
                      </span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="student" id="student" className="peer sr-only" />
                    <Label
                      htmlFor="student"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary cursor-pointer"
                    >
                      <span className="font-semibold">Student</span>
                      <span className="text-sm text-muted-foreground">
                        {currency} {registrationPricing.student[currency]}
                      </span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="virtual" id="virtual" className="peer sr-only" />
                    <Label
                      htmlFor="virtual"
                      className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary cursor-pointer"
                    >
                      <span className="font-semibold">Virtual</span>
                      <span className="text-sm text-muted-foreground">
                        {currency} {registrationPricing.virtual[currency]}
                      </span>
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </CardContent>
          </Card>

          {/* Add-ons */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg sm:text-xl">Add-ons</CardTitle>
              <CardDescription>Select additional services</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="manuscript-editing"
                  checked={addOns.manuscriptEditing}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, manuscriptEditing: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="manuscript-editing" className="cursor-pointer font-medium">
                    Manuscript Editing
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="plagiarism-check"
                  checked={addOns.plagiarismCheck}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, plagiarismCheck: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="plagiarism-check" className="cursor-pointer font-medium">
                    Plagiarism Check + Detailed Report
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="journal-scope"
                  checked={addOns.journalScopeMatching}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, journalScopeMatching: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="journal-scope" className="cursor-pointer font-medium">
                    Journal Scope Matching
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="proofreading"
                  checked={addOns.proofreadingFormatting}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, proofreadingFormatting: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="proofreading" className="cursor-pointer font-medium">
                    Proofreading + Formatting
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="peer-review"
                  checked={addOns.peerReviewFeedback}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, peerReviewFeedback: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="peer-review" className="cursor-pointer font-medium">
                    Pre-submission Peer Review Feedback
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="submission-assistance"
                  checked={addOns.submissionAssistance}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, submissionAssistance: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="submission-assistance" className="cursor-pointer font-medium">
                    Journal Submission Assistance
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <Checkbox
                  id="publication-pathway"
                  checked={addOns.publicationPathway}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, publicationPathway: !!checked })}
                />
                <div className="flex-1">
                  <Label htmlFor="publication-pathway" className="cursor-pointer font-medium">
                    Publication Pathway - Scopus/WoS
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    This service has an additional fee. A quote will be provided later.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Billing Information */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-6">
              <CreditCard className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold">Billing Information</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="firstName"
                  placeholder="Enter your first name"
                  value={billingInfo.firstName}
                  onChange={(e) => setBillingInfo({ ...billingInfo, firstName: e.target.value })}
                  className={fieldErrors.firstName ? "border-red-500" : ""}
                />
                {fieldErrors.firstName && <p className="text-sm text-red-500 mt-1">{fieldErrors.firstName}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="lastName"
                  placeholder="Enter your last name"
                  value={billingInfo.lastName}
                  onChange={(e) => setBillingInfo({ ...billingInfo, lastName: e.target.value })}
                  className={fieldErrors.lastName ? "border-red-500" : ""}
                />
                {fieldErrors.lastName && <p className="text-sm text-red-500 mt-1">{fieldErrors.lastName}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  placeholder="Enter your email"
                  value={billingInfo.email}
                  onChange={(e) => setBillingInfo({ ...billingInfo, email: e.target.value })}
                  className={fieldErrors.email ? "border-red-500" : ""}
                />
                {fieldErrors.email && <p className="text-sm text-red-500 mt-1">{fieldErrors.email}</p>}
              </div>
              {!userHasPhone && (
                <div className="space-y-2">
                  <Label htmlFor="phone">
                    Phone <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="phone"
                    value={billingInfo.phone}
                    onChange={(e) => {
                      setBillingInfo({ ...billingInfo, phone: e.target.value })
                      if (fieldErrors.phone) {
                        setFieldErrors({ ...fieldErrors, phone: "" })
                      }
                    }}
                    placeholder="+1 (555) 123-4567"
                    className={fieldErrors.phone ? "border-red-500" : ""}
                  />
                  {fieldErrors.phone && <p className="text-sm text-red-500">{fieldErrors.phone}</p>}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="address">
                  Address <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="address"
                  placeholder="Enter your billing address"
                  value={billingInfo.address}
                  onChange={(e) => {
                    setBillingInfo({ ...billingInfo, address: e.target.value })
                    if (fieldErrors.address) {
                      setFieldErrors({ ...fieldErrors, address: "" })
                    }
                  }}
                  className={fieldErrors.address ? "border-red-500" : ""}
                />
                {fieldErrors.address && <p className="text-sm text-red-500">{fieldErrors.address}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="state">
                    State / Province <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="state"
                    placeholder="Enter state"
                    value={billingInfo.state}
                    onChange={(e) => {
                      setBillingInfo({ ...billingInfo, state: e.target.value })
                      if (fieldErrors.state) {
                        setFieldErrors({ ...fieldErrors, state: "" })
                      }
                    }}
                    className={fieldErrors.state ? "border-red-500" : ""}
                  />
                  {fieldErrors.state && <p className="text-sm text-red-500">{fieldErrors.state}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">
                    Zip / Postal Code <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="zipCode"
                    placeholder="Enter zip code"
                    value={billingInfo.zipCode}
                    onChange={(e) => {
                      setBillingInfo({ ...billingInfo, zipCode: e.target.value })
                      if (fieldErrors.zipCode) {
                        setFieldErrors({ ...fieldErrors, zipCode: "" })
                      }
                    }}
                    className={fieldErrors.zipCode ? "border-red-500" : ""}
                  />
                  {fieldErrors.zipCode && <p className="text-sm text-red-500">{fieldErrors.zipCode}</p>}
                </div>
              </div>

              {/* Country Selection */}
              <div className="md:col-span-2">
                <Label htmlFor="country" className="flex items-center gap-1">
                  Country
                  <span className="text-red-500">*</span>
                </Label>
                <Popover open={countryOpen} onOpenChange={setCountryOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={countryOpen}
                      className={`w-full justify-between ${fieldErrors.country ? "border-red-500" : ""}`}
                    >
                      {billingInfo.country || "Select country..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                    <Command>
                      <CommandInput placeholder="Search country..." />
                      <CommandList>
                        <CommandEmpty>No country found.</CommandEmpty>
                        <CommandGroup>
                          {countries.map((country) => (
                            <CommandItem
                              key={country}
                              value={country}
                              onSelect={(value) => {
                                handleCountryChange(value)
                              }}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${
                                  billingInfo.country === country ? "opacity-100" : "opacity-0"
                                }`}
                              />
                              {country}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {fieldErrors.country && <p className="text-sm text-red-500 mt-1">{fieldErrors.country}</p>}
                <p className="text-sm text-muted-foreground mt-1">This affects your currency and payment options</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="organization">Organization (Optional)</Label>
                <Input
                  id="organization"
                  placeholder="Enter your organization"
                  value={billingInfo.organization}
                  onChange={(e) => setBillingInfo({ ...billingInfo, organization: e.target.value })}
                />
              </div>
            </div>
          </Card>

          {/* Payment Method */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <CreditCardIcon />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg border bg-card">
                {billingInfo.country === "India" ? (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <CreditCardIcon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">CCAvenue</span>
                        <Badge variant="secondary">India</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">Credit/Debit Card, Net Banking, UPI, Wallets</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <CreditCardIcon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Stripe</span>
                        <Badge variant="secondary">International</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">Credit/Debit Card, Apple Pay, Google Pay</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-4">
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

              {cartItems.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No items selected</p>
              ) : (
                <>
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.name}
                        {item.quantity > 1 && ` x ${item.quantity}`}
                      </span>
                      <span>
                        {currency} {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}

                  {selectedAddOnServices.length > 0 && (
                    <>
                      <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                        <span>Currency:</span>
                        <Badge variant="secondary">{currency}</Badge>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Additional Services
                        </p>
                        {selectedAddOnServices.map((service) => (
                          <div key={service.key} className="flex justify-between text-sm">
                            <span className="text-muted-foreground">{service.name}</span>
                            <span className="text-xs italic text-muted-foreground">Quote pending</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                    <span>Currency:</span>
                    <Badge variant="secondary">{currency}</Badge>
                  </div>
                  <div className="flex justify-between font-medium text-lg">
                    <span>Total</span>
                    <span>
                      {currency} {total.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </Card>

            <Button className="w-full" size="lg" onClick={handleSubmit} disabled={isLoading || cartItems.length === 0}>
              {isLoading ? "Processing..." : `Pay ${currency} ${total.toFixed(2)}`}
            </Button>

            <div className="text-center text-xs text-muted-foreground space-y-2 mt-6">
              <div className="flex items-center justify-center gap-2">
                <CheckCircleIcon />
                <span>Secure payment processing</span>
              </div>
              <p>By proceeding, you agree to our Terms of Service and Refund Policy.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

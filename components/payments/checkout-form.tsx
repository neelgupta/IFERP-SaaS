"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { CreditCard, Building2, Globe, CheckCircle2 } from "lucide-react"
import type { CartItem } from "@/lib/payment"
import { servicePricing } from "@/lib/payment"

interface CheckoutFormProps {
  user: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
    phone: string | null
    country: string | null
  } | null
  conferences: {
    id: string
    name: string
    shortName: string
    startDate: Date | null
    endDate: Date | null
  }[]
}

export function CheckoutForm({ user, conferences }: CheckoutFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)

  const [selectedConference, setSelectedConference] = useState<string>("")
  const [registrationType, setRegistrationType] = useState<string>("regular")
  const [currency, setCurrency] = useState<"USD" | "INR">("USD")
  const [paymentMethod, setPaymentMethod] = useState<string>("ccavenue")

  const [addOns, setAddOns] = useState({
    publication: false,
    expressPublication: false,
    printedCertificate: false,
    extraPages: 0,
  })

  const [billingInfo, setBillingInfo] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    country: user?.country || "",
    organization: "",
  })

  // Calculate cart items
  const cartItems: CartItem[] = []

  if (selectedConference && registrationType) {
    const regPrice = servicePricing.registration[registrationType as keyof typeof servicePricing.registration]
    if (regPrice) {
      cartItems.push({
        id: "registration",
        type: "conference_pass",
        name: `Conference Registration (${registrationType.charAt(0).toUpperCase() + registrationType.slice(1)})`,
        price: regPrice[currency],
        quantity: 1,
        metadata: { ticketType: registrationType, conferenceId: selectedConference },
      })
    }
  }

  if (addOns.publication) {
    const pubPrice = addOns.expressPublication
      ? servicePricing.publication.express[currency]
      : servicePricing.publication.standard[currency]
    cartItems.push({
      id: "publication",
      type: "publication",
      name: addOns.expressPublication ? "Express Publication Fee" : "Standard Publication Fee",
      price: pubPrice,
      quantity: 1,
    })
  }

  if (addOns.printedCertificate) {
    cartItems.push({
      id: "certificate",
      type: "certificate",
      name: "Printed Certificate",
      price: servicePricing.certificate.printed[currency],
      quantity: 1,
    })
  }

  if (addOns.extraPages > 0) {
    cartItems.push({
      id: "extra_pages",
      type: "extra_pages",
      name: `Extra Pages (${addOns.extraPages})`,
      price: servicePricing.extraPages.perPage[currency],
      quantity: addOns.extraPages,
    })
  }

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const handleSubmit = async () => {
    if (!selectedConference) {
      toast({ title: "Error", description: "Please select a conference", variant: "destructive" })
      return
    }

    if (cartItems.length === 0) {
      toast({ title: "Error", description: "Please select at least one item", variant: "destructive" })
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch("/api/payments/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conferenceId: selectedConference,
          items: cartItems,
          currency,
          paymentMethod,
          billingInfo,
        }),
      })

      const data = await response.json()

      if (!response.ok) throw new Error(data.error)

      // Redirect to payment gateway or success page
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl
      } else {
        router.push(`/payments/${data.paymentId}?status=pending`)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create payment",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        {/* Conference Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Conference Selection
            </CardTitle>
            <CardDescription>Select the conference you want to register for</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Conference</Label>
              <Select value={selectedConference} onValueChange={setSelectedConference}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a conference" />
                </SelectTrigger>
                <SelectContent>
                  {conferences.map((conf) => (
                    <SelectItem key={conf.id} value={conf.id}>
                      {conf.shortName} - {conf.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Registration Type</Label>
              <RadioGroup
                value={registrationType}
                onValueChange={setRegistrationType}
                className="grid grid-cols-3 gap-4"
              >
                <div>
                  <RadioGroupItem value="regular" id="regular" className="peer sr-only" />
                  <Label
                    htmlFor="regular"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary cursor-pointer"
                  >
                    <span className="font-semibold">Regular</span>
                    <span className="text-sm text-muted-foreground">
                      {currency} {servicePricing.registration.regular[currency]}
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
                      {currency} {servicePricing.registration.student[currency]}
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
                      {currency} {servicePricing.registration.virtual[currency]}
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
            <CardTitle>Add-ons</CardTitle>
            <CardDescription>Select additional services</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="publication"
                  checked={addOns.publication}
                  onCheckedChange={(checked) =>
                    setAddOns({ ...addOns, publication: !!checked, expressPublication: false })
                  }
                />
                <div>
                  <Label htmlFor="publication" className="cursor-pointer">
                    Publication Fee
                  </Label>
                  <p className="text-sm text-muted-foreground">Include your paper in the proceedings</p>
                </div>
              </div>
              <span className="font-medium">
                {currency} {servicePricing.publication.standard[currency]}
              </span>
            </div>

            {addOns.publication && (
              <div className="flex items-center justify-between p-4 rounded-lg border ml-6">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="express"
                    checked={addOns.expressPublication}
                    onCheckedChange={(checked) => setAddOns({ ...addOns, expressPublication: !!checked })}
                  />
                  <div>
                    <Label htmlFor="express" className="cursor-pointer">
                      Express Publication
                    </Label>
                    <p className="text-sm text-muted-foreground">Priority processing within 2 weeks</p>
                  </div>
                </div>
                <span className="font-medium">
                  +{currency}{" "}
                  {servicePricing.publication.express[currency] - servicePricing.publication.standard[currency]}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="printed-cert"
                  checked={addOns.printedCertificate}
                  onCheckedChange={(checked) => setAddOns({ ...addOns, printedCertificate: !!checked })}
                />
                <div>
                  <Label htmlFor="printed-cert" className="cursor-pointer">
                    Printed Certificate
                  </Label>
                  <p className="text-sm text-muted-foreground">Physical certificate mailed to your address</p>
                </div>
              </div>
              <span className="font-medium">
                {currency} {servicePricing.certificate.printed[currency]}
              </span>
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex-1">
                <Label>Extra Pages</Label>
                <p className="text-sm text-muted-foreground">
                  {currency} {servicePricing.extraPages.perPage[currency]} per page
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 bg-transparent"
                  onClick={() => setAddOns({ ...addOns, extraPages: Math.max(0, addOns.extraPages - 1) })}
                >
                  -
                </Button>
                <span className="w-8 text-center">{addOns.extraPages}</span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 bg-transparent"
                  onClick={() => setAddOns({ ...addOns, extraPages: addOns.extraPages + 1 })}
                >
                  +
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Billing Information */}
        <Card>
          <CardHeader>
            <CardTitle>Billing Information</CardTitle>
            <CardDescription>Enter your billing details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={billingInfo.firstName}
                  onChange={(e) => setBillingInfo({ ...billingInfo, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={billingInfo.lastName}
                  onChange={(e) => setBillingInfo({ ...billingInfo, lastName: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={billingInfo.email}
                onChange={(e) => setBillingInfo({ ...billingInfo, email: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={billingInfo.phone}
                  onChange={(e) => setBillingInfo({ ...billingInfo, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  value={billingInfo.country}
                  onChange={(e) => setBillingInfo({ ...billingInfo, country: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="organization">Organization</Label>
              <Input
                id="organization"
                value={billingInfo.organization}
                onChange={(e) => setBillingInfo({ ...billingInfo, organization: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Method
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 mb-4">
              <Label>Currency:</Label>
              <RadioGroup
                value={currency}
                onValueChange={(v) => setCurrency(v as "USD" | "INR")}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="USD" id="usd" />
                  <Label htmlFor="usd" className="cursor-pointer flex items-center gap-1">
                    <Globe className="h-4 w-4" /> USD
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="INR" id="inr" />
                  <Label htmlFor="inr" className="cursor-pointer flex items-center gap-1">
                    <span className="text-lg">₹</span> INR
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-3">
              <div className="flex items-center space-x-3 p-4 rounded-lg border cursor-pointer hover:bg-muted/50">
                <RadioGroupItem value="ccavenue" id="ccavenue" />
                <Label htmlFor="ccavenue" className="flex-1 cursor-pointer">
                  <span className="font-medium">CCAvenue</span>
                  <p className="text-sm text-muted-foreground">Credit/Debit Card, Net Banking, UPI, Wallets</p>
                </Label>
                <Badge variant="secondary">Recommended</Badge>
              </div>
              <div className="flex items-center space-x-3 p-4 rounded-lg border cursor-pointer hover:bg-muted/50">
                <RadioGroupItem value="bank_transfer" id="bank_transfer" />
                <Label htmlFor="bank_transfer" className="flex-1 cursor-pointer">
                  <span className="font-medium">Bank Transfer</span>
                  <p className="text-sm text-muted-foreground">Manual bank transfer (2-3 business days)</p>
                </Label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>
      </div>

      {/* Order Summary Sidebar */}
      <div className="lg:col-span-1">
        <div className="sticky top-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  <Separator />
                  <div className="flex justify-between font-medium text-lg">
                    <span>Total</span>
                    <span>
                      {currency} {total.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Button className="w-full" size="lg" onClick={handleSubmit} disabled={isLoading || cartItems.length === 0}>
            {isLoading ? "Processing..." : `Pay ${currency} ${total.toFixed(2)}`}
          </Button>

          <div className="text-center text-xs text-muted-foreground space-y-2">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span>Secure payment processing</span>
            </div>
            <p>By proceeding, you agree to our Terms of Service and Refund Policy.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

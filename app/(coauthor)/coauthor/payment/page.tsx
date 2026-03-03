"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import {
  Loader2,
  CreditCard,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Building,
  Shield,
} from "lucide-react"

interface Category {
  id: string
  name: string
  description: string | null
  price: number
  earlyBirdPrice: number | null
  earlyBirdDeadline: string | null
  currency: string
  categoryType: string
  allowedForPaperPresentation: boolean
}

function CoAuthorPaymentContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const submissionId = searchParams.get("submission")

  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [paymentMethod, setPaymentMethod] = useState<string>("ccavenue")
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [billingInfo, setBillingInfo] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  })

  useEffect(() => {
    if (!submissionId) {
      router.push("/coauthor/dashboard")
      return
    }
    fetchCategories()
  }, [submissionId])

  const getSessionToken = () => {
    return localStorage.getItem("coauthor_session")
  }

  const fetchCategories = async () => {
    try {
      const token = getSessionToken()
      if (!token) {
        router.push("/")
        return
      }

      const response = await fetch(`/api/coauthor/submissions/${submissionId}/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/")
          return
        }
        throw new Error("Failed to fetch categories")
      }

      const data = await response.json()
      setCategories(data.categories || [])

      // Auto-select first category that allows paper presentation
      const paperCategory = data.categories?.find((c: Category) => c.allowedForPaperPresentation)
      if (paperCategory) {
        setSelectedCategory(paperCategory.id)
      } else if (data.categories?.length > 0) {
        setSelectedCategory(data.categories[0].id)
      }
    } catch (err) {
      setError("Failed to load registration categories")
    } finally {
      setLoading(false)
    }
  }

  const getPrice = (category: Category) => {
    const isEarlyBird =
      category.earlyBirdPrice &&
      category.earlyBirdDeadline &&
      new Date(category.earlyBirdDeadline) > new Date()
    return {
      amount: isEarlyBird ? Number(category.earlyBirdPrice) : Number(category.price),
      isEarlyBird,
    }
  }

  const selectedCategoryData = categories.find((c) => c.id === selectedCategory)
  const priceInfo = selectedCategoryData ? getPrice(selectedCategoryData) : null

  const handlePayment = async () => {
    if (!selectedCategory || !submissionId) return

    setProcessing(true)
    setError(null)

    try {
      const token = getSessionToken()
      if (!token) {
        router.push("/")
        return
      }

      const response = await fetch(`/api/coauthor/submissions/${submissionId}/payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          registrationCategoryId: selectedCategory,
          paymentMethod,
          billingInfo,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Payment failed")
      }

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl
      } else if (paymentMethod === "bank_transfer") {
        router.push(`/coauthor/dashboard?payment=pending&orderId=${data.orderId}`)
      } else {
        router.push("/coauthor/dashboard?payment=success")
      }
    } catch (err: any) {
      setError(err.message || "Failed to process payment")
      setProcessing(false)
    }
  }

  if (!submissionId) {
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading payment details...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Button
          variant="ghost"
          onClick={() => router.push("/coauthor/dashboard")}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conference Registration Payment</h1>
          <p className="text-muted-foreground mt-1">
            Complete your payment to confirm participation
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Registration Category Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Select Registration Category</CardTitle>
            <CardDescription>Choose the category that applies to you</CardDescription>
          </CardHeader>
          <CardContent>
            {categories.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">
                No registration categories available for this conference.
              </p>
            ) : (
              <RadioGroup
                value={selectedCategory}
                onValueChange={setSelectedCategory}
                className="space-y-3"
              >
                {categories.map((category) => {
                  const { amount, isEarlyBird } = getPrice(category)
                  return (
                    <label
                      key={category.id}
                      className={`flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedCategory === category.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <RadioGroupItem value={category.id} className="mt-1" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{category.name}</span>
                            {category.allowedForPaperPresentation && (
                              <Badge variant="secondary" className="text-xs">
                                Paper Presentation
                              </Badge>
                            )}
                            {isEarlyBird && (
                              <Badge className="bg-green-100 text-green-800 text-xs">
                                Early Bird
                              </Badge>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-bold">
                              {category.currency || "INR"} {amount.toLocaleString()}
                            </span>
                            {isEarlyBird && (
                              <p className="text-xs text-muted-foreground line-through">
                                {category.currency || "INR"} {Number(category.price).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                        {category.description && (
                          <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
                        )}
                      </div>
                    </label>
                  )
                })}
              </RadioGroup>
            )}
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={paymentMethod}
              onValueChange={setPaymentMethod}
              className="space-y-3"
            >
              <label
                className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                  paymentMethod === "ccavenue"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <RadioGroupItem value="ccavenue" />
                <CreditCard className="h-5 w-5 text-muted-foreground" />
                <div>
                  <span className="font-medium">Online Payment (CCAvenue)</span>
                  <p className="text-sm text-muted-foreground">
                    Credit/Debit Card, UPI, Net Banking
                  </p>
                </div>
              </label>
              <label
                className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                  paymentMethod === "bank_transfer"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <RadioGroupItem value="bank_transfer" />
                <Building className="h-5 w-5 text-muted-foreground" />
                <div>
                  <span className="font-medium">Bank Transfer (NEFT/RTGS)</span>
                  <p className="text-sm text-muted-foreground">
                    Manual bank transfer with reference number
                  </p>
                </div>
              </label>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Billing Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Billing Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="Enter your full name"
                  value={billingInfo.name}
                  onChange={(e) => setBillingInfo({ ...billingInfo, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={billingInfo.email}
                  onChange={(e) => setBillingInfo({ ...billingInfo, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="Enter your phone number"
                  value={billingInfo.phone}
                  onChange={(e) => setBillingInfo({ ...billingInfo, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="Enter your address"
                  value={billingInfo.address}
                  onChange={(e) => setBillingInfo({ ...billingInfo, address: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        {priceInfo && selectedCategoryData && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{selectedCategoryData.name}</span>
                  <span>
                    {selectedCategoryData.currency || "INR"} {priceInfo.amount.toLocaleString()}
                  </span>
                </div>
                {priceInfo.isEarlyBird && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Early Bird Discount</span>
                    <span>
                      -
                      {selectedCategoryData.currency || "INR"}{" "}
                      {(Number(selectedCategoryData.price) - priceInfo.amount).toLocaleString()}
                    </span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>
                    {selectedCategoryData.currency || "INR"} {priceInfo.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pay Button */}
        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            className="w-full"
            onClick={handlePayment}
            disabled={processing || !selectedCategory || categories.length === 0}
          >
            {processing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4 mr-2" />
                Pay {priceInfo ? `${selectedCategoryData?.currency || "INR"} ${priceInfo.amount.toLocaleString()}` : ""}
              </>
            )}
          </Button>
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Shield className="h-3 w-3" />
            <span>Secure payment processing</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CoAuthorPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading payment details...</p>
          </div>
        </div>
      }
    >
      <CoAuthorPaymentContent />
    </Suspense>
  )
}

"use client"

import { CheckCircle2, Download, Mail, MessageCircle, Calendar, Clock, MapPin, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import type { RegistrationFormData, ConferenceData, RegistrationCategory } from "../types"

interface RegistrationSuccessProps {
  formData: RegistrationFormData
  conference: ConferenceData | null
  selectedCategory: RegistrationCategory | null
  registrationId: string
  totalAmount: number
  currency: string
  currentTier: string
}

function formatPrice(amount: number, currency: string) {
  if (currency === "USD") return `$${amount.toLocaleString()}`
  return `₹${amount.toLocaleString()}`
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
}

function formatDateShort(dateStr: string) {
  const d = new Date(dateStr)
  return { day: d.getDate(), month: d.toLocaleDateString("en-IN", { month: "short" }), year: d.getFullYear() }
}

// Placeholder upcoming conferences for sidebar
const upcomingConferences = [
  {
    title: "Research And Innovation For Sustainable Development",
    date: "27-July-2026",
    time: "5pm - 6:30am",
    location: "Surat, India",
  },
  {
    title: "International Conference on AI & Machine Learning",
    date: "15-August-2026",
    time: "9am - 5pm",
    location: "Chennai, India",
  },
  {
    title: "World Summit on Data Science & Analytics",
    date: "10-September-2026",
    time: "10am - 6pm",
    location: "Mumbai, India",
  },
]

export function RegistrationSuccess({
  formData,
  conference,
  selectedCategory,
  registrationId,
  totalAmount,
  currency,
  currentTier,
}: RegistrationSuccessProps) {
  const confDate = conference?.startDate ? formatDateShort(conference.startDate) : null
  const confEndDate = conference?.endDate ? formatDate(conference.endDate) : null
  const tierLabel = currentTier.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
  const paymentMethodLabel = formData.paymentMethod === "ccavenue" ? "CCAvenue" : "PayPal"

  return (
    <div className="min-h-screen bg-background">
      {/* Conference Header */}
      <div className="border-b bg-background px-6 py-4">
        <h1 className="text-lg font-bold text-foreground">{conference?.name || "Conference"}</h1>
        <p className="text-sm text-muted-foreground">{conference?.shortDescription || conference?.description || ""}</p>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content - Left Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Success Header */}
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-10 w-10 text-green-600" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-foreground text-balance">Registration Successful!</h2>
            <p className="text-muted-foreground">
              We{"'"}ve sent a confirmation to <span className="font-medium text-foreground">{formData.email}</span>
            </p>
          </div>

          {/* Conference Entry Pass */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground">Your Conference Entry Pass</h3>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-start gap-5">
                  {/* Date Badge */}
                  {confDate && (
                    <div className="flex flex-col items-center justify-center border-2 border-foreground rounded-lg px-3 py-2 min-w-[70px]">
                      <span className="text-2xl font-bold text-foreground leading-tight">{confDate.day}</span>
                      <span className="text-xs font-medium text-foreground">{confDate.month}</span>
                      <span className="text-xs text-muted-foreground">{confDate.year}</span>
                    </div>
                  )}
                  {/* Conference Info */}
                  <div className="flex-1 space-y-1">
                    <p className="font-semibold text-foreground">{formData.fullName}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span>9am - 5pm</span>
                    </div>
                    <p className="text-sm text-muted-foreground">({conference?.name})</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{[conference?.venue, conference?.city, conference?.country].filter(Boolean).join(", ") || "Venue TBD"}</span>
                    </div>
                  </div>
                  {/* Click to View */}
                  <span className="text-sm text-muted-foreground hover:text-foreground cursor-pointer whitespace-nowrap">Click to View</span>
                </div>
              </CardContent>
            </Card>
            {/* Pass Actions */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <button className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Download className="h-3.5 w-3.5" />
                Download Pass
              </button>
              <span className="text-border">|</span>
              <button className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Mail className="h-3.5 w-3.5" />
                Send to Email
              </button>
              <span className="text-border">|</span>
              <button className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <MessageCircle className="h-3.5 w-3.5" />
                Send to WhatsApp
              </button>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground">Payment Summary</h3>
            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registration ID</span>
                  <span className="font-mono font-medium text-foreground">{registrationId}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span className="font-medium text-foreground">{formData.categoryName || selectedCategory?.name || "—"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Participants</span>
                  <span className="font-medium text-foreground">{formData.groupSize}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-medium text-foreground">{paymentMethodLabel}</span>
                </div>
                <Separator />
                <div className="flex justify-between items-baseline pt-1">
                  <span className="font-semibold text-foreground">Total Paid</span>
                  <span className="text-xl font-bold text-foreground">{formatPrice(totalAmount, currency)}</span>
                </div>
              </CardContent>
            </Card>
            {/* Invoice Actions */}
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <button className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Download className="h-3.5 w-3.5" />
                Download Invoice
              </button>
              <span className="text-border">|</span>
              <button className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Mail className="h-3.5 w-3.5" />
                Send to Email
              </button>
              <span className="text-border">|</span>
              <button className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                <MessageCircle className="h-3.5 w-3.5" />
                Send to WhatsApp
              </button>
            </div>
          </div>

          {/* What you can do after */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-foreground">What you can do after the conference</h3>
            <Card>
              <CardContent className="p-5">
                <ul className="space-y-2.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground shrink-0" />
                    Download your participation certificate once the conference is completed
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground shrink-0" />
                    Access your conference pass and invoice anytime, anywhere
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground shrink-0" />
                    Track certificate status easily from your dashboard
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground shrink-0" />
                    Explore and register for other upcoming conferences
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground shrink-0" />
                    Discover additional benefits and offers available to participants
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Track Progress Button */}
          <Button className="bg-foreground text-background hover:bg-foreground/90">
            Track Progress
          </Button>
        </div>

        {/* Right Column - Upcoming Conferences */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Upcoming Conferences</h3>
            <button className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {upcomingConferences.map((conf, i) => (
              <Card key={i} className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4 space-y-2">
                  <h4 className="font-medium text-foreground text-sm leading-snug line-clamp-2">{conf.title}</h4>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {conf.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {conf.time}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {conf.location}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <button className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto">
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}

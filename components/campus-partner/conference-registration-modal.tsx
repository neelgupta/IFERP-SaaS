"use client"

import { useState } from "react"
import type { CampusPlan, BenefitType } from "@/lib/campus-partner/types"
import { Calendar, MapPin, Users, Percent, CheckCircle, AlertCircle, CreditCard } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useBenefitAllocation, type BenefitUsage } from "@/hooks/use-campus-partner-benefits"
import { format } from "date-fns"

interface Conference {
  id: string
  name: string
  shortName: string
  startDate: string
  endDate: string
  location: string
  campusPartnerDiscount?: number
  pricing?: {
    earlyBird: { INR: number; USD: number }
    regular: { INR: number; USD: number }
    late: { INR: number; USD: number }
  }
}

interface Faculty {
  id: string
  name: string
  email: string
  department: string
}

interface Student {
  id: string
  name: string
  email: string
  program: string
}

interface ConferenceRegistrationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conference: Conference
  plan: CampusPlan
  benefitUsage: BenefitUsage[]
  faculty: Faculty[]
  students: Student[]
  onRegister: (data: {
    conferenceId: string
    participantType: "faculty" | "student"
    participantId: string
    originalPrice: number
    discountedPrice: number
    discountApplied: number
  }) => Promise<void>
}

export function ConferenceRegistrationModal({
  open,
  onOpenChange,
  conference,
  plan,
  benefitUsage,
  faculty,
  students,
  onRegister,
}: ConferenceRegistrationModalProps) {
  const [participantType, setParticipantType] = useState<"faculty" | "student">("faculty")
  const [selectedParticipant, setSelectedParticipant] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registrationSuccess, setRegistrationSuccess] = useState(false)

  const { getAllocation } = useBenefitAllocation(plan)
  const conferenceDiscountAllocation = getAllocation("CONFERENCE_DISCOUNTS" as BenefitType)

  // Get current benefit usage
  const discountUsage = benefitUsage.find((b) => b.benefitType === "CONFERENCE_DISCOUNTS")
  const discountsRemaining = discountUsage ? discountUsage.remaining : conferenceDiscountAllocation

  // Calculate pricing
  const now = new Date()
  const conferenceStart = new Date(conference.startDate)
  const daysUntilConference = Math.ceil((conferenceStart.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

  // Determine pricing tier
  let pricingTier: "earlyBird" | "regular" | "late" = "regular"
  if (daysUntilConference > 60) pricingTier = "earlyBird"
  else if (daysUntilConference < 14) pricingTier = "late"

  const basePrice = conference.pricing?.[pricingTier]?.USD || 150
  const partnerDiscount = conference.campusPartnerDiscount || conferenceDiscountAllocation || 0
  const canApplyDiscount = discountsRemaining > 0
  const discountAmount = canApplyDiscount ? (basePrice * partnerDiscount) / 100 : 0
  const finalPrice = basePrice - discountAmount

  const participants = participantType === "faculty" ? faculty : students

  const handleRegister = async () => {
    if (!selectedParticipant) return

    setIsSubmitting(true)
    try {
      await onRegister({
        conferenceId: conference.id,
        participantType,
        participantId: selectedParticipant,
        originalPrice: basePrice,
        discountedPrice: finalPrice,
        discountApplied: canApplyDiscount ? partnerDiscount : 0,
      })
      setRegistrationSuccess(true)
    } catch (error) {
      console.error("Registration failed:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetAndClose = () => {
    setRegistrationSuccess(false)
    setSelectedParticipant("")
    setParticipantType("faculty")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Register for Conference</DialogTitle>
          <DialogDescription>Register faculty or students for {conference.name}</DialogDescription>
        </DialogHeader>

        {registrationSuccess ? (
          <div className="space-y-4 py-4">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="rounded-full bg-green-100 p-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Registration Successful!</h3>
                <p className="text-muted-foreground">The participant has been registered for the conference.</p>
              </div>
              {canApplyDiscount && <Badge className="bg-green-500">{partnerDiscount}% Partner Discount Applied</Badge>}
            </div>
            <Button className="w-full" onClick={resetAndClose}>
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Conference Details */}
            <div className="rounded-lg border p-4 space-y-3">
              <h4 className="font-medium">{conference.name}</h4>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(conference.startDate), "MMM d")} -{" "}
                  {format(new Date(conference.endDate), "MMM d, yyyy")}
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {conference.location}
                </div>
              </div>
              {partnerDiscount > 0 && (
                <Badge variant="secondary">
                  <Percent className="mr-1 h-3 w-3" />
                  {partnerDiscount}% Campus Partner Discount
                </Badge>
              )}
            </div>

            {/* Participant Type Selection */}
            <div className="space-y-3">
              <Label>Register as</Label>
              <RadioGroup
                value={participantType}
                onValueChange={(value) => {
                  setParticipantType(value as "faculty" | "student")
                  setSelectedParticipant("")
                }}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="faculty" id="faculty" />
                  <Label htmlFor="faculty" className="cursor-pointer">
                    Faculty
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="student" id="student" />
                  <Label htmlFor="student" className="cursor-pointer">
                    Student
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Participant Selection */}
            <div className="space-y-3">
              <Label>Select Participant</Label>
              <Select value={selectedParticipant} onValueChange={setSelectedParticipant}>
                <SelectTrigger>
                  <SelectValue placeholder={`Select ${participantType}`} />
                </SelectTrigger>
                <SelectContent>
                  {participants.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground text-center">
                      No {participantType === "faculty" ? "faculty members" : "students"} available
                    </div>
                  ) : (
                    participants.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>{p.name}</span>
                          <span className="text-muted-foreground">
                            ({participantType === "faculty" ? (p as Faculty).department : (p as Student).program})
                          </span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Pricing Summary */}
            <div className="space-y-3">
              <h4 className="font-medium">Pricing Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Registration Fee (
                    {pricingTier === "earlyBird" ? "Early Bird" : pricingTier === "late" ? "Late" : "Regular"})
                  </span>
                  <span>${basePrice.toFixed(2)}</span>
                </div>
                {canApplyDiscount && partnerDiscount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Campus Partner Discount ({partnerDiscount}%)</span>
                    <span>-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-medium text-base">
                  <span>Total</span>
                  <span>${finalPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Discount Status Alert */}
            {!canApplyDiscount && partnerDiscount > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Discount Limit Reached</AlertTitle>
                <AlertDescription>
                  You have used all your conference discount allocations for this period. Upgrade your plan to get more
                  discounts.
                </AlertDescription>
              </Alert>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 bg-transparent" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button className="flex-1" disabled={!selectedParticipant || isSubmitting} onClick={handleRegister}>
                {isSubmitting ? (
                  "Processing..."
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    Register (${finalPrice.toFixed(2)})
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export interface ConferenceData {
  id: string
  name: string
  slug: string
  description: string | null
  shortDescription: string | null
  startDate: string
  endDate: string
  earlyBirdDeadline: string | null
  registrationDeadline: string | null
  venue: string | null
  city: string | null
  country: string | null
  isVirtual: boolean
  websiteUrl: string | null
  contactEmail: string | null
  maxAttendees: number | null
  currentAttendees: number
  registrationFee: number | null
  earlyBirdFee: number | null
  currency: string
  logoUrl: string | null
  bannerUrl: string | null
  organizationId: string
  organizationName: string
  organizationLogo: string | null
  currentTier: "early_bird" | "standard" | "on_spot"
}

export interface RegistrationCategory {
  id: string
  name: string
  earlyBirdPriceVirtual: number | null
  standardPriceVirtual: number | null
  onSpotPriceVirtual: number | null
  earlyBirdPriceInPerson: number | null
  standardPriceInPerson: number | null
  onSpotPriceInPerson: number | null
  isActive: boolean
}

export interface Participant {
  fullName: string
  email: string
  phone: string
  phoneCountryCode: string
  whatsappNumber: string
  whatsappCountryCode: string
  sameWhatsappAsPhone: boolean
}

export interface RegistrationFormData {
  // Personal Info
  fullName: string
  email: string
  phone: string
  phoneCountryCode: string
  whatsappNumber: string
  whatsappCountryCode: string
  sameWhatsappAsPhone: boolean
  affiliation: string
  country: string

  // Participation
  participationMode: "in_person" | "virtual" | ""

  // Presentation
  presentationType: "listener" | "speaker" | ""

  // Category
  categoryId: string
  pricingTier: "early_bird" | "standard" | "on_spot"

  // Participants
  groupSize: number
  participants: Participant[]

  // Payment
  paymentMethod: "paypal" | "ccavenue" | ""

  // Currency selection
  selectedCurrency: "INR" | "USD"

  // Pricing
  totalAmount: number
  categoryName: string

  // Referral
  referralSource: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
}

export type RegistrationStep =
  | "participation"
  | "category"
  | "participants"
  | "payment"

export const STEP_ORDER: RegistrationStep[] = [
  "participation",
  "category",
  "participants",
  "payment",
]

export const STEP_LABELS: Record<RegistrationStep, string> = {
  participation: "Participation",
  category: "Category",
  participants: "Participants",
  payment: "Payment",
}

export const INITIAL_FORM_DATA: RegistrationFormData = {
  fullName: "",
  email: "",
  phone: "",
  phoneCountryCode: "+91",
  whatsappNumber: "",
  whatsappCountryCode: "+91",
  sameWhatsappAsPhone: true,
  affiliation: "",
  country: "",
  participationMode: "",
  presentationType: "listener",
  categoryId: "",
  pricingTier: "standard",
  groupSize: 1,
  participants: [],
  paymentMethod: "",
  selectedCurrency: "INR",
  totalAmount: 0,
  categoryName: "",
  referralSource: "",
  utmSource: "",
  utmMedium: "",
  utmCampaign: "",
}

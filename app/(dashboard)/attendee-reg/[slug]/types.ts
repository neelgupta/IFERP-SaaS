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
  description: string | null
  categoryType: string
  price: number
  earlyBirdPrice: number | null
  standardPrice: number | null
  onSpotPrice: number | null
  currency: string
  isActive: boolean
  minParticipants: number
  maxParticipants: number
  requiresStudentId: boolean
  sortOrder: number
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

  // Referral
  referralSource: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
}

export type RegistrationStep =
  | "landing"
  | "personal_info"
  | "participation"
  | "presentation"
  | "category"
  | "participants"
  | "payment"

export const STEP_ORDER: RegistrationStep[] = [
  "landing",
  "personal_info",
  "participation",
  "presentation",
  "category",
  "participants",
  "payment",
]

export const STEP_LABELS: Record<RegistrationStep, string> = {
  landing: "Welcome",
  personal_info: "Personal Info",
  participation: "Participation",
  presentation: "Presentation",
  category: "Category",
  participants: "Participants",
  payment: "Payment",
}

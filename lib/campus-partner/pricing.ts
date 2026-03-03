import type { CampusPlan, PricingZone } from "@prisma/client"

export const REGION_PRICING: Record<PricingZone, Record<CampusPlan, number>> = {
  ZONE_1: {
    // Southeast Asia & Africa
    SPARK: 299,
    RISE: 599,
    EXCEL: 999,
    GLOBAL: 1499,
  },
  ZONE_2: {
    // MENA
    SPARK: 399,
    RISE: 799,
    EXCEL: 1299,
    GLOBAL: 1999,
  },
  ZONE_3: {
    // Europe/Americas
    SPARK: 499,
    RISE: 999,
    EXCEL: 1499,
    GLOBAL: 2499,
  },
}

export const COUNTRY_TO_ZONE: Record<string, PricingZone> = {
  // Zone 1 - Southeast Asia & Africa
  Singapore: "ZONE_1",
  Malaysia: "ZONE_1",
  India: "ZONE_1",
  Pakistan: "ZONE_1",
  Bangladesh: "ZONE_1",
  "Sri Lanka": "ZONE_1",
  Thailand: "ZONE_1",
  Vietnam: "ZONE_1",
  Indonesia: "ZONE_1",
  Philippines: "ZONE_1",
  "South Africa": "ZONE_1",
  Kenya: "ZONE_1",
  Nigeria: "ZONE_1",
  Ghana: "ZONE_1",
  Ethiopia: "ZONE_1",

  // Zone 2 - MENA
  UAE: "ZONE_2",
  "Saudi Arabia": "ZONE_2",
  Qatar: "ZONE_2",
  Kuwait: "ZONE_2",
  Bahrain: "ZONE_2",
  Oman: "ZONE_2",
  Egypt: "ZONE_2",
  Jordan: "ZONE_2",
  Lebanon: "ZONE_2",
  Turkey: "ZONE_2",

  // Zone 3 - Europe/Americas
  USA: "ZONE_3",
  Canada: "ZONE_3",
  UK: "ZONE_3",
  Germany: "ZONE_3",
  France: "ZONE_3",
  Italy: "ZONE_3",
  Spain: "ZONE_3",
  Netherlands: "ZONE_3",
  Sweden: "ZONE_3",
  Norway: "ZONE_3",
  Denmark: "ZONE_3",
  Finland: "ZONE_3",
  Australia: "ZONE_3",
  "New Zealand": "ZONE_3",
  Japan: "ZONE_3",
  "South Korea": "ZONE_3",
  China: "ZONE_3",
}

export function getPrice(country: string, plan: CampusPlan): number {
  const zone = COUNTRY_TO_ZONE[country] || "ZONE_3"
  return REGION_PRICING[zone][plan]
}

export function getPricingZone(country: string): PricingZone {
  return COUNTRY_TO_ZONE[country] || "ZONE_3"
}

export const SDG_GOALS = [
  { number: 1, name: "No Poverty" },
  { number: 2, name: "Zero Hunger" },
  { number: 3, name: "Good Health and Well-being" },
  { number: 4, name: "Quality Education" },
  { number: 5, name: "Gender Equality" },
  { number: 6, name: "Clean Water and Sanitation" },
  { number: 7, name: "Affordable and Clean Energy" },
  { number: 8, name: "Decent Work and Economic Growth" },
  { number: 9, name: "Industry, Innovation and Infrastructure" },
  { number: 10, name: "Reduced Inequalities" },
  { number: 11, name: "Sustainable Cities and Communities" },
  { number: 12, name: "Responsible Consumption and Production" },
  { number: 13, name: "Climate Action" },
  { number: 14, name: "Life Below Water" },
  { number: 15, name: "Life on Land" },
  { number: 16, name: "Peace, Justice and Strong Institutions" },
  { number: 17, name: "Partnerships for the Goals" },
]

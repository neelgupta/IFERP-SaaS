// List of countries for dropdown selection with phone codes

export const COUNTRIES = [
  { code: "IN", name: "India", phoneCode: "+91" },
  { code: "US", name: "United States", phoneCode: "+1" },
  { code: "GB", name: "United Kingdom", phoneCode: "+44" },
  { code: "CA", name: "Canada", phoneCode: "+1" },
  { code: "AU", name: "Australia", phoneCode: "+61" },
  { code: "SG", name: "Singapore", phoneCode: "+65" },
  { code: "AE", name: "United Arab Emirates", phoneCode: "+971" },
  { code: "DE", name: "Germany", phoneCode: "+49" },
  { code: "FR", name: "France", phoneCode: "+33" },
  { code: "JP", name: "Japan", phoneCode: "+81" },
  { code: "CN", name: "China", phoneCode: "+86" },
  { code: "BR", name: "Brazil", phoneCode: "+55" },
  { code: "MX", name: "Mexico", phoneCode: "+52" },
  { code: "IT", name: "Italy", phoneCode: "+39" },
  { code: "ES", name: "Spain", phoneCode: "+34" },
  { code: "NL", name: "Netherlands", phoneCode: "+31" },
  { code: "SE", name: "Sweden", phoneCode: "+46" },
  { code: "NO", name: "Norway", phoneCode: "+47" },
  { code: "DK", name: "Denmark", phoneCode: "+45" },
  { code: "FI", name: "Finland", phoneCode: "+358" },
  { code: "PL", name: "Poland", phoneCode: "+48" },
  { code: "BE", name: "Belgium", phoneCode: "+32" },
  { code: "CH", name: "Switzerland", phoneCode: "+41" },
  { code: "AT", name: "Austria", phoneCode: "+43" },
  { code: "IE", name: "Ireland", phoneCode: "+353" },
  { code: "NZ", name: "New Zealand", phoneCode: "+64" },
  { code: "ZA", name: "South Africa", phoneCode: "+27" },
  { code: "KR", name: "South Korea", phoneCode: "+82" },
  { code: "MY", name: "Malaysia", phoneCode: "+60" },
  { code: "TH", name: "Thailand", phoneCode: "+66" },
  { code: "ID", name: "Indonesia", phoneCode: "+62" },
  { code: "PH", name: "Philippines", phoneCode: "+63" },
  { code: "VN", name: "Vietnam", phoneCode: "+84" },
  { code: "BD", name: "Bangladesh", phoneCode: "+880" },
  { code: "PK", name: "Pakistan", phoneCode: "+92" },
  { code: "LK", name: "Sri Lanka", phoneCode: "+94" },
  { code: "NP", name: "Nepal", phoneCode: "+977" },
  { code: "AF", name: "Afghanistan", phoneCode: "+93" },
  { code: "BT", name: "Bhutan", phoneCode: "+975" },
  { code: "MV", name: "Maldives", phoneCode: "+960" },
] as const

export type CountryCode = (typeof COUNTRIES)[number]["code"]
export type CountryName = (typeof COUNTRIES)[number]["name"]
export type PhoneCode = (typeof COUNTRIES)[number]["phoneCode"]

/**
 * Get country name from code
 */
export function getCountryName(code: string): string | undefined {
  return COUNTRIES.find((c) => c.code === code)?.name
}

/**
 * Get country code from name
 */
export function getCountryCode(name: string): string | undefined {
  return COUNTRIES.find((c) => c.name === name)?.code
}

/**
 * Get phone code from country code
 */
export function getPhoneCode(countryCode: string): string | undefined {
  return COUNTRIES.find((c) => c.code === countryCode)?.phoneCode
}

/**
 * Get country from phone code
 */
export function getCountryFromPhoneCode(phoneCode: string): (typeof COUNTRIES)[number] | undefined {
  return COUNTRIES.find((c) => c.phoneCode === phoneCode)
}

/**
 * Search countries by name
 */
export function searchCountries(query: string): typeof COUNTRIES {
  const lowerQuery = query.toLowerCase()
  return COUNTRIES.filter((c) => c.name.toLowerCase().includes(lowerQuery))
}

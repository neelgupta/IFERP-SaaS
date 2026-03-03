// Currency detection and formatting service

export type Currency = "INR" | "USD"

export interface CurrencyFormat {
  code: Currency
  symbol: string
  symbolPosition: "before" | "after"
  decimalPlaces: number
  decimalSeparator: string
  thousandsSeparator: string
}

const CURRENCY_FORMATS: Record<Currency, CurrencyFormat> = {
  INR: {
    code: "INR",
    symbol: "₹",
    symbolPosition: "before",
    decimalPlaces: 2,
    decimalSeparator: ".",
    thousandsSeparator: ",",
  },
  USD: {
    code: "USD",
    symbol: "$",
    symbolPosition: "before",
    decimalPlaces: 2,
    decimalSeparator: ".",
    thousandsSeparator: ",",
  },
}

/**
 * Detect currency based on billing country
 * India = INR, all others = USD
 */
export function detectCurrency(country: string): Currency {
  return country === "India" ? "INR" : "USD"
}

/**
 * Format amount with currency symbol
 */
export function formatAmount(
  amount: number,
  currency: Currency,
  options?: {
    showDecimals?: boolean
    showSymbol?: boolean
  },
): string {
  const format = CURRENCY_FORMATS[currency]
  const showDecimals = options?.showDecimals ?? true
  const showSymbol = options?.showSymbol ?? true

  // Format number with separators
  const parts = amount.toFixed(showDecimals ? format.decimalPlaces : 0).split(".")
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, format.thousandsSeparator)
  const decimalPart = showDecimals && parts[1] ? format.decimalSeparator + parts[1] : ""
  const formattedAmount = integerPart + decimalPart

  if (!showSymbol) {
    return formattedAmount
  }

  // Add currency symbol
  if (format.symbolPosition === "before") {
    return `${format.symbol}${formattedAmount}`
  } else {
    return `${formattedAmount}${format.symbol}`
  }
}

/**
 * Get currency symbol
 */
export function getCurrencySymbol(currency: Currency): string {
  return CURRENCY_FORMATS[currency].symbol
}

/**
 * Get currency name
 */
export function getCurrencyName(currency: Currency): string {
  return currency === "INR" ? "Indian Rupee" : "US Dollar"
}

/**
 * Parse formatted amount back to number
 */
export function parseAmount(formatted: string, currency: Currency): number {
  const format = CURRENCY_FORMATS[currency]
  // Remove currency symbol and separators
  const cleaned = formatted
    .replace(format.symbol, "")
    .replace(new RegExp("\\" + format.thousandsSeparator, "g"), "")
    .replace(format.decimalSeparator, ".")
    .trim()
  return Number.parseFloat(cleaned)
}

/**
 * Get available currencies
 */
export function getAvailableCurrencies(): Currency[] {
  return ["INR", "USD"]
}

/**
 * Check if currency is supported
 */
export function isCurrencySupported(currency: string): currency is Currency {
  return currency === "INR" || currency === "USD"
}

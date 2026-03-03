/**
 * Input Validation Library
 * Provides validation schemas and utilities for API inputs
 */

// Validation result type
interface ValidationResult<T> {
  success: boolean
  data?: T
  error?: string
}

// Schema type definition
interface Schema<T> {
  parse: (data: unknown) => T
  safeParse: (data: unknown) => ValidationResult<T>
}

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Password requirements
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128

// Sanitize string input
function sanitizeString(value: unknown): string {
  if (typeof value !== "string") return ""
  return value.trim().slice(0, 1000) // Limit length
}

// Sanitize email
function sanitizeEmail(value: unknown): string {
  return sanitizeString(value).toLowerCase()
}

// Create a simple schema
function createSchema<T>(validator: (data: unknown) => T): Schema<T> {
  return {
    parse: validator,
    safeParse: (data: unknown): ValidationResult<T> => {
      try {
        const result = validator(data)
        return { success: true, data: result }
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Validation failed",
        }
      }
    },
  }
}

// Login schema
export const loginSchema = createSchema((data: unknown) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body")
  }

  const { email, password } = data as Record<string, unknown>

  const sanitizedEmail = sanitizeEmail(email)
  if (!sanitizedEmail || !EMAIL_REGEX.test(sanitizedEmail)) {
    throw new Error("Invalid email address")
  }

  const sanitizedPassword = sanitizeString(password)
  if (!sanitizedPassword) {
    throw new Error("Password is required")
  }

  return {
    email: sanitizedEmail,
    password: sanitizedPassword,
  }
})

// Signup schema
export const signupSchema = createSchema((data: unknown) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body")
  }

  const { firstName, lastName, email, password, phone, phoneCountryCode, whatsappNumber, whatsappCountryCode, sameWhatsappAsPhone } = data as Record<string, unknown>

  const sanitizedFirstName = sanitizeString(firstName)
  if (!sanitizedFirstName || sanitizedFirstName.length < 1) {
    throw new Error("First name is required")
  }

  const sanitizedLastName = sanitizeString(lastName)
  if (!sanitizedLastName || sanitizedLastName.length < 1) {
    throw new Error("Last name is required")
  }

  const sanitizedEmail = sanitizeEmail(email)
  if (!sanitizedEmail || !EMAIL_REGEX.test(sanitizedEmail)) {
    throw new Error("Invalid email address")
  }

  const sanitizedPassword = sanitizeString(password)
  if (sanitizedPassword && sanitizedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  }
  if (sanitizedPassword && sanitizedPassword.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Password must be less than ${MAX_PASSWORD_LENGTH} characters`)
  }

  const sanitizedPhone = sanitizeString(phone)?.replace(/[^0-9]/g, "") || undefined
  const sanitizedPhoneCountryCode = sanitizeString(phoneCountryCode) || undefined
  const sanitizedWhatsappNumber = sanitizeString(whatsappNumber)?.replace(/[^0-9]/g, "") || undefined
  const sanitizedWhatsappCountryCode = sanitizeString(whatsappCountryCode) || undefined
  const isSameWhatsapp = sameWhatsappAsPhone === true

  return {
    firstName: sanitizedFirstName,
    lastName: sanitizedLastName,
    email: sanitizedEmail,
    password: sanitizedPassword || undefined,
    phone: sanitizedPhone,
    phoneCountryCode: sanitizedPhoneCountryCode,
    whatsappNumber: isSameWhatsapp ? sanitizedPhone : sanitizedWhatsappNumber,
    whatsappCountryCode: isSameWhatsapp ? sanitizedPhoneCountryCode : sanitizedWhatsappCountryCode,
    sameWhatsappAsPhone: isSameWhatsapp,
  }
})

// Send OTP schema
export const sendOtpSchema = createSchema((data: unknown) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body")
  }

  const { email, type } = data as Record<string, unknown>

  const sanitizedEmail = sanitizeEmail(email)
  if (!sanitizedEmail || !EMAIL_REGEX.test(sanitizedEmail)) {
    throw new Error("Invalid email address")
  }

  const validTypes = ["login", "signup", "reset_password", "verify_email", "sales_team_onboarding"]
  const sanitizedType = sanitizeString(type)
  if (!validTypes.includes(sanitizedType)) {
    throw new Error("Invalid OTP type")
  }

  return {
    email: sanitizedEmail,
    type: sanitizedType as "login" | "signup" | "reset_password" | "verify_email" | "sales_team_onboarding",
  }
})

// Verify OTP schema
export const verifyOtpSchema = createSchema((data: unknown) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body")
  }

  const { email, code, type } = data as Record<string, unknown>

  const sanitizedEmail = sanitizeEmail(email)
  if (!sanitizedEmail || !EMAIL_REGEX.test(sanitizedEmail)) {
    throw new Error("Invalid email address")
  }

  const sanitizedCode = sanitizeString(code)
  if (!sanitizedCode || !/^\d{6}$/.test(sanitizedCode)) {
    throw new Error("Invalid verification code format")
  }

  const validTypes = ["login", "signup", "reset_password", "verify_email", "sales_team_onboarding"]
  const sanitizedType = sanitizeString(type)
  if (!validTypes.includes(sanitizedType)) {
    throw new Error("Invalid verification type")
  }

  return {
    email: sanitizedEmail,
    code: sanitizedCode,
    type: sanitizedType as "login" | "signup" | "reset_password" | "verify_email" | "sales_team_onboarding",
  }
})

// Reset password schema
export const resetPasswordSchema = createSchema((data: unknown) => {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body")
  }

  const { email, code, password } = data as Record<string, unknown>

  const sanitizedEmail = sanitizeEmail(email)
  if (!sanitizedEmail || !EMAIL_REGEX.test(sanitizedEmail)) {
    throw new Error("Invalid email address")
  }

  const sanitizedCode = sanitizeString(code)
  if (!sanitizedCode || !/^\d{6}$/.test(sanitizedCode)) {
    throw new Error("Invalid verification code format")
  }

  const sanitizedPassword = sanitizeString(password)
  if (!sanitizedPassword || sanitizedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  }
  if (sanitizedPassword.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`Password must be less than ${MAX_PASSWORD_LENGTH} characters`)
  }

  return {
    email: sanitizedEmail,
    code: sanitizedCode,
    password: sanitizedPassword,
  }
})

// Generic validation function
export function validateInput<T>(schema: Schema<T>, data: unknown): ValidationResult<T> {
  return schema.safeParse(data)
}

// SQL injection prevention - escape special characters
export function escapeSqlString(value: string): string {
  return value.replace(/'/g, "''").replace(/\\/g, "\\\\")
}

// XSS prevention - escape HTML
export function escapeHtml(value: string): string {
  const htmlEscapes: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }
  return value.replace(/[&<>"']/g, (char) => htmlEscapes[char])
}

// Validate UUID format
export function isValidUUID(value: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(value)
}

// Validate URL format
export function isValidUrl(value: string): boolean {
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

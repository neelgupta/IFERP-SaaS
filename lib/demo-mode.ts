/**
 * Secure Demo Mode Configuration
 * Controls demo mode behavior and prevents abuse
 */

// Demo mode is only active when explicitly enabled AND no database is configured
export function isDemoModeActive(): boolean {
  const explicitDemo = process.env.DEMO_MODE === "true"
  const noDatabase = !process.env.DATABASE_URL && !process.env.POSTGRES_URL

  // In production, require explicit DEMO_MODE flag
  if (process.env.NODE_ENV === "production") {
    return explicitDemo
  }

  // In development, allow demo mode if no database
  return explicitDemo || noDatabase
}

// Demo accounts with their roles
export const DEMO_ACCOUNTS: Record<string, { role: string; password: string }> = {
  "superadmin@platform.com": { role: "SUPERADMIN", password: "demo123!" },
  "superadmin@demo.iferp.com": { role: "SUPERADMIN", password: "demo123!" },
  "admin@iferp.org": { role: "ADMIN", password: "admin123" },
  "admin@example.com": { role: "ADMIN", password: "admin123" },
  "eventops@iferp.org": { role: "EVENT_OPS", password: "event123" },
  "editorial@iferp.org": { role: "EDITORIAL", password: "editorial123" },
  "reviewer@example.com": { role: "REVIEWER", password: "reviewer123" },
  "author@example.com": { role: "AUTHOR", password: "author123" },
  "sales@demo.iferp.com": { role: "SALES_TEAM", password: "sales123" },
}

// Demo OTP code
export const DEMO_OTP = "123456"

// Validate demo credentials
export function validateDemoCredentials(email: string, password: string): { valid: boolean; role?: string } {
  const normalizedEmail = email.toLowerCase().trim()
  const account = DEMO_ACCOUNTS[normalizedEmail]

  if (!account) {
    return { valid: false }
  }

  if (account.password !== password) {
    return { valid: false }
  }

  return { valid: true, role: account.role }
}

// Check if email is a demo account
export function isDemoAccount(email: string): boolean {
  return email.toLowerCase().trim() in DEMO_ACCOUNTS
}

// Get demo account role
export function getDemoAccountRole(email: string): string | null {
  const account = DEMO_ACCOUNTS[email.toLowerCase().trim()]
  return account?.role || null
}

// Security: Prevent demo mode in production without explicit flag
export function assertDemoModeAllowed(): void {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true") {
    throw new Error("Demo mode is not allowed in production without explicit DEMO_MODE=true")
  }
}

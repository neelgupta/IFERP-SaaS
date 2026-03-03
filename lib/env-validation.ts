/**
 * Environment variable validation
 * Run at startup to ensure required variables are set
 */

interface EnvConfig {
  required: string[]
  optional: string[]
  production: string[]
}

const envConfig: EnvConfig = {
  required: [],
  optional: [
    "DATABASE_URL",
    "POSTGRES_URL",
    "DEMO_MODE",
    "NODE_ENV",
    "NEXT_PUBLIC_PLATFORM_DOMAIN",
    "NEXT_PUBLIC_APP_URL",
    "SENDGRID_API_KEY",
    "STRIPE_SECRET_KEY",
    "STRIPE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  ],
  production: ["DATABASE_URL"],
}

interface ValidationResult {
  valid: boolean
  missing: string[]
  warnings: string[]
  mode: "production" | "demo"
}

export function validateEnvironment(): ValidationResult {
  const missing: string[] = []
  const warnings: string[] = []

  const isProduction = process.env.NODE_ENV === "production"
  const hasDatabase = !!(process.env.DATABASE_URL || process.env.POSTGRES_URL)
  const isDemoMode = process.env.DEMO_MODE === "true"

  // In production without demo mode, database is required
  if (isProduction && !isDemoMode && !hasDatabase) {
    missing.push("DATABASE_URL or POSTGRES_URL")
  }

  // Check production-required variables
  if (isProduction && !isDemoMode) {
    for (const envVar of envConfig.production) {
      if (!process.env[envVar]) {
        missing.push(envVar)
      }
    }
  }

  // Security warnings
  if (isProduction && isDemoMode) {
    warnings.push("CRITICAL: Running in DEMO_MODE in production - this is a security risk!")
  }

  if (isProduction && !process.env.SENDGRID_API_KEY) {
    warnings.push("SENDGRID_API_KEY not set - email functionality will be limited")
  }

  // Determine mode
  const mode = isDemoMode || !hasDatabase ? "demo" : "production"

  return {
    valid: missing.length === 0,
    missing,
    warnings,
    mode,
  }
}

/**
 * Log environment validation results
 */
export function logEnvironmentStatus(): void {
  const result = validateEnvironment()

  console.log(`[Env] Mode: ${result.mode}`)
  console.log(`[Env] NODE_ENV: ${process.env.NODE_ENV}`)

  if (!result.valid) {
    console.error("[Env] MISSING REQUIRED VARIABLES:", result.missing.join(", "))
  }

  if (result.warnings.length > 0) {
    result.warnings.forEach((w) => console.warn(`[Env] WARNING: ${w}`))
  }

  if (result.valid && result.warnings.length === 0) {
    console.log("[Env] All environment variables validated successfully")
  }
}

/**
 * Get safe environment variable with fallback
 */
export function getEnvVar(key: string, fallback?: string): string {
  const value = process.env[key]
  if (value === undefined) {
    if (fallback !== undefined) {
      return fallback
    }
    throw new Error(`Environment variable ${key} is not set`)
  }
  return value
}

/**
 * Check if running in production
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === "production"
}

/**
 * Check if demo mode is active
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL
}

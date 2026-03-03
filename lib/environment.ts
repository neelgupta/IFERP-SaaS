// Environment configuration
export const DEMO_MODE =
  process.env.DEMO_MODE === "true" || !process.env.DATABASE_URL || process.env.DATABASE_URL === "sqlite://:memory:"

export const isDevelopment = process.env.NODE_ENV === "development"
export const isProduction = process.env.NODE_ENV === "production"
export const DATABASE_URL = process.env.DATABASE_URL || "sqlite://:memory:"

// Log startup info
if (!isDevelopment) {
  console.log(`[v0] Running in ${isProduction ? "PRODUCTION" : "STAGING"} mode`)
  console.log(`[v0] Database Mode: ${DEMO_MODE ? "DEMO" : "PRODUCTION"}`)
}

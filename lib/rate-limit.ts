/**
 * In-memory rate limiter for authentication endpoints
 * Production usage should consider Redis (Upstash) for distributed systems
 */

interface RateLimitEntry {
  count: number
  resetTime: number
}

// In-memory store for rate limiting
const rateLimitStore = new Map<string, RateLimitEntry>()

// Clean up expired entries periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key)
    }
  }
}, 60000) // Clean every minute

interface RateLimitConfig {
  maxAttempts: number
  windowMs: number
}

interface RateLimitResult {
  success: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
}

// Predefined rate limit configurations
export const RATE_LIMIT_CONFIGS = {
  // Login attempts: 5 per 15 minutes
  login: { maxAttempts: 5, windowMs: 15 * 60 * 1000 },
  // OTP send: 3 per 10 minutes
  sendOtp: { maxAttempts: 3, windowMs: 10 * 60 * 1000 },
  // OTP verify: 5 per 15 minutes
  verifyOtp: { maxAttempts: 5, windowMs: 15 * 60 * 1000 },
  // Signup: 3 per hour
  signup: { maxAttempts: 3, windowMs: 60 * 60 * 1000 },
  // Password reset: 3 per hour
  passwordReset: { maxAttempts: 3, windowMs: 60 * 60 * 1000 },
  // API general: 100 per minute
  api: { maxAttempts: 100, windowMs: 60 * 1000 },
  // Messaging send: 30 per minute
  messagingSend: { maxAttempts: 30, windowMs: 60 * 1000 },
  // Messaging compose (new thread): 10 per minute
  messagingCompose: { maxAttempts: 10, windowMs: 60 * 1000 },
  // Messaging fetch (inbox/sent): 60 per minute
  messagingFetch: { maxAttempts: 60, windowMs: 60 * 1000 },
  // Data source sync: 5 per minute
  dataSourceSync: { maxAttempts: 5, windowMs: 60 * 1000 },
  // Contact search: 30 per minute
  contactSearch: { maxAttempts: 30, windowMs: 60 * 1000 },
} as const

/**
 * Check and update rate limit for a given identifier
 */
export function checkRateLimit(identifier: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now()
  const key = identifier

  let entry = rateLimitStore.get(key)

  // If no entry or window expired, create new entry
  if (!entry || entry.resetTime < now) {
    entry = {
      count: 1,
      resetTime: now + config.windowMs,
    }
    rateLimitStore.set(key, entry)
    return {
      success: true,
      remaining: config.maxAttempts - 1,
      resetTime: entry.resetTime,
    }
  }

  // Check if limit exceeded
  if (entry.count >= config.maxAttempts) {
    return {
      success: false,
      remaining: 0,
      resetTime: entry.resetTime,
      retryAfter: Math.ceil((entry.resetTime - now) / 1000),
    }
  }

  // Increment counter
  entry.count++
  rateLimitStore.set(key, entry)

  return {
    success: true,
    remaining: config.maxAttempts - entry.count,
    resetTime: entry.resetTime,
  }
}

/**
 * Generate rate limit key from request
 */
export function getRateLimitKey(type: keyof typeof RATE_LIMIT_CONFIGS, identifier: string): string {
  return `${type}:${identifier}`
}

/**
 * Get client IP from request headers
 */
export function getClientIp(headers: Headers): string {
  // Check common proxy headers
  const forwardedFor = headers.get("x-forwarded-for")
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim()
  }

  const realIp = headers.get("x-real-ip")
  if (realIp) {
    return realIp
  }

  // Fallback
  return "unknown"
}

/**
 * Reset rate limit for an identifier (e.g., after successful login)
 */
export function resetRateLimit(identifier: string): void {
  rateLimitStore.delete(identifier)
}

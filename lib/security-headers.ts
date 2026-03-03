import type { NextResponse } from "next/server"

/**
 * Security headers configuration
 */
export const SECURITY_HEADERS = {
  // Prevent XSS attacks
  "X-XSS-Protection": "1; mode=block",
  // Prevent MIME type sniffing
  "X-Content-Type-Options": "nosniff",
  // Prevent clickjacking
  "X-Frame-Options": "DENY",
  // Referrer policy
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // Permissions policy
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  // Prevent DNS prefetching
  "X-DNS-Prefetch-Control": "off",
  // Prevent IE from executing downloads in site's context
  "X-Download-Options": "noopen",
  // Prevent Adobe cross-domain policies
  "X-Permitted-Cross-Domain-Policies": "none",
}

/**
 * Content Security Policy directives
 */
export function getCSPHeader(nonce?: string): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live https://*.vercel-scripts.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https: http:",
    "font-src 'self' https://fonts.gstatic.com",
    "connect-src 'self' https: wss:",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
  ]

  if (nonce) {
    directives[1] = `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
  }

  return directives.join("; ")
}

/**
 * Apply security headers to a response
 */
export function applySecurityHeaders(response: NextResponse): NextResponse {
  // Apply standard security headers
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value)
  })

  // Apply CSP
  response.headers.set("Content-Security-Policy", getCSPHeader())

  return response
}

/**
 * HSTS header for production
 */
export function getHSTSHeader(): string {
  // max-age: 1 year, include subdomains, allow preload
  return "max-age=31536000; includeSubDomains; preload"
}

/**
 * CORS headers for API routes
 */
export function getCORSHeaders(origin?: string): Record<string, string> {
  const allowedOrigins = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXT_PUBLIC_PLATFORM_DOMAIN,
    "https://v0.dev",
    "https://vercel.app",
  ].filter(Boolean)

  const isAllowed = !origin || allowedOrigins.some((allowed) => origin.includes(allowed as string))

  return {
    "Access-Control-Allow-Origin": isAllowed ? origin || "*" : "",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Tenant-ID",
    "Access-Control-Max-Age": "86400",
  }
}

/**
 * Secure encryption utilities for API keys using AES-256-GCM
 * This implementation uses Node.js crypto module with proper key derivation
 */

let crypto: typeof import("crypto") | null = null

// Only import crypto on server-side Node.js environment
if (typeof window === "undefined") {
  try {
    crypto = require("crypto")
  } catch (error) {
    // Silently ignore - crypto not available in preview environment
  }
}

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || ""
const IS_PRODUCTION = process.env.NODE_ENV === "production"
const IS_PREVIEW =
  !process.env.DATABASE_URL ||
  process.env.DEMO_MODE === "true" ||
  process.env.VERCEL_ENV === "preview" ||
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  !crypto // No crypto module means we're in browser/preview

if (IS_PRODUCTION && !IS_PREVIEW && ENCRYPTION_KEY.length < 32 && process.env.DATABASE_URL) {
  console.error(
    "[SECURITY] ENCRYPTION_KEY environment variable is missing or too short. " +
      "API key encryption will not work properly in production.",
  )
}

// Algorithm configuration
const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 16 // 128 bits
const SALT_LENGTH = 32

/**
 * Derive a 256-bit key from the encryption key using scrypt
 */
function deriveKey(salt: Buffer): Buffer {
  if (!crypto) {
    throw new Error("Crypto module not available")
  }
  const keySource = ENCRYPTION_KEY || "dev-fallback-key-not-for-production"
  return crypto.scryptSync(keySource, salt, 32)
}

/**
 * Encrypt a string value using AES-256-GCM
 * Format: enc2_{salt}:{iv}:{authTag}:{ciphertext} (all base64)
 */
export function encrypt(text: string): string {
  if (!text) return ""

  if (IS_PREVIEW || !crypto) {
    // Return a simple base64 encoding for preview mode
    return `enc_${Buffer.from(text).toString("base64")}`
  }

  try {
    // Generate random salt and IV
    const salt = crypto.randomBytes(SALT_LENGTH)
    const iv = crypto.randomBytes(IV_LENGTH)

    // Derive key from password using salt
    const key = deriveKey(salt)

    // Create cipher and encrypt
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
    let encrypted = cipher.update(text, "utf8", "base64")
    encrypted += cipher.final("base64")

    // Get auth tag for integrity verification
    const authTag = cipher.getAuthTag()

    // Combine all parts with prefix for version identification
    const saltB64 = salt.toString("base64")
    const ivB64 = iv.toString("base64")
    const authTagB64 = authTag.toString("base64")

    return `enc2_${saltB64}:${ivB64}:${authTagB64}:${encrypted}`
  } catch (error) {
    console.error("[Encryption] Failed to encrypt:", error)
    // Fallback to base64 for development/demo mode only
    if (!IS_PRODUCTION) {
      return `enc_${Buffer.from(text).toString("base64")}`
    }
    throw new Error("Encryption failed - check ENCRYPTION_KEY configuration")
  }
}

/**
 * Decrypt a string value
 * Supports: new (enc2_), preview (enc_), and legacy aes-256-cbc ({ivHex}:{encryptedHex}) formats
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText) return ""

  // Handle legacy base64 format (enc_) - works in preview mode
  if (encryptedText.startsWith("enc_")) {
    try {
      const encoded = encryptedText.slice(4)
      return Buffer.from(encoded, "base64").toString("utf-8")
    } catch {
      return ""
    }
  }

  // For enc2_ format, we need crypto module
  if (!crypto) {
    console.warn("[Encryption] Cannot decrypt without crypto module")
    return ""
  }

  try {
    // Handle new AES-256-GCM format (enc2_)
    if (encryptedText.startsWith("enc2_")) {
      const data = encryptedText.slice(5) // Remove "enc2_" prefix
      const parts = data.split(":")

      if (parts.length !== 4) {
        throw new Error("Invalid encrypted data format")
      }

      const [saltB64, ivB64, authTagB64, ciphertext] = parts

      const salt = Buffer.from(saltB64, "base64")
      const iv = Buffer.from(ivB64, "base64")
      const authTag = Buffer.from(authTagB64, "base64")

      // Derive same key using salt
      const key = deriveKey(salt)

      // Create decipher and decrypt
      const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
      decipher.setAuthTag(authTag)

      let decrypted = decipher.update(ciphertext, "base64", "utf8")
      decrypted += decipher.final("utf8")

      return decrypted
    }

    // Handle legacy aes-256-cbc format ({ivHex}:{encryptedHex})
    // This was used by the old inline encrypt/decrypt in config/route.ts
    if (encryptedText.includes(":") && !encryptedText.startsWith("enc")) {
      const parts = encryptedText.split(":")
      if (parts.length === 2) {
        const [ivHex, encryptedHex] = parts
        if (ivHex && encryptedHex) {
          const legacyKey = process.env.WHATSAPP_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY || "default-key-change-in-prod"
          const iv = Buffer.from(ivHex, "hex")
          const key = crypto.scryptSync(legacyKey, "salt", 32)
          const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv)
          let decrypted = decipher.update(encryptedHex, "hex", "utf8")
          decrypted += decipher.final("utf8")
          return decrypted
        }
      }
    }

    // If not encrypted (plain text), return as-is
    return encryptedText
  } catch (error) {
    console.error("[Encryption] Failed to decrypt:", error)
    // If all decryption methods fail, return empty to avoid leaking encrypted data
    return ""
  }
}

/**
 * Check if encryption is properly configured for production
 */
export function isEncryptionConfigured(): boolean {
  return Boolean(crypto && ENCRYPTION_KEY && ENCRYPTION_KEY.length >= 32)
}

/**
 * Get the last N characters of a string for display purposes
 */
export function getLastChars(text: string, count = 4): string {
  if (!text || text.length < count) return "****"
  return text.slice(-count)
}

/**
 * Mask an API key for display (e.g., "SG.xxx...xxxx")
 */
export function maskApiKey(key: string): string {
  if (!key || key.length < 8) return "••••••••"
  const prefix = key.slice(0, 3)
  const suffix = key.slice(-4)
  return `${prefix}${"•".repeat(8)}${suffix}`
}

// WhatsApp Provider Factory
// Creates the appropriate provider instance based on organization config

import { sql } from '@/lib/db'
import type { IWhatsAppProvider, WhatsAppConfig } from './types'
import { createMsg91Provider } from './providers/msg91'
import { createTwilioProvider } from './providers/twilio'
import { decrypt } from '@/lib/encryption'

export async function getWhatsAppConfig(organizationId: string): Promise<WhatsAppConfig | null> {
  const result = await sql`
    SELECT * FROM "WhatsAppConfig"
    WHERE "organizationId" = ${organizationId}
    AND "isActive" = true
  `

  if (result.length === 0) {
    return null
  }

  return result[0] as WhatsAppConfig
}

export async function createWhatsAppProvider(organizationId: string): Promise<IWhatsAppProvider | null> {
  const config = await getWhatsAppConfig(organizationId)

  if (!config || !config.isActive) {
    return null
  }

  switch (config.provider) {
    case 'msg91':
      if (!config.apiKey || !config.senderId) {
        throw new Error('Msg91 requires apiKey and senderId')
      }
      return createMsg91Provider(decrypt(config.apiKey), config.senderId)

    case 'twilio':
      if (!config.accountSid || !config.authToken || !config.businessNumber) {
        throw new Error('Twilio requires accountSid, authToken, and businessNumber')
      }
      return createTwilioProvider(config.accountSid, decrypt(config.authToken), config.businessNumber)

    default:
      throw new Error(`Unknown provider: ${config.provider}`)
  }
}

// Get provider for a specific config (useful for testing connection)
// Alias for backward compatibility
export function getWhatsAppProvider(config: WhatsAppConfig): IWhatsAppProvider {
  return createProviderFromConfig(config)
}

export function createProviderFromConfig(config: WhatsAppConfig): IWhatsAppProvider {
  switch (config.provider) {
    case 'msg91':
      if (!config.apiKey || !config.senderId) {
        throw new Error('Msg91 requires apiKey and senderId')
      }
      return createMsg91Provider(decrypt(config.apiKey), config.senderId)

    case 'twilio':
      if (!config.accountSid || !config.authToken || !config.businessNumber) {
        throw new Error('Twilio requires accountSid, authToken, and businessNumber')
      }
      return createTwilioProvider(config.accountSid, decrypt(config.authToken), config.businessNumber)

    default:
      throw new Error(`Unknown provider: ${config.provider}`)
  }
}

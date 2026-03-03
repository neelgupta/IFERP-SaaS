import type { Contact, FieldMapping } from "../contact-sync-service"

export interface AdapterConfig {
  apiKey?: string
  apiSecret?: string
  accessToken?: string
  refreshToken?: string
  instanceUrl?: string
  apiUrl?: string
  headers?: Record<string, string>
  authType?: "api_key" | "bearer" | "basic" | "none"
  apiKeyHeaderName?: string // For custom API key header names (default: X-API-Key)
  username?: string // For basic auth
  [key: string]: any
}

export interface AdapterResult {
  success: boolean
  contacts: Contact[]
  cursor?: string // For pagination
  hasMore: boolean
  error?: string
}

export interface ExternalAdapter {
  name: string
  type: string
  testConnection(config: AdapterConfig): Promise<{ success: boolean; error?: string }>
  fetchContacts(config: AdapterConfig, mapping: FieldMapping, cursor?: string): Promise<AdapterResult>
  fetchContactCount(config: AdapterConfig): Promise<number>
}

// Base adapter class
export abstract class BaseAdapter implements ExternalAdapter {
  abstract name: string
  abstract type: string

  abstract testConnection(config: AdapterConfig): Promise<{ success: boolean; error?: string }>
  abstract fetchContacts(config: AdapterConfig, mapping: FieldMapping, cursor?: string): Promise<AdapterResult>
  abstract fetchContactCount(config: AdapterConfig): Promise<number>

  protected mapContact(record: any, mapping: FieldMapping): Contact {
    const getValue = (path: string | undefined): any => {
      if (!path) return undefined
      return path.split(".").reduce((obj, key) => obj?.[key], record)
    }

    return {
      email: getValue(mapping.email)?.toLowerCase()?.trim() || "",
      name: getValue(mapping.name),
      first_name: getValue(mapping.first_name),
      last_name: getValue(mapping.last_name),
      phone: getValue(mapping.phone),
      company: getValue(mapping.company),
      job_title: getValue(mapping.job_title),
      department: getValue(mapping.department),
      city: getValue(mapping.city),
      state: getValue(mapping.state),
      country: getValue(mapping.country),
      postal_code: getValue(mapping.postal_code),
      external_id: getValue(mapping.external_id) || record.id || record.Id,
    }
  }
}

import type { ExternalAdapter, AdapterConfig } from "./adapters/base-adapter"
import { salesforceAdapter, SalesforceAdapter } from "./adapters/salesforce"
import { hubspotAdapter, HubSpotAdapter } from "./adapters/hubspot"
import { mailchimpAdapter, MailchimpAdapter } from "./adapters/mailchimp"
import { customApiAdapter } from "./adapters/custom-api"
import type { FieldMapping } from "./contact-sync-service"

export type AdapterType = "SALESFORCE" | "HUBSPOT" | "MAILCHIMP" | "REST_API" | "DATABASE" | "CSV" | "WEBHOOK"

// Adapter registry
const adapters: Record<string, ExternalAdapter> = {
  SALESFORCE: salesforceAdapter,
  HUBSPOT: hubspotAdapter,
  MAILCHIMP: mailchimpAdapter,
  REST_API: customApiAdapter,
}

export function getAdapter(type: string): ExternalAdapter | null {
  return adapters[type.toUpperCase()] || null
}

export function getDefaultMapping(type: string): FieldMapping {
  switch (type.toUpperCase()) {
    case "SALESFORCE":
      return SalesforceAdapter.defaultMapping
    case "HUBSPOT":
      return HubSpotAdapter.defaultMapping
    case "MAILCHIMP":
      return MailchimpAdapter.defaultMapping
    default:
      return {
        email: "email",
        name: "name",
        first_name: "first_name",
        last_name: "last_name",
        phone: "phone",
        company: "company",
        external_id: "id",
      }
  }
}

export async function testAdapterConnection(
  type: string,
  config: AdapterConfig,
): Promise<{ success: boolean; error?: string; fields?: string[] }> {
  const adapter = getAdapter(type)
  if (!adapter) {
    return { success: false, error: `Unknown adapter type: ${type}` }
  }
  return adapter.testConnection(config)
}

export function getSupportedAdapters(): Array<{ type: string; name: string; description: string }> {
  return [
    { type: "SALESFORCE", name: "Salesforce", description: "Sync contacts from Salesforce CRM" },
    { type: "HUBSPOT", name: "HubSpot", description: "Sync contacts from HubSpot CRM" },
    { type: "MAILCHIMP", name: "Mailchimp", description: "Sync subscribers from Mailchimp lists" },
    { type: "REST_API", name: "Custom REST API", description: "Connect to any REST API endpoint" },
    { type: "CSV", name: "CSV Import", description: "Import contacts from CSV files" },
    { type: "DATABASE", name: "External Database", description: "Connect to external PostgreSQL/MySQL database" },
    { type: "WEBHOOK", name: "Webhook", description: "Receive real-time contact updates via webhooks" },
  ]
}

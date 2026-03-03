import { BaseAdapter, type AdapterConfig, type AdapterResult } from "./base-adapter"
import type { Contact, FieldMapping } from "../contact-sync-service"

export class HubSpotAdapter extends BaseAdapter {
  name = "HubSpot"
  type = "HUBSPOT"

  // Default field mappings for HubSpot
  static defaultMapping: FieldMapping = {
    email: "properties.email",
    name: "properties.firstname",
    first_name: "properties.firstname",
    last_name: "properties.lastname",
    phone: "properties.phone",
    company: "properties.company",
    job_title: "properties.jobtitle",
    city: "properties.city",
    state: "properties.state",
    country: "properties.country",
    postal_code: "properties.zip",
    external_id: "id",
  }

  async testConnection(config: AdapterConfig): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch("https://api.hubapi.com/crm/v3/objects/contacts?limit=1", {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const error = await response.text()
        return { success: false, error: `HubSpot API error: ${response.status} - ${error}` }
      }

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  async fetchContacts(config: AdapterConfig, mapping: FieldMapping, cursor?: string): Promise<AdapterResult> {
    try {
      const properties = [
        "email",
        "firstname",
        "lastname",
        "phone",
        "company",
        "jobtitle",
        "city",
        "state",
        "country",
        "zip",
        "createdate",
        "lastmodifieddate",
      ]

      let url = `https://api.hubapi.com/crm/v3/objects/contacts?limit=100&properties=${properties.join(",")}`
      if (cursor) {
        url += `&after=${cursor}`
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`HubSpot API error: ${response.status}`)
      }

      const data = await response.json()
      const contacts: Contact[] = (data.results || [])
        .filter((r: any) => r.properties?.email)
        .map((record: any) => this.mapContact(record, mapping))

      return {
        success: true,
        contacts,
        cursor: data.paging?.next?.after,
        hasMore: !!data.paging?.next,
      }
    } catch (error: any) {
      return {
        success: false,
        contacts: [],
        hasMore: false,
        error: error.message,
      }
    }
  }

  async fetchContactCount(config: AdapterConfig): Promise<number> {
    try {
      // HubSpot doesn't have a direct count endpoint, so we need to query
      const response = await fetch("https://api.hubapi.com/crm/v3/objects/contacts?limit=1", {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        return 0
      }

      const data = await response.json()
      return data.total || 0
    } catch {
      return 0
    }
  }
}

export const hubspotAdapter = new HubSpotAdapter()

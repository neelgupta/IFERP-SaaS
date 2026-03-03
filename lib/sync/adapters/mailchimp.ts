import { BaseAdapter, type AdapterConfig, type AdapterResult } from "./base-adapter"
import type { Contact, FieldMapping } from "../contact-sync-service"

export class MailchimpAdapter extends BaseAdapter {
  name = "Mailchimp"
  type = "MAILCHIMP"

  // Default field mappings for Mailchimp
  static defaultMapping: FieldMapping = {
    email: "email_address",
    name: "full_name",
    first_name: "merge_fields.FNAME",
    last_name: "merge_fields.LNAME",
    phone: "merge_fields.PHONE",
    company: "merge_fields.COMPANY",
    city: "merge_fields.CITY",
    state: "merge_fields.STATE",
    country: "merge_fields.COUNTRY",
    postal_code: "merge_fields.ZIP",
    external_id: "id",
  }

  private getDatacenter(apiKey: string): string {
    // Mailchimp API key format: xxxx-usX where usX is the datacenter
    const parts = apiKey.split("-")
    return parts.length > 1 ? parts[1] : "us1"
  }

  async testConnection(config: AdapterConfig): Promise<{ success: boolean; error?: string }> {
    try {
      const dc = this.getDatacenter(config.apiKey!)
      const response = await fetch(`https://${dc}.api.mailchimp.com/3.0/ping`, {
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const error = await response.text()
        return { success: false, error: `Mailchimp API error: ${response.status} - ${error}` }
      }

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  async fetchContacts(config: AdapterConfig, mapping: FieldMapping, cursor?: string): Promise<AdapterResult> {
    try {
      const dc = this.getDatacenter(config.apiKey!)
      const listId = config.listId || config.audienceId

      if (!listId) {
        throw new Error("List/Audience ID is required for Mailchimp")
      }

      let url = `https://${dc}.api.mailchimp.com/3.0/lists/${listId}/members?count=100&status=subscribed`
      if (cursor) {
        url += `&offset=${cursor}`
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`Mailchimp API error: ${response.status}`)
      }

      const data = await response.json()
      const contacts: Contact[] = (data.members || [])
        .filter((r: any) => r.email_address)
        .map((record: any) => this.mapContact(record, mapping))

      const offset = Number.parseInt(cursor || "0") + contacts.length
      const hasMore = offset < data.total_items

      return {
        success: true,
        contacts,
        cursor: hasMore ? String(offset) : undefined,
        hasMore,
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
      const dc = this.getDatacenter(config.apiKey!)
      const listId = config.listId || config.audienceId

      if (!listId) return 0

      const response = await fetch(`https://${dc}.api.mailchimp.com/3.0/lists/${listId}?fields=stats.member_count`, {
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        return 0
      }

      const data = await response.json()
      return data.stats?.member_count || 0
    } catch {
      return 0
    }
  }
}

export const mailchimpAdapter = new MailchimpAdapter()

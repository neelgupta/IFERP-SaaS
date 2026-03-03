import { BaseAdapter, type AdapterConfig, type AdapterResult } from "./base-adapter"
import type { Contact, FieldMapping } from "../contact-sync-service"

export class SalesforceAdapter extends BaseAdapter {
  name = "Salesforce"
  type = "SALESFORCE"

  // Default field mappings for Salesforce
  static defaultMapping: FieldMapping = {
    email: "Email",
    name: "Name",
    first_name: "FirstName",
    last_name: "LastName",
    phone: "Phone",
    company: "Account.Name",
    job_title: "Title",
    department: "Department",
    city: "MailingCity",
    state: "MailingState",
    country: "MailingCountry",
    postal_code: "MailingPostalCode",
    external_id: "Id",
  }

  async testConnection(config: AdapterConfig): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch(`${config.instanceUrl}/services/data/v58.0/query?q=SELECT+Id+FROM+Contact+LIMIT+1`, {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const error = await response.text()
        return { success: false, error: `Salesforce API error: ${response.status} - ${error}` }
      }

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  async fetchContacts(config: AdapterConfig, mapping: FieldMapping, cursor?: string): Promise<AdapterResult> {
    try {
      // Build SOQL query
      const fields = [
        "Id",
        "Email",
        "FirstName",
        "LastName",
        "Name",
        "Phone",
        "Title",
        "Department",
        "MailingCity",
        "MailingState",
        "MailingCountry",
        "MailingPostalCode",
        "Account.Name",
        "CreatedDate",
        "LastModifiedDate",
      ]

      let url: string
      if (cursor) {
        // Use nextRecordsUrl for pagination
        url = `${config.instanceUrl}${cursor}`
      } else {
        const query = `SELECT ${fields.join(", ")} FROM Contact WHERE Email != null ORDER BY LastModifiedDate DESC`
        url = `${config.instanceUrl}/services/data/v58.0/query?q=${encodeURIComponent(query)}`
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`Salesforce API error: ${response.status}`)
      }

      const data = await response.json()
      const contacts: Contact[] = (data.records || [])
        .filter((r: any) => r.Email)
        .map((record: any) => this.mapContact(record, mapping))

      return {
        success: true,
        contacts,
        cursor: data.nextRecordsUrl,
        hasMore: !!data.nextRecordsUrl,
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
      const query = "SELECT COUNT() FROM Contact WHERE Email != null"
      const response = await fetch(`${config.instanceUrl}/services/data/v58.0/query?q=${encodeURIComponent(query)}`, {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`Salesforce API error: ${response.status}`)
      }

      const data = await response.json()
      return data.totalSize || 0
    } catch {
      return 0
    }
  }
}

export const salesforceAdapter = new SalesforceAdapter()

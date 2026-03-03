import { BaseAdapter, type AdapterConfig, type AdapterResult } from "./base-adapter"
import type { Contact, FieldMapping } from "../contact-sync-service"

export class CustomApiAdapter extends BaseAdapter {
  name = "Custom API"
  type = "REST_API"

  private static readonly EMAIL_FIELD_VARIANTS = [
    "email",
    "Email",
    "EMAIL",
    "email_id",
    "Email_id",
    "EMAIL_ID",
    "emailId",
    "EmailId",
    "e_mail",
    "e-mail",
    "mail",
    "Mail",
    "user_email",
    "userEmail",
    "author_email",
    "authorEmail",
    "contact_email",
    "contactEmail",
    "email_address",
    "emailAddress",
    "EmailAddress",
    "primary_email",
    "primaryEmail",
  ]

  private static readonly PHONE_FIELD_VARIANTS = [
    "phone",
    "Phone",
    "PHONE",
    "mobile",
    "Mobile",
    "MOBILE",
    "mobile_no",
    "Mobile_no",
    "MOBILE_NO",
    "mobileNo",
    "phone_number",
    "phoneNumber",
    "tel",
    "telephone",
    "contact_number",
    "contactNumber",
  ]

  private buildAuthHeaders(config: AdapterConfig): Record<string, string> {
    const headers: Record<string, string> = {}
    const authType = config.authType || "bearer"

    switch (authType) {
      case "api_key":
        if (config.apiKey) {
          const headerName = config.apiKeyHeaderName || "X-API-Key"
          headers[headerName] = config.apiKey
        }
        break
      case "bearer":
        if (config.apiKey) {
          headers["Authorization"] = `Bearer ${config.apiKey}`
        }
        break
      case "basic":
        if (config.apiKey) {
          const credentials = config.apiKey.includes(":") ? config.apiKey : `${config.username || ""}:${config.apiKey}`
          const encoded = Buffer.from(credentials).toString("base64")
          headers["Authorization"] = `Basic ${encoded}`
        }
        break
      case "none":
        break
      default:
        if (config.apiKey) {
          headers["Authorization"] = `Bearer ${config.apiKey}`
        }
    }

    return headers
  }

  async testConnection(config: AdapterConfig): Promise<{ success: boolean; error?: string; fields?: string[] }> {
    try {
      const authHeaders = this.buildAuthHeaders(config)

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...authHeaders,
        ...config.headers,
      }

      const response = await fetch(config.apiUrl!, {
        method: "GET",
        headers,
      })

      if (!response.ok) {
        return { success: false, error: `API returned ${response.status}: ${response.statusText}` }
      }

      try {
        const data = await response.json()
        const fields = this.detectFields(data, config.dataPath)
        return { success: true, fields }
      } catch {
        return { success: true, fields: [] }
      }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  private detectFields(data: any, dataPath?: string): string[] {
    let records = data

    if (dataPath) {
      const pathParts = dataPath.split(".")
      for (const part of pathParts) {
        records = records?.[part]
      }
    }

    if (records && typeof records === "object" && !Array.isArray(records)) {
      const possibleArrays = [
        { path: "data", value: records.data },
        { path: "results", value: records.results },
        { path: "items", value: records.items },
        { path: "contacts", value: records.contacts },
        { path: "records", value: records.records },
        { path: "users", value: records.users },
        { path: "entries", value: records.entries },
        { path: "list", value: records.list },
        { path: "rows", value: records.rows },
        { path: "response", value: records.response },
        { path: "payload", value: records.payload },
        { path: "data1.abstract_datas", value: records.data1?.abstract_datas },
        { path: "data.items", value: records.data?.items },
        { path: "data.results", value: records.data?.results },
        { path: "response.data", value: records.response?.data },
      ]

      const foundArray = possibleArrays.find((arr) => Array.isArray(arr.value) && arr.value.length > 0)

      if (foundArray) {
        records = foundArray.value
      } else {
        records = [records]
      }
    }

    if (!Array.isArray(records)) {
      records = []
    }

    const fieldSet = new Set<string>()
    const sampleRecords = records.slice(0, 10)

    const extractFields = (obj: any, prefix = ""): void => {
      if (!obj || typeof obj !== "object") return

      for (const key of Object.keys(obj)) {
        const value = obj[key]
        const fieldPath = prefix ? `${prefix}.${key}` : key

        fieldSet.add(fieldPath)

        if (value && typeof value === "object" && !Array.isArray(value) && prefix.split(".").length < 2) {
          extractFields(value, fieldPath)
        }
      }
    }

    for (const record of sampleRecords) {
      if (record && typeof record === "object") {
        extractFields(record)
      }
    }

    return Array.from(fieldSet).sort((a, b) => {
      const aDepth = a.split(".").length
      const bDepth = b.split(".").length
      if (aDepth !== bDepth) return aDepth - bDepth
      return a.localeCompare(b)
    })
  }

  async fetchContacts(config: AdapterConfig, mapping: FieldMapping, cursor?: string): Promise<AdapterResult> {
    try {
      const authHeaders = this.buildAuthHeaders(config)

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...authHeaders,
        ...config.headers,
      }

      let url = config.apiUrl!
      if (cursor) {
        const separator = url.includes("?") ? "&" : "?"
        url += `${separator}${config.paginationParam || "page"}=${cursor}`
      }

      const response = await fetch(url, {
        method: config.method || "GET",
        headers,
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()

      let records: any[] = data

      if (config.dataPath) {
        const pathParts = config.dataPath.split(".")
        for (const part of pathParts) {
          records = records?.[part]
        }
      }

      if (!Array.isArray(records)) {
        const possiblePaths = [
          { path: "data", value: data.data },
          { path: "results", value: data.results },
          { path: "items", value: data.items },
          { path: "contacts", value: data.contacts },
          { path: "records", value: data.records },
          { path: "users", value: data.users },
          { path: "data1.abstract_datas", value: data.data1?.abstract_datas },
          { path: "data.items", value: data.data?.items },
          { path: "data.results", value: data.data?.results },
          { path: "data.contacts", value: data.data?.contacts },
          { path: "response.data", value: data.response?.data },
        ]

        for (const p of possiblePaths) {
          if (Array.isArray(p.value) && p.value.length > 0) {
            records = p.value
            break
          }
        }
      }

      if (!Array.isArray(records)) {
        records = []
      }

      const contacts: Contact[] = []
      let skippedNoEmail = 0

      for (const record of records) {
        const email = this.findEmailInRecord(record, mapping.email)
        const phone = this.findPhoneInRecord(record, mapping.phone)

        if (!email && !phone) {
          skippedNoEmail++
          continue
        }

        contacts.push(this.mapContact(record, mapping, email || ""))
      }

      let nextCursor: string | undefined
      let hasMore = false

      if (config.paginationType === "cursor") {
        nextCursor = data[config.nextCursorPath || "next_cursor"]
        hasMore = !!nextCursor
      } else if (config.paginationType === "page") {
        const currentPage = Number.parseInt(cursor || "1")
        const totalPages = data[config.totalPagesPath || "total_pages"] || 1
        hasMore = currentPage < totalPages
        nextCursor = hasMore ? String(currentPage + 1) : undefined
      } else if (config.paginationType === "offset") {
        const offset = Number.parseInt(cursor || "0")
        const limit = config.limit || 100
        const total = data[config.totalPath || "total"] || data.data1?.total_count || 0
        hasMore = offset + limit < total
        nextCursor = hasMore ? String(offset + limit) : undefined
      }

      return {
        success: true,
        contacts,
        cursor: nextCursor,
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

  private findEmailInRecord(record: any, mappedField?: string): string | null {
    if (mappedField) {
      const value = mappedField.split(".").reduce((obj: any, key) => obj?.[key], record)
      if (value && typeof value === "string" && value.includes("@")) {
        return value.trim().toLowerCase()
      }
    }

    for (const fieldName of CustomApiAdapter.EMAIL_FIELD_VARIANTS) {
      const value = record[fieldName]
      if (value && typeof value === "string" && value.includes("@")) {
        return value.trim().toLowerCase()
      }
    }

    for (const key of Object.keys(record)) {
      const value = record[key]
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const fieldName of CustomApiAdapter.EMAIL_FIELD_VARIANTS) {
          const nestedValue = value[fieldName]
          if (nestedValue && typeof nestedValue === "string" && nestedValue.includes("@")) {
            return nestedValue.trim().toLowerCase()
          }
        }
      }
    }

    return null
  }

  private findPhoneInRecord(record: any, mappedField?: string): string | null {
    if (mappedField) {
      const value = mappedField.split(".").reduce((obj: any, key) => obj?.[key], record)
      if (value && typeof value === "string" && value.length >= 7) {
        return value.trim()
      }
    }

    for (const fieldName of CustomApiAdapter.PHONE_FIELD_VARIANTS) {
      const value = record[fieldName]
      if (value && typeof value === "string" && value.length >= 7) {
        return value.trim()
      }
    }

    return null
  }

  async fetchContactCount(config: AdapterConfig): Promise<number> {
    try {
      const result = await this.fetchContacts(config, { email: "email" })
      return result.contacts.length
    } catch {
      return 0
    }
  }

  private mapContact(record: any, mapping: FieldMapping, email?: string): Contact {
    const getValue = (path: string | undefined): any => {
      if (!path) return undefined
      return path.split(".").reduce((obj, key) => obj?.[key], record)
    }

    const findValue = (mappedField?: string, ...fallbacks: string[]): string | undefined => {
      if (mappedField) {
        const val = getValue(mappedField)
        if (val) return val
      }
      for (const field of fallbacks) {
        if (record[field]) return record[field]
      }
      return undefined
    }

    const firstName = findValue(
      mapping.first_name,
      "first_name",
      "firstName",
      "fname",
      "given_name",
      "givenName",
      "name",
    )
    const lastName = findValue(
      mapping.last_name,
      "last_name",
      "lastName",
      "lname",
      "family_name",
      "familyName",
      "surname",
    )
    const phone = findValue(
      mapping.phone,
      "phone",
      "Phone",
      "mobile",
      "Mobile",
      "mobile_no",
      "phone_number",
      "phoneNumber",
      "tel",
    )
    const company = findValue(
      mapping.company,
      "company",
      "Company",
      "organization",
      "Organization",
      "institution",
      "Institution",
      "affiliation",
      "department",
      "Department",
    )
    const jobTitle = findValue(
      mapping.job_title,
      "job_title",
      "jobTitle",
      "title",
      "Title",
      "position",
      "Position",
      "role",
      "Role",
      "user_type",
      "userType",
      "designation",
    )

    return {
      email: email || getValue(mapping.email) || "",
      firstName,
      lastName,
      phone,
      company,
      jobTitle,
      conference_city: record.conference_city,
      conference_country: record.conference_country,
      conference_name: record.conference_name,
      country_code: record.country_code,
      department: record.department,
      mobile_no: record.mobile_no,
      paper_id: record.paper_id,
      paper_title: record.paper_title,
      user_city: record.user_city,
      user_country: record.user_country,
      user_id: record.user_id,
      user_type: record.user_type,
      years_of_experience: record.years_of_experience,
      customFields: record,
    }
  }
}

export const customApiAdapter = new CustomApiAdapter()

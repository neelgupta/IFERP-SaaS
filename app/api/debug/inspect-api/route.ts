import { NextResponse } from "next/server"

export async function GET() {
  try {
    const apiUrl = "https://apidashboard.iferp.in/api/get-user-details-from-submitted-abstracts?limit=5"

    const response = await fetch(apiUrl, {
      headers: {
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      return NextResponse.json({
        error: `API returned ${response.status}`,
        statusText: response.statusText,
      })
    }

    const data = await response.json()

    // Analyze the response structure
    const analysis: any = {
      topLevelKeys: Object.keys(data),
      topLevelTypes: {},
      recordsFound: null,
      sampleRecord: null,
      allFieldsInSample: null,
      potentialEmailFields: [],
      potentialNameFields: [],
      potentialPhoneFields: [],
    }

    // Analyze top-level types
    for (const key of Object.keys(data)) {
      const value = data[key]
      analysis.topLevelTypes[key] = Array.isArray(value) ? `array (${value.length} items)` : typeof value
    }

    // Find the records array
    const findRecords = (obj: any, path = ""): { records: any[]; path: string } | null => {
      if (Array.isArray(obj) && obj.length > 0 && typeof obj[0] === "object") {
        return { records: obj, path: path || "root" }
      }
      if (typeof obj === "object" && obj !== null) {
        for (const key of Object.keys(obj)) {
          const result = findRecords(obj[key], path ? `${path}.${key}` : key)
          if (result) return result
        }
      }
      return null
    }

    const recordsResult = findRecords(data)
    if (recordsResult) {
      analysis.recordsFound = {
        path: recordsResult.path,
        count: recordsResult.records.length,
      }

      // Get sample record
      const sample = recordsResult.records[0]
      analysis.sampleRecord = sample

      // Get all fields
      const getAllFields = (obj: any, prefix = ""): string[] => {
        const fields: string[] = []
        for (const key of Object.keys(obj || {})) {
          const fullKey = prefix ? `${prefix}.${key}` : key
          fields.push(fullKey)
          if (typeof obj[key] === "object" && obj[key] !== null && !Array.isArray(obj[key])) {
            fields.push(...getAllFields(obj[key], fullKey))
          }
        }
        return fields
      }

      analysis.allFieldsInSample = getAllFields(sample)

      // Find potential email fields
      const emailPatterns = ["email", "mail", "e_mail", "e-mail", "emailaddress", "contact"]
      analysis.potentialEmailFields = analysis.allFieldsInSample.filter((f: string) =>
        emailPatterns.some((p) => f.toLowerCase().includes(p)),
      )

      // Find potential name fields
      const namePatterns = ["name", "first", "last", "full", "author", "user"]
      analysis.potentialNameFields = analysis.allFieldsInSample.filter((f: string) =>
        namePatterns.some((p) => f.toLowerCase().includes(p)),
      )

      // Find potential phone fields
      const phonePatterns = ["phone", "mobile", "tel", "contact", "cell"]
      analysis.potentialPhoneFields = analysis.allFieldsInSample.filter((f: string) =>
        phonePatterns.some((p) => f.toLowerCase().includes(p)),
      )

      // Check actual values for email-like content
      const findEmailValues = (obj: any, path = ""): { field: string; value: string }[] => {
        const results: { field: string; value: string }[] = []
        for (const key of Object.keys(obj || {})) {
          const value = obj[key]
          const fullPath = path ? `${path}.${key}` : key
          if (typeof value === "string" && value.includes("@") && value.includes(".")) {
            results.push({ field: fullPath, value })
          } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
            results.push(...findEmailValues(value, fullPath))
          }
        }
        return results
      }

      analysis.emailValuesFound = findEmailValues(sample)
    }

    return NextResponse.json(analysis, { status: 200 })
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error.message,
        stack: error.stack,
      },
      { status: 500 },
    )
  }
}

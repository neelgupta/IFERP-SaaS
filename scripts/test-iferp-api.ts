// Script to test the IFERP API and see what fields are returned

async function testApi() {
  const url = "https://apidashboard.iferp.in/api/get-user-details-from-submitted-abstracts?limit=5"

  console.log("Fetching from:", url)
  console.log("---")

  try {
    const response = await fetch(url)
    const data = await response.json()

    console.log("Response status:", response.status)
    console.log("---")

    // Show top-level structure
    console.log("Top-level keys:", Object.keys(data))
    console.log("---")

    // Check common nested paths
    const paths = ["data", "data1", "results", "items", "contacts", "records"]
    for (const path of paths) {
      if (data[path]) {
        console.log(
          `Found "${path}":`,
          typeof data[path],
          Array.isArray(data[path]) ? `(array of ${data[path].length})` : "",
        )
        if (typeof data[path] === "object" && !Array.isArray(data[path])) {
          console.log(`  - Keys in ${path}:`, Object.keys(data[path]))
        }
      }
    }
    console.log("---")

    // Try to find the array of records
    let records: any[] = []

    if (data.data1?.abstract_datas && Array.isArray(data.data1.abstract_datas)) {
      records = data.data1.abstract_datas
      console.log("Found records at: data1.abstract_datas")
    } else if (Array.isArray(data.data)) {
      records = data.data
      console.log("Found records at: data")
    } else if (Array.isArray(data.results)) {
      records = data.results
      console.log("Found records at: results")
    } else if (Array.isArray(data)) {
      records = data
      console.log("Found records at: root (array)")
    }

    console.log("Total records found:", records.length)
    console.log("---")

    if (records.length > 0) {
      // Show first record structure
      const firstRecord = records[0]
      console.log("FIRST RECORD - All fields:")
      console.log(JSON.stringify(firstRecord, null, 2))
      console.log("---")

      // List all field names
      console.log("Field names in first record:")
      const fields = Object.keys(firstRecord)
      fields.forEach((field, i) => {
        const value = firstRecord[field]
        const valueType = typeof value
        const preview =
          valueType === "string"
            ? `"${value.substring(0, 50)}${value.length > 50 ? "..." : ""}"`
            : valueType === "object"
              ? JSON.stringify(value).substring(0, 50)
              : String(value)
        console.log(`  ${i + 1}. ${field} (${valueType}): ${preview}`)
      })
      console.log("---")

      // Look for email-like fields
      console.log("Searching for email fields:")
      const emailFields = fields.filter((f) => f.toLowerCase().includes("email") || f.toLowerCase().includes("mail"))
      if (emailFields.length > 0) {
        emailFields.forEach((f) => {
          console.log(`  - ${f}: ${firstRecord[f]}`)
        })
      } else {
        console.log("  No fields with 'email' in name found!")
        // Check all string values for email patterns
        console.log("  Checking values for email patterns (@):")
        fields.forEach((f) => {
          const val = String(firstRecord[f] || "")
          if (val.includes("@") && val.includes(".")) {
            console.log(`    - ${f}: ${val}`)
          }
        })
      }

      // Look for name fields
      console.log("---")
      console.log("Searching for name fields:")
      const nameFields = fields.filter(
        (f) =>
          f.toLowerCase().includes("name") || f.toLowerCase().includes("author") || f.toLowerCase().includes("user"),
      )
      nameFields.forEach((f) => {
        console.log(`  - ${f}: ${firstRecord[f]}`)
      })

      // Look for phone fields
      console.log("---")
      console.log("Searching for phone fields:")
      const phoneFields = fields.filter(
        (f) =>
          f.toLowerCase().includes("phone") ||
          f.toLowerCase().includes("mobile") ||
          f.toLowerCase().includes("contact") ||
          f.toLowerCase().includes("cell"),
      )
      phoneFields.forEach((f) => {
        console.log(`  - ${f}: ${firstRecord[f]}`)
      })
    }
  } catch (error) {
    console.error("Error fetching API:", error)
  }
}

testApi()

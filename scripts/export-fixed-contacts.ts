import { neon } from "@neondatabase/serverless"
import { writeFileSync } from "fs"

async function exportFixedContacts() {
  const sql = neon(process.env.DATABASE_URL!)

  // Get all contacts that were fixed (10-digit phone with countryCode 91)
  const contacts = await sql`
    SELECT 
      "firstName",
      "lastName",
      email,
      phone as "correctedPhone",
      "countryCode"
    FROM synced_contacts
    WHERE LENGTH(phone) = 10 AND "countryCode" = '91'
    ORDER BY "firstName", "lastName"
  `

  const totalFixed = contacts.length

  // Build CSV content
  let csv = "First Name,Last Name,Email,Corrected Phone,Country Code\n"
  for (const c of contacts) {
    const firstName = (c.firstName || "").replace(/,/g, " ")
    const lastName = (c.lastName || "").replace(/,/g, " ")
    const email = (c.email || "").replace(/,/g, " ")
    csv += `${firstName},${lastName},${email},${c.correctedPhone},${c.countryCode}\n`
  }

  writeFileSync("/tmp/fixed-contacts-report.csv", csv)

  console.log(`\n========================================`)
  console.log(`  DUPLICATE COUNTRY CODE FIX REPORT`)
  console.log(`========================================\n`)
  console.log(`Total records fixed: ${totalFixed}`)
  console.log(``)
  console.log(`Issue: Phone numbers had country code '91' stored in both`)
  console.log(`the "countryCode" column AND as a prefix in the "phone" column.`)
  console.log(`Example: countryCode=91, phone=919865458778 → displayed as +91 919865458778`)
  console.log(``)
  console.log(`Fix applied: Stripped leading '91' from phone column.`)
  console.log(`Example: phone changed from 919865458778 → 9865458778`)
  console.log(`Now displays correctly as: +91 9865458778`)
  console.log(``)
  console.log(`--- First 50 fixed contacts ---\n`)

  const header = `${"First Name".padEnd(25)} ${"Last Name".padEnd(25)} ${"Email".padEnd(40)} ${"Corrected Phone".padEnd(15)}`
  console.log(header)
  console.log("-".repeat(header.length))

  for (const c of contacts.slice(0, 50)) {
    const fn = (c.firstName || "-").substring(0, 24).padEnd(25)
    const ln = (c.lastName || "-").substring(0, 24).padEnd(25)
    const em = (c.email || "-").substring(0, 39).padEnd(40)
    const ph = (c.correctedPhone || "-").padEnd(15)
    console.log(`${fn} ${ln} ${em} ${ph}`)
  }

  console.log(`\n... and ${totalFixed - 50} more records.`)
  console.log(`\nFull CSV exported to: /tmp/fixed-contacts-report.csv`)
}

exportFixedContacts().catch(console.error)

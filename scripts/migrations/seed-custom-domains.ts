/**
 * Seed script for Custom Domains
 *
 * This script seeds example custom domain data for development/testing.
 *
 * Usage:
 *   npx ts-node scripts/migrations/seed-custom-domains.ts
 */

import { PrismaClient } from "@prisma/client"
import { createHash, randomBytes } from "crypto"

const prisma = new PrismaClient()

function generateVerificationToken(domain: string, orgId: string): string {
  const data = `${domain}:${orgId}:${Date.now()}:${randomBytes(16).toString("hex")}`
  const hash = createHash("sha256").update(data).digest("hex")
  return `verify-${hash}`
}

async function main() {
  console.log("Seeding custom domains...")

  // Get first organization for demo
  const org = await prisma.organization.findFirst()

  if (!org) {
    console.log("No organization found. Please seed organizations first.")
    return
  }

  // Example custom domains
  const domains = [
    {
      domain: "conferences.example-university.edu",
      isApexDomain: false,
      subdomain: "conferences",
      baseDomain: "example-university.edu",
      verified: true,
      verifiedAt: new Date(),
      sslStatus: "ACTIVE" as const,
      status: "ACTIVE" as const,
      isPrimary: true,
      cnameTarget: "proxy.icmahcph.com",
      dnsRecordType: "CNAME",
    },
    {
      domain: "events.demo-org.com",
      isApexDomain: false,
      subdomain: "events",
      baseDomain: "demo-org.com",
      verified: false,
      sslStatus: "PENDING" as const,
      status: "PENDING" as const,
      isPrimary: false,
      cnameTarget: "proxy.icmahcph.com",
      dnsRecordType: "CNAME",
    },
  ]

  for (const domainData of domains) {
    const existingDomain = await prisma.customDomain.findUnique({
      where: { domain: domainData.domain },
    })

    if (existingDomain) {
      console.log(`Domain ${domainData.domain} already exists, skipping...`)
      continue
    }

    const verificationToken = generateVerificationToken(domainData.domain, org.id)

    await prisma.customDomain.create({
      data: {
        ...domainData,
        organizationId: org.id,
        verificationToken,
        verificationMethod: "dns_txt",
        dnsRecordsJson: {
          records: [
            {
              type: domainData.dnsRecordType,
              name: domainData.subdomain || "@",
              value: domainData.cnameTarget,
              ttl: 3600,
            },
            {
              type: "TXT",
              name: `_verification${domainData.subdomain ? "." + domainData.subdomain : ""}`,
              value: verificationToken,
              ttl: 3600,
            },
          ],
        },
      },
    })

    console.log(`Created domain: ${domainData.domain}`)
  }

  console.log("Custom domains seeding complete!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

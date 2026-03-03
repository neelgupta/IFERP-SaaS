import { PrismaClient } from "@prisma/client"
import { execSync } from "child_process"

const prisma = new PrismaClient()

async function setupDatabase() {
  try {
    console.log("[Setup] Starting database setup...")

    // Verify connection
    await prisma.$queryRaw`SELECT 1`
    console.log("[Setup] Database connection verified ✓")

    // Run migrations
    console.log("[Setup] Running Prisma migrations...")
    execSync("npx prisma migrate deploy", { stdio: "inherit" })
    console.log("[Setup] Migrations completed ✓")

    // Generate Prisma Client
    console.log("[Setup] Generating Prisma Client...")
    execSync("npx prisma generate", { stdio: "inherit" })
    console.log("[Setup] Prisma Client generated ✓")

    // Seed initial data
    console.log("[Setup] Seeding initial data...")
    const orgCount = await prisma.organization.count()

    if (orgCount === 0) {
      const org = await prisma.organization.create({
        data: {
          name: "Default Organization",
          slug: "default-org",
          status: "ACTIVE",
          subscriptionPlan: "ENTERPRISE",
        },
      })
      console.log("[Setup] Created default organization:", org.id, "✓")
    }

    console.log("[Setup] Database setup completed successfully!")
  } catch (error) {
    console.error("[Setup] Error:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

setupDatabase()

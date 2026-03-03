let prismaInstance: any = null

if (typeof window === "undefined") {
  try {
    const { PrismaClient } = require("@prisma/client")

    const globalForPrisma = global as unknown as { prisma: any }

    prismaInstance =
      globalForPrisma.prisma ||
      new PrismaClient({
        log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
        errorFormat: "pretty",
      })

    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = prismaInstance
    }
  } catch (error) {
    console.warn("[v0] Prisma initialization failed:", error)
    prismaInstance = null
  }
}

export const prisma = prismaInstance

export function isDatabaseConfigured(): boolean {
  if (!prisma) return false
  const dbUrl = process.env.DATABASE_URL
  return !!dbUrl && dbUrl !== "sqlite://:memory:" && !process.env.DATABASE_URL?.includes("file:")
}

export async function verifyDatabaseConnection(): Promise<{ connected: boolean; error?: string }> {
  if (!prisma) {
    return { connected: false, error: "Database not configured" }
  }
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log("[v0] Database connection verified")
    return { connected: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    console.error("[v0] Database connection failed:", message)
    return { connected: false, error: message }
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (!prisma) return
  try {
    await prisma.$disconnect()
    console.log("[v0] Database disconnected")
  } catch (error) {
    console.error("[v0] Error during disconnect:", error)
  }
}

export async function getDatabaseHealth() {
  if (!prisma) {
    return { status: "unconfigured", error: "Database not configured" }
  }
  try {
    const startTime = Date.now()
    await prisma.$queryRaw`SELECT 1`
    const responseTime = Date.now() - startTime
    let poolInfo = {}

    try {
      const result = await prisma.$queryRaw`
        SELECT 
          count(*) as total_connections,
          state
        FROM pg_stat_activity
        WHERE datname = current_database()
        GROUP BY state
      `
      poolInfo = result
    } catch {
      // Connection pool info not available
    }

    return {
      status: "healthy",
      responseTime: `${responseTime}ms`,
      poolInfo,
    }
  } catch (error) {
    return {
      status: "unhealthy",
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

export default prisma

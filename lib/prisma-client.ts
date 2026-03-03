import { neon } from "@neondatabase/serverless"

// Create a Neon SQL client
let sql: ReturnType<typeof neon> | null = null

if (typeof window === "undefined" && process.env.DATABASE_URL) {
  try {
    sql = neon(process.env.DATABASE_URL)
  } catch (error) {
    console.error("[v0] Failed to initialize Neon client:", error)
    sql = null
  }
}

// Prisma-compatible wrapper for basic operations
export const prisma = sql
  ? {
      $queryRaw: async (strings: TemplateStringsArray, ...values: any[]) => {
        if (!sql) throw new Error("Database not configured")
        const query = strings.reduce((acc, str, i) => acc + str + (values[i] !== undefined ? `$${i + 1}` : ""), "")
        return sql(query, values)
      },
      $queryRawUnsafe: async (query: string, ...values: any[]) => {
        if (!sql) throw new Error("Database not configured")
        return sql(query, values)
      },
      $executeRaw: async (strings: TemplateStringsArray, ...values: any[]) => {
        if (!sql) throw new Error("Database not configured")
        const query = strings.reduce((acc, str, i) => acc + str + (values[i] !== undefined ? `$${i + 1}` : ""), "")
        await sql(query, values)
        return { count: 1 }
      },
      $executeRawUnsafe: async (query: string, ...values: any[]) => {
        if (!sql) throw new Error("Database not configured")
        await sql(query, values)
        return { count: 1 }
      },
      $disconnect: async () => {
        // Neon serverless doesn't need explicit disconnect
      },
    }
  : null

export const neonSql = sql
export default prisma

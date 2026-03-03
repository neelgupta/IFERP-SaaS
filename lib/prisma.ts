import { neonSql, prisma as dbPrisma } from "./db"

export const prisma = dbPrisma
export const sql = neonSql

// Prevent multiple instances in development
const globalForPrisma = globalThis as unknown as {
  prisma: typeof prisma | undefined
}

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export default prisma

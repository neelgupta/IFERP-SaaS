import { execSync } from "child_process"

export async function runMigrations(): Promise<void> {
  console.log("[v0] Running database migrations...")
  try {
    execSync("prisma migrate deploy", {
      stdio: "inherit",
      cwd: process.cwd(),
    })
    console.log("[v0] Database migrations completed successfully")
  } catch (error) {
    console.error("[v0] Database migrations failed:", error)
    throw error
  }
}

export async function createMigration(name: string): Promise<void> {
  console.log(`[v0] Creating migration: ${name}`)
  try {
    execSync(`prisma migrate dev --name ${name}`, {
      stdio: "inherit",
      cwd: process.cwd(),
    })
    console.log(`[v0] Migration '${name}' created successfully`)
  } catch (error) {
    console.error(`[v0] Failed to create migration '${name}':`, error)
    throw error
  }
}

export async function resetDatabase(): Promise<void> {
  console.log("[v0] WARNING: Resetting database (all data will be deleted)...")
  try {
    execSync("prisma migrate reset --force", {
      stdio: "inherit",
      cwd: process.cwd(),
    })
    console.log("[v0] Database reset completed")
  } catch (error) {
    console.error("[v0] Database reset failed:", error)
    throw error
  }
}

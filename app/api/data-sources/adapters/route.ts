import { NextResponse } from "next/server"
import { getSupportedAdapters, getDefaultMapping } from "@/lib/sync/adapter-factory"

// Get list of supported adapters and their default field mappings
export async function GET() {
  const adapters = getSupportedAdapters()

  const adaptersWithMappings = adapters.map((adapter) => ({
    ...adapter,
    defaultMapping: getDefaultMapping(adapter.type),
  }))

  return NextResponse.json({
    adapters: adaptersWithMappings,
  })
}

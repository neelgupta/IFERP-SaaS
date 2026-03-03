/**
 * Platform Configuration API
 *
 * Returns the current platform configuration for DNS setup.
 * Used by the domain management UI to display correct DNS records.
 */

import { NextResponse } from "next/server"
import { getPlatformConfig, isPlatformConfigured, getConfigurationWarnings } from "@/lib/platform-config"

export async function GET() {
  try {
    const config = await getPlatformConfig()
    const isConfigured = isPlatformConfigured()
    const warnings = getConfigurationWarnings()

    return NextResponse.json({
      success: true,
      config: {
        domain: config.domain,
        serverIp: config.serverIp,
        loadBalancerCname: config.loadBalancerCname,
        hostingProvider: config.hostingProvider,
        preferredRecordType: config.preferredRecordType,
        isDevelopment: config.isDevelopment,
      },
      isConfigured,
      warnings,
    })
  } catch (error) {
    console.error("Error getting platform config:", error)
    return NextResponse.json({ success: false, error: "Failed to get platform configuration" }, { status: 500 })
  }
}

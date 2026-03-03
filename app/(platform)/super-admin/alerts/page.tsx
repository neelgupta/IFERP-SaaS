import { neon } from "@neondatabase/serverless"
import { AlertsClientPage } from "./alerts-client"

const sql = neon(process.env.DATABASE_URL!)

async function getAlertsData() {
  try {
    const alerts = await sql`
      SELECT 
        id,
        organization_name as "organizationName",
        alert_type as "alertType",
        severity,
        message,
        threshold_value as "thresholdValue",
        current_value as "currentValue",
        is_resolved as "isResolved",
        created_at as "createdAt"
      FROM platform_alerts
      WHERE is_resolved = false
      ORDER BY 
        CASE severity 
          WHEN 'CRITICAL' THEN 1 
          WHEN 'WARNING' THEN 2 
          ELSE 3 
        END,
        created_at DESC
      LIMIT 50
    `

    return { alerts: alerts || [] }
  } catch (error) {
    console.error("[v0] Error fetching alerts:", error)
    return { alerts: [] }
  }
}

export default async function AlertsPage() {
  const { alerts } = await getAlertsData()
  return <AlertsClientPage initialAlerts={alerts} />
}

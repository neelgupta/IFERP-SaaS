import { neon } from "@neondatabase/serverless"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Users, Building2, AlertTriangle } from "lucide-react"

const sql = neon(process.env.DATABASE_URL!)

async function getAnalyticsData() {
  try {
    // Get organization stats by status
    const orgStats = await sql`
      SELECT 
        status,
        COUNT(*) as count
      FROM "Organization"
      GROUP BY status
    `

    const totalOrganizations = orgStats.reduce((sum: number, s: any) => sum + Number(s.count), 0)
    const activeOrganizations = Number(orgStats.find((s: any) => s.status === "ACTIVE")?.count || 0)
    const trialOrganizations = Number(orgStats.find((s: any) => s.status === "TRIAL")?.count || 0)
    const suspendedOrganizations = Number(orgStats.find((s: any) => s.status === "SUSPENDED")?.count || 0)

    // Get plan distribution
    const planDistribution = await sql`
      SELECT 
        "subscriptionPlan",
        COUNT(*) as count
      FROM "Organization"
      WHERE status IN ('ACTIVE', 'TRIAL')
      GROUP BY "subscriptionPlan"
    `

    const totalActive = planDistribution.reduce((sum: number, p: any) => sum + Number(p.count), 0)
    const planDist = planDistribution.map((p: any) => ({
      planName: p.subscriptionPlan,
      count: Number(p.count),
      percentage: totalActive > 0 ? Math.round((Number(p.count) / totalActive) * 100) : 0,
    }))

    // Get module adoption
    const moduleAdoption = await sql`
      SELECT 
        "moduleName",
        COUNT(*) as subscriptions
      FROM "ModuleSubscription"
      WHERE "isEnabled" = true
      GROUP BY "moduleName"
    `

    const moduleAdopt = moduleAdoption.map((m: any) => ({
      moduleName: m.moduleName,
      subscriptions: Number(m.subscriptions),
      percentage: totalActive > 0 ? Math.round((Number(m.subscriptions) / totalActive) * 100) : 0,
    }))

    // Calculate trial conversion (mock for now - would need historical data)
    const trialConversion = {
      totalTrials: trialOrganizations + activeOrganizations, // Approximation
      converted: activeOrganizations,
      inProgress: trialOrganizations,
      conversionRate:
        trialOrganizations + activeOrganizations > 0
          ? Math.round((activeOrganizations / (trialOrganizations + activeOrganizations)) * 100)
          : 0,
    }

    return {
      overview: {
        totalOrganizations,
        activeOrganizations,
        trialOrganizations,
        suspendedOrganizations,
      },
      planDistribution: planDist,
      moduleAdoption: moduleAdopt,
      trialConversion,
    }
  } catch (error) {
    console.error("[v0] Error fetching analytics:", error)
    return {
      overview: {
        totalOrganizations: 0,
        activeOrganizations: 0,
        trialOrganizations: 0,
        suspendedOrganizations: 0,
      },
      planDistribution: [],
      moduleAdoption: [],
      trialConversion: {
        totalTrials: 0,
        converted: 0,
        inProgress: 0,
        conversionRate: 0,
      },
    }
  }
}

export default async function AnalyticsPage() {
  const { overview, planDistribution, moduleAdoption, trialConversion } = await getAnalyticsData()

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Platform Analytics</h1>
        <p className="text-muted-foreground">Monitor platform growth and adoption metrics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <Building2 className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="text-3xl font-bold">{overview.totalOrganizations}</div>
          <div className="text-sm text-muted-foreground">Total Organizations</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            <Badge variant="secondary">Active</Badge>
          </div>
          <div className="text-3xl font-bold">{overview.activeOrganizations}</div>
          <div className="text-sm text-muted-foreground">Active Clients</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
            <Badge variant="secondary">Trial</Badge>
          </div>
          <div className="text-3xl font-bold">{overview.trialOrganizations}</div>
          <div className="text-sm text-muted-foreground">In Trial Period</div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            <Badge variant="destructive">Suspended</Badge>
          </div>
          <div className="text-3xl font-bold">{overview.suspendedOrganizations}</div>
          <div className="text-sm text-muted-foreground">Suspended</div>
        </Card>
      </div>

      <Card className="p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">Plan Distribution</h3>
        {planDistribution.length === 0 ? (
          <p className="text-muted-foreground text-sm">No plan data available</p>
        ) : (
          <div className="space-y-4">
            {planDistribution.map((plan: any) => (
              <div key={plan.planName}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{plan.planName}</span>
                  <span className="text-sm text-muted-foreground">
                    {plan.count} orgs ({plan.percentage}%)
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${plan.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Module Adoption</h3>
          {moduleAdoption.length === 0 ? (
            <p className="text-muted-foreground text-sm">No module adoption data available</p>
          ) : (
            <div className="space-y-3">
              {moduleAdoption.map((module: any) => (
                <div key={module.moduleName} className="flex items-center justify-between">
                  <span className="text-sm">{module.moduleName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{module.subscriptions}</span>
                    <Badge variant="secondary" className="text-xs">
                      {module.percentage}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Trial Conversion</h3>
          <div className="space-y-4">
            <div className="text-center py-4">
              <div className="text-5xl font-bold mb-2">{trialConversion.conversionRate}%</div>
              <div className="text-sm text-muted-foreground">Conversion Rate</div>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t">
              <div className="text-center">
                <div className="text-2xl font-bold">{trialConversion.totalTrials}</div>
                <div className="text-xs text-muted-foreground">Total Trials</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{trialConversion.converted}</div>
                <div className="text-xs text-muted-foreground">Converted</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-amber-600">{trialConversion.inProgress}</div>
                <div className="text-xs text-muted-foreground">In Progress</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

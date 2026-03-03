import { neon } from "@neondatabase/serverless"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Users,
  Building2,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react"

const sql = neon(process.env.DATABASE_URL!)

async function getRegistrationAnalytics() {
  try {
    // Total registrations across all orgs
    const totalResult = await sql`
      SELECT COUNT(*) as total FROM "Registration"
    `
    const totalRegistrations = Number(totalResult[0]?.total || 0)

    // Registrations by status
    const byStatus = await sql`
      SELECT status, COUNT(*) as count
      FROM "Registration"
      GROUP BY status
      ORDER BY count DESC
    `

    // Registrations by org
    const byOrg = await sql`
      SELECT
        o.name as "orgName",
        o.id as "orgId",
        COUNT(r.id) as "registrationCount",
        SUM(CASE WHEN r."isPaid" = true THEN 1 ELSE 0 END) as "paidCount",
        COALESCE(SUM(CASE WHEN r."isPaid" = true THEN r."totalAmount" ELSE 0 END), 0) as "totalRevenue",
        r.currency
      FROM "Organization" o
      LEFT JOIN "Registration" r ON r."organizationId" = o.id
      GROUP BY o.id, o.name, r.currency
      HAVING COUNT(r.id) > 0
      ORDER BY "registrationCount" DESC
    `

    // Revenue totals by currency
    const revenueByCurrency = await sql`
      SELECT
        currency,
        SUM("totalAmount") as total,
        COUNT(*) as "paidCount"
      FROM "Registration"
      WHERE "isPaid" = true AND "totalAmount" > 0
      GROUP BY currency
    `

    // Registrations by pricing tier
    const byTier = await sql`
      SELECT
        "pricingTier",
        COUNT(*) as count
      FROM "Registration"
      WHERE "pricingTier" IS NOT NULL
      GROUP BY "pricingTier"
      ORDER BY count DESC
    `

    // Registrations by participation mode
    const byMode = await sql`
      SELECT
        "participationMode",
        COUNT(*) as count
      FROM "Registration"
      WHERE "participationMode" IS NOT NULL
      GROUP BY "participationMode"
      ORDER BY count DESC
    `

    // Conversion funnel
    const funnel = await sql`
      SELECT
        "registrationStep",
        COUNT(*) as count
      FROM "Registration"
      GROUP BY "registrationStep"
      ORDER BY count DESC
    `

    // Recent registrations (last 30 days trend)
    const dailyTrend = await sql`
      SELECT
        DATE("createdAt") as date,
        COUNT(*) as count
      FROM "Registration"
      WHERE "createdAt" >= NOW() - INTERVAL '30 days'
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `

    // Top referral sources
    const topReferrals = await sql`
      SELECT
        COALESCE("referralSource", 'Direct') as source,
        COUNT(*) as count
      FROM "Registration"
      GROUP BY "referralSource"
      ORDER BY count DESC
      LIMIT 10
    `

    return {
      totalRegistrations,
      byStatus: byStatus.map((s: any) => ({ status: s.status, count: Number(s.count) })),
      byOrg: byOrg.map((o: any) => ({
        orgName: o.orgName,
        orgId: o.orgId,
        registrationCount: Number(o.registrationCount),
        paidCount: Number(o.paidCount),
        totalRevenue: Number(o.totalRevenue),
        currency: o.currency || "INR",
      })),
      revenueByCurrency: revenueByCurrency.map((r: any) => ({
        currency: r.currency || "INR",
        total: Number(r.total),
        paidCount: Number(r.paidCount),
      })),
      byTier: byTier.map((t: any) => ({ tier: t.pricingTier, count: Number(t.count) })),
      byMode: byMode.map((m: any) => ({ mode: m.participationMode, count: Number(m.count) })),
      funnel: funnel.map((f: any) => ({ step: f.registrationStep, count: Number(f.count) })),
      dailyTrend: dailyTrend.map((d: any) => ({ date: d.date, count: Number(d.count) })),
      topReferrals: topReferrals.map((r: any) => ({ source: r.source, count: Number(r.count) })),
    }
  } catch (error) {
    console.error("Failed to fetch registration analytics:", error)
    return {
      totalRegistrations: 0,
      byStatus: [],
      byOrg: [],
      revenueByCurrency: [],
      byTier: [],
      byMode: [],
      funnel: [],
      dailyTrend: [],
      topReferrals: [],
    }
  }
}

const statusConfig: Record<string, { color: string; icon: typeof CheckCircle2 }> = {
  CONFIRMED: { color: "bg-emerald-500/10 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  PENDING: { color: "bg-amber-500/10 text-amber-700 border-amber-200", icon: Clock },
  CANCELLED: { color: "bg-red-500/10 text-red-700 border-red-200", icon: XCircle },
  WAITLISTED: { color: "bg-blue-500/10 text-blue-700 border-blue-200", icon: Clock },
  CHECKED_IN: { color: "bg-emerald-500/10 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  NO_SHOW: { color: "bg-muted text-muted-foreground border-border", icon: AlertTriangle },
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export default async function SuperAdminRegistrationsPage() {
  const data = await getRegistrationAnalytics()

  const confirmed = data.byStatus.find((s) => s.status === "CONFIRMED")?.count || 0
  const pending = data.byStatus.find((s) => s.status === "PENDING")?.count || 0
  const conversionRate = data.totalRegistrations > 0
    ? Math.round((confirmed / data.totalRegistrations) * 100)
    : 0

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Registration Analytics</h1>
        <p className="text-muted-foreground mt-1">Cross-organization registration overview and revenue tracking</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Registrations</p>
              <p className="text-2xl font-bold">{data.totalRegistrations.toLocaleString()}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Confirmed</p>
              <p className="text-2xl font-bold">{confirmed.toLocaleString()}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold">{pending.toLocaleString()}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Conversion Rate</p>
              <p className="text-2xl font-bold">{conversionRate}%</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue by Currency */}
      {data.revenueByCurrency.length > 0 && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Revenue Summary
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.revenueByCurrency.map((r) => (
              <div key={r.currency} className="p-4 rounded-lg border bg-card">
                <p className="text-sm text-muted-foreground">{r.currency} Revenue</p>
                <p className="text-2xl font-bold mt-1">{formatCurrency(r.total, r.currency)}</p>
                <p className="text-xs text-muted-foreground mt-1">{r.paidCount} paid registrations</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* By Organization */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Registrations by Organization
        </h2>
        {data.byOrg.length === 0 ? (
          <p className="text-sm text-muted-foreground">No registration data available yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2 font-medium text-muted-foreground">Organization</th>
                  <th className="text-right py-3 px-2 font-medium text-muted-foreground">Registrations</th>
                  <th className="text-right py-3 px-2 font-medium text-muted-foreground">Paid</th>
                  <th className="text-right py-3 px-2 font-medium text-muted-foreground">Revenue</th>
                  <th className="text-right py-3 px-2 font-medium text-muted-foreground">Conversion</th>
                </tr>
              </thead>
              <tbody>
                {data.byOrg.map((org) => (
                  <tr key={org.orgId} className="border-b last:border-0">
                    <td className="py-3 px-2 font-medium">{org.orgName}</td>
                    <td className="py-3 px-2 text-right">{org.registrationCount}</td>
                    <td className="py-3 px-2 text-right">{org.paidCount}</td>
                    <td className="py-3 px-2 text-right">{formatCurrency(org.totalRevenue, org.currency)}</td>
                    <td className="py-3 px-2 text-right">
                      {org.registrationCount > 0
                        ? Math.round((org.paidCount / org.registrationCount) * 100)
                        : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By Status */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Status Breakdown</h2>
          <div className="space-y-3">
            {data.byStatus.map((s) => {
              const config = statusConfig[s.status] || statusConfig.PENDING
              const percentage = data.totalRegistrations > 0
                ? Math.round((s.count / data.totalRegistrations) * 100)
                : 0
              return (
                <div key={s.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={config.color}>
                      {s.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-12 text-right">{s.count}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* By Pricing Tier */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Pricing Tier Distribution</h2>
          <div className="space-y-3">
            {data.byTier.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tier data available yet.</p>
            ) : (
              data.byTier.map((t) => {
                const percentage = data.totalRegistrations > 0
                  ? Math.round((t.count / data.totalRegistrations) * 100)
                  : 0
                return (
                  <div key={t.tier} className="flex items-center justify-between">
                    <span className="text-sm">{t.tier.replace("_", " ")}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-12 text-right">{t.count}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </Card>

        {/* By Participation Mode */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Participation Mode</h2>
          <div className="space-y-3">
            {data.byMode.length === 0 ? (
              <p className="text-sm text-muted-foreground">No mode data available yet.</p>
            ) : (
              data.byMode.map((m) => {
                const percentage = data.totalRegistrations > 0
                  ? Math.round((m.count / data.totalRegistrations) * 100)
                  : 0
                return (
                  <div key={m.mode} className="flex items-center justify-between">
                    <span className="text-sm">{m.mode.replace("_", " ")}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-12 text-right">{m.count}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </Card>

        {/* Top Referral Sources */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Top Referral Sources</h2>
          <div className="space-y-3">
            {data.topReferrals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No referral data available yet.</p>
            ) : (
              data.topReferrals.map((r) => {
                const percentage = data.totalRegistrations > 0
                  ? Math.round((r.count / data.totalRegistrations) * 100)
                  : 0
                return (
                  <div key={r.source} className="flex items-center justify-between">
                    <span className="text-sm">{r.source}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-12 text-right">{r.count}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </Card>
      </div>

      {/* Registration Funnel */}
      {data.funnel.length > 0 && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Registration Funnel (by step)</h2>
          <div className="space-y-2">
            {data.funnel.map((f, i) => {
              const maxCount = data.funnel[0]?.count || 1
              const percentage = Math.round((f.count / maxCount) * 100)
              return (
                <div key={f.step || `step-${i}`} className="flex items-center gap-4">
                  <span className="text-sm w-40 shrink-0 capitalize">
                    {(f.step || "unknown").replace("_", " ")}
                  </span>
                  <div className="flex-1 h-8 rounded bg-muted overflow-hidden">
                    <div
                      className="h-full rounded bg-primary/80 flex items-center px-3"
                      style={{ width: `${Math.max(percentage, 5)}%` }}
                    >
                      <span className="text-xs font-medium text-primary-foreground">{f.count}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}

"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useRole } from "@/lib/contexts/role-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Users, UserCheck, Clock, CreditCard, Monitor, MapPin, Loader2 } from "lucide-react"

interface Analytics {
  totals: {
    total: number
    confirmed: number
    pending: number
    cancelled: number
    checkedIn: number
    paid: number
    revenue: number
    inPerson: number
    virtual: number
  }
  byCategory: { category: string; categoryType: string; count: number; revenue: number }[]
  byConference: { conference: string; count: number; revenue: number }[]
  byDay: { date: string; count: number }[]
  bySource: { source: string; count: number }[]
  funnel: {
    personalInfo: number
    participation: number
    presentation: number
    category: number
    participants: number
    payment: number
    completed: number
  }
}

export default function AdminRegistrationAnalyticsPage() {
  const router = useRouter()
  const { activeRole, setActiveRole, userRoles } = useRole()
  const [data, setData] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userRoles.includes("ADMIN")) {
      router.push("/dashboard")
      return
    }
    if (activeRole !== "ADMIN") {
      setActiveRole("ADMIN")
    }
  }, [activeRole, setActiveRole, userRoles, router])

  const fetchAnalytics = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/registrations/analytics")
      if (res.ok) {
        setData(await res.json())
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const formatCurrency = (amount: number) => `₹${Number(amount || 0).toLocaleString("en-IN")}`

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!data) return null

  const { totals, byCategory, byConference, bySource, funnel } = data
  const funnelSteps = [
    { label: "Personal Info", value: Number(funnel?.personalInfo || 0) },
    { label: "Participation", value: Number(funnel?.participation || 0) },
    { label: "Presentation", value: Number(funnel?.presentation || 0) },
    { label: "Category", value: Number(funnel?.category || 0) },
    { label: "Participants", value: Number(funnel?.participants || 0) },
    { label: "Payment", value: Number(funnel?.payment || 0) },
    { label: "Completed", value: Number(funnel?.completed || 0) },
  ]
  const maxFunnel = Math.max(...funnelSteps.map((s) => s.value), 1)

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/admin/registrations")} className="bg-transparent">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Registration Analytics</h1>
          <p className="text-sm text-muted-foreground">Overview of all conference registrations</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-blue-50 p-2"><Users className="h-5 w-5 text-blue-600" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{Number(totals.total)}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-green-50 p-2"><UserCheck className="h-5 w-5 text-green-600" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{Number(totals.confirmed)}</p>
              <p className="text-xs text-muted-foreground">Confirmed</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-amber-50 p-2"><Clock className="h-5 w-5 text-amber-600" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{Number(totals.pending)}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-emerald-50 p-2"><CreditCard className="h-5 w-5 text-emerald-600" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{formatCurrency(totals.revenue)}</p>
              <p className="text-xs text-muted-foreground">Revenue</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-lg bg-violet-50 p-2"><MapPin className="h-5 w-5 text-violet-600" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">{Number(totals.inPerson)}</p>
              <p className="text-xs text-muted-foreground">In-Person</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Registration Funnel */}
        <Card>
          <CardHeader>
            <CardTitle>Registration Funnel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {funnelSteps.map((step, i) => (
              <div key={step.label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{step.label}</span>
                  <span className="font-medium text-foreground">{step.value}</span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground transition-all"
                    style={{ width: `${(step.value / maxFunnel) * 100}%`, opacity: 1 - i * 0.1 }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* By Category */}
        <Card>
          <CardHeader>
            <CardTitle>By Category</CardTitle>
          </CardHeader>
          <CardContent>
            {byCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet</p>
            ) : (
              <div className="space-y-4">
                {byCategory.map((c) => (
                  <div key={c.category} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">{c.category}</p>
                      <p className="text-xs text-muted-foreground">{c.categoryType}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-foreground">{Number(c.count)} registrations</p>
                      <p className="text-xs text-muted-foreground">{formatCurrency(c.revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* By Conference */}
        <Card>
          <CardHeader>
            <CardTitle>By Conference</CardTitle>
          </CardHeader>
          <CardContent>
            {byConference.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet</p>
            ) : (
              <div className="space-y-4">
                {byConference.map((c) => (
                  <div key={c.conference} className="flex items-center justify-between">
                    <p className="font-medium text-foreground">{c.conference}</p>
                    <div className="text-right">
                      <p className="font-medium text-foreground">{Number(c.count)}</p>
                      <p className="text-xs text-muted-foreground">{formatCurrency(c.revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* By Source */}
        <Card>
          <CardHeader>
            <CardTitle>By Referral Source</CardTitle>
          </CardHeader>
          <CardContent>
            {bySource.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data yet</p>
            ) : (
              <div className="space-y-3">
                {bySource.map((s) => {
                  const maxSource = Math.max(...bySource.map((x) => Number(x.count)), 1)
                  return (
                    <div key={s.source} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{s.source}</span>
                        <span className="font-medium text-foreground">{Number(s.count)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-foreground"
                          style={{ width: `${(Number(s.count) / maxSource) * 100}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

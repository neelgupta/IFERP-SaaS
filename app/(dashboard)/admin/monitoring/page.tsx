"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, CheckCircle, TrendingDown } from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface Incident {
  id: string
  monitorName: string
  status: "up" | "down" | "degraded"
  startedAt: string
  resolvedAt?: string
  durationMinutes?: number
  errorMessage?: string
}

export default function MonitoringPage() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const response = await fetch("/api/admin/monitoring/incidents")
        if (response.ok) {
          const data = await response.json()
          setIncidents(data.incidents || [])
        }
      } catch (error) {
        console.log("[v0] Failed to fetch incidents:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchIncidents()
    const interval = setInterval(fetchIncidents, 30000) // Refresh every 30s

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Monitoring & Incidents</h1>
        <p className="text-muted-foreground">Real-time uptime and error tracking</p>
      </div>

      <Tabs defaultValue="incidents" className="w-full">
        <TabsList>
          <TabsTrigger value="incidents">Recent Incidents</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="errors">Top Errors</TabsTrigger>
        </TabsList>

        <TabsContent value="incidents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Incident Timeline</CardTitle>
              <CardDescription>Last 30 days of downtime and degradation events</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-muted-foreground">Loading incidents...</p>
              ) : incidents.length === 0 ? (
                <p className="text-muted-foreground">No incidents recorded</p>
              ) : (
                <div className="space-y-3">
                  {incidents.map((incident) => (
                    <IncidentCard key={incident.id} incident={incident} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>Response Time Trend</CardTitle>
              <CardDescription>Average response times over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={generateMockChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="responseTime" stroke="#3B82F6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="errors">
          <Card>
            <CardHeader>
              <CardTitle>Top Errors (24h)</CardTitle>
              <CardDescription>Most frequent errors in the last 24 hours</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <ErrorRow title="Newsletter API Timeout" count={12} trend="up" />
                <ErrorRow title="Database Connection Pool Exhausted" count={8} trend="stable" />
                <ErrorRow title="SendGrid Rate Limit" count={5} trend="down" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function IncidentCard({ incident }: { incident: Incident }) {
  const isResolved = incident.resolvedAt !== null
  const duration = incident.durationMinutes ? `${incident.durationMinutes} min` : "Ongoing"

  return (
    <div className="flex items-start gap-3 p-3 border rounded-lg">
      <div className="mt-1">
        {isResolved ? (
          <CheckCircle className="h-5 w-5 text-green-600" />
        ) : (
          <AlertCircle className="h-5 w-5 text-red-600" />
        )}
      </div>
      <div className="flex-1">
        <p className="font-medium">{incident.monitorName}</p>
        <p className="text-sm text-muted-foreground">
          {new Date(incident.startedAt).toLocaleString()} - {duration}
        </p>
        {incident.errorMessage && <p className="text-sm text-destructive mt-1">{incident.errorMessage}</p>}
      </div>
    </div>
  )
}

function ErrorRow({ title, count, trend }: { title: string; count: number; trend: string }) {
  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div>
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{count} occurrences</p>
      </div>
      <TrendingDown className={trend === "down" ? "h-5 w-5 text-green-600" : "h-5 w-5 text-red-600"} />
    </div>
  )
}

function generateMockChartData() {
  const data = []
  for (let i = 0; i < 7; i++) {
    data.push({
      time: `Day ${i + 1}`,
      responseTime: Math.random() * 500 + 100,
    })
  }
  return data
}

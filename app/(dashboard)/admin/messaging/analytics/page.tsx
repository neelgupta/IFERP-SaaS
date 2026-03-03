"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, TrendingUp, TrendingDown, Minus } from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts"

interface AnalyticsData {
  overview: {
    totalMessagesSent: number
    totalMessagesReceived: number
    activeThreads: number
    avgResponseTime: number
    changeMessagesSent: number
    changeMessagesReceived: number
    changeActiveThreads: number
    changeResponseTime: number
  }
  violations: {
    total: number
    byType: {
      email: number
      phone: number
      socialMedia: number
      whatsapp: number
      skype: number
    }
    trend: number
  }
  topSalesReps: Array<{
    name: string
    messagesSent: number
    responseTime: number
    violations: number
  }>
  messagesByDay: Array<{
    day: string
    sent: number
    received: number
  }>
  responseTimeByDay: Array<{
    day: string
    time: number
  }>
}

const emptyAnalyticsData: AnalyticsData = {
  overview: {
    totalMessagesSent: 0,
    totalMessagesReceived: 0,
    activeThreads: 0,
    avgResponseTime: 0,
    changeMessagesSent: 0,
    changeMessagesReceived: 0,
    changeActiveThreads: 0,
    changeResponseTime: 0,
  },
  violations: {
    total: 0,
    byType: {
      email: 0,
      phone: 0,
      socialMedia: 0,
      whatsapp: 0,
      skype: 0,
    },
    trend: 0,
  },
  topSalesReps: [],
  messagesByDay: [],
  responseTimeByDay: [],
}

export default function MessagingAnalyticsPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [period, setPeriod] = useState("7d")
  const [data, setData] = useState<AnalyticsData>(emptyAnalyticsData)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetch(`/api/messaging/analytics?period=${period}`)
        if (response.ok) {
          const result = await response.json()
          setData({
            overview: result.overview || emptyAnalyticsData.overview,
            violations: result.violations || emptyAnalyticsData.violations,
            topSalesReps: result.topSalesReps || [],
            messagesByDay: result.messagesByDay || [],
            responseTimeByDay: result.responseTimeByDay || [],
          })
        } else {
          const errorData = await response.json()
          setError(errorData.error || "Failed to fetch analytics")
          setData(emptyAnalyticsData)
        }
      } catch (error) {
        console.error("Error fetching analytics:", error)
        setError("Failed to connect to analytics service")
        setData(emptyAnalyticsData)
      } finally {
        setIsLoading(false)
      }
    }

    fetchAnalytics()
  }, [period])

  const violationsByType = [
    { name: "Email", value: data.violations.byType.email, color: "#ef4444" },
    { name: "Phone", value: data.violations.byType.phone, color: "#f97316" },
    { name: "Social Media", value: data.violations.byType.socialMedia, color: "#eab308" },
    { name: "WhatsApp", value: data.violations.byType.whatsapp, color: "#22c55e" },
  ].filter((v) => v.value > 0)

  const responseTimeData =
    data.responseTimeByDay.length > 0
      ? data.responseTimeByDay
      : data.messagesByDay.map((d) => ({ day: d.day, time: 0 }))

  const renderChangeIndicator = (value: number, inverted = false) => {
    const isPositive = inverted ? value < 0 : value > 0
    const isNegative = inverted ? value > 0 : value < 0

    if (value === 0) {
      return <Minus className="h-3 w-3 text-muted-foreground" />
    }
    if (isPositive) {
      return <TrendingUp className="h-3 w-3 text-green-600" />
    }
    return <TrendingDown className="h-3 w-3 text-red-600" />
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Messaging Analytics</h1>
          <p className="text-muted-foreground">Performance metrics and insights for the messaging system</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="24h">Last 24 hours</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4">
            <p className="text-amber-800 text-sm">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Messages</CardDescription>
            <CardTitle className="text-3xl">{data.overview.totalMessagesSent.toLocaleString()}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-1">
              {renderChangeIndicator(data.overview.changeMessagesSent)}
              <p className={`text-xs ${data.overview.changeMessagesSent >= 0 ? "text-green-600" : "text-red-600"}`}>
                {data.overview.changeMessagesSent >= 0 ? "+" : ""}
                {data.overview.changeMessagesSent}% from last period
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg Response Time</CardDescription>
            <CardTitle className="text-3xl">
              {data.overview.avgResponseTime > 0 ? `${data.overview.avgResponseTime.toFixed(1)}h` : "N/A"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-1">
              {renderChangeIndicator(data.overview.changeResponseTime, true)}
              <p className={`text-xs ${data.overview.changeResponseTime <= 0 ? "text-green-600" : "text-red-600"}`}>
                {data.overview.changeResponseTime !== 0
                  ? `${Math.abs(data.overview.changeResponseTime)}% ${data.overview.changeResponseTime <= 0 ? "improvement" : "slower"}`
                  : "No change"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Threads</CardDescription>
            <CardTitle className="text-3xl">{data.overview.activeThreads}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Open conversations</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Policy Violations</CardDescription>
            <CardTitle className="text-3xl text-red-600">{data.violations.total}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-xs ${data.violations.trend > 0 ? "text-red-600" : "text-muted-foreground"}`}>
              {data.violations.trend > 0 ? `+${data.violations.trend} this period` : "No new violations"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Message Volume</CardTitle>
            <CardDescription>Sent vs received messages over time</CardDescription>
          </CardHeader>
          <CardContent>
            {data.messagesByDay.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.messagesByDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="sent" fill="hsl(var(--primary))" name="Sent" />
                  <Bar dataKey="received" fill="hsl(var(--muted-foreground))" name="Received" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No message data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Response Time Trend</CardTitle>
            <CardDescription>Average response time in hours</CardDescription>
          </CardHeader>
          <CardContent>
            {responseTimeData.some((d) => d.time > 0) ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={responseTimeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="time" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No response time data available
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Violations by Type</CardTitle>
            <CardDescription>Contact info disclosure attempts</CardDescription>
          </CardHeader>
          <CardContent>
            {violationsByType.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={violationsByType}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {violationsByType.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No violations recorded
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Sales Reps</CardTitle>
            <CardDescription>By message volume this period</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topSalesReps.length > 0 ? (
              <div className="space-y-4">
                {data.topSalesReps.map((rep, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-muted-foreground">{index + 1}</span>
                      <div>
                        <p className="font-medium">{rep.name}</p>
                        <p className="text-sm text-muted-foreground">{rep.messagesSent} messages</p>
                      </div>
                    </div>
                    {rep.violations > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {rep.violations} violations
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">
                No sales rep data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

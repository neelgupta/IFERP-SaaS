"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface TimelineData {
  timestamp: string
  opens: number
  clicks: number
  bounces: number
  unsubscribes: number
}

export function PerformanceTimeline({ data }: { data: TimelineData[] }) {
  const chartData = data.map((item) => ({
    time: new Date(item.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    opens: item.opens,
    clicks: item.clicks,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance Timeline</CardTitle>
        <CardDescription>Email opens and clicks over time since send</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="opens" stroke="#3b82f6" strokeWidth={2} name="Opens" />
            <Line type="monotone" dataKey="clicks" stroke="#8b5cf6" strokeWidth={2} name="Clicks" />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

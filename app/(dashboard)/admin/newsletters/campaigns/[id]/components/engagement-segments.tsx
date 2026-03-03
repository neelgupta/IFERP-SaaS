"use client"

import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle } from "lucide-react"

interface EngagementSegment {
  engaged: number
  openedOnly: number
  unengaged: number
}

export function EngagementSegments({ engagement }: { engagement: EngagementSegment }) {
  const total = engagement.engaged + engagement.openedOnly + engagement.unengaged

  const data = [
    { name: "Engaged (Opened & Clicked)", value: engagement.engaged, color: "#10b981" },
    { name: "Interested (Opened Only)", value: engagement.openedOnly, color: "#3b82f6" },
    { name: "Unengaged", value: engagement.unengaged, color: "#d1d5db" },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Engagement Segments</CardTitle>
        <CardDescription>Subscriber engagement breakdown</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>

        <div className="space-y-3">
          {data.map((segment, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded" style={{ backgroundColor: segment.color }} />
                <div>
                  <p className="text-sm font-medium">{segment.name}</p>
                  <p className="text-xs text-muted-foreground">{((segment.value / total) * 100).toFixed(1)}% of list</p>
                </div>
              </div>
              <div className="text-sm font-semibold">{segment.value.toLocaleString()}</div>
            </div>
          ))}
        </div>

        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex gap-2">
          <AlertCircle className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium">Actionable Insight</p>
            <p className="text-xs mt-1">
              {engagement.unengaged > total * 0.5
                ? "More than 50% of your list is unengaged. Consider a re-engagement campaign."
                : "Good engagement! Keep testing to improve click rates."}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

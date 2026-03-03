"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface GeoData {
  country: string
  opens: number
  clicks: number
  percentage: number
}

export function GeographicPerformance({ geo }: { geo: GeoData[] }) {
  const chartData = geo.slice(0, 10).map((item) => ({
    name: item.country,
    opens: item.opens,
    clicks: item.clicks,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Geographic Performance</CardTitle>
        <CardDescription>Engagement by country/region</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="opens" fill="#3b82f6" name="Opens" />
            <Bar dataKey="clicks" fill="#8b5cf6" name="Clicks" />
          </BarChart>
        </ResponsiveContainer>

        <div className="grid grid-cols-1 gap-2">
          {geo.map((region, idx) => (
            <div key={idx} className="flex justify-between items-center p-2 border rounded">
              <span className="text-sm">{region.country}</span>
              <span className="text-sm font-medium">{region.percentage.toFixed(1)}% opens</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ExternalLink } from "lucide-react"

interface LinkStats {
  url: string
  clicks: number
  uniqueClicks: number
  percentage: number
}

export function LinkPerformance({ links }: { links: LinkStats[] }) {
  const chartData = links.slice(0, 5).map((link) => ({
    name: new URL(link.url).pathname || link.url,
    clicks: link.clicks,
    unique: link.uniqueClicks,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Clicked Links</CardTitle>
        <CardDescription>Which links drove the most engagement</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="clicks" fill="#3b82f6" name="Total Clicks" />
            <Bar dataKey="unique" fill="#10b981" name="Unique Clicks" />
          </BarChart>
        </ResponsiveContainer>

        <div className="space-y-3">
          {links.map((link, idx) => (
            <div key={idx} className="flex items-start justify-between p-3 border rounded-lg">
              <div className="flex-1 min-w-0">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-blue-600 hover:underline flex items-center gap-2 truncate"
                >
                  {link.url}
                  <ExternalLink className="h-3 w-3 flex-shrink-0" />
                </a>
                <p className="text-xs text-muted-foreground mt-1">{link.uniqueClicks} unique clicks</p>
              </div>
              <Badge variant="outline" className="ml-2">
                {link.clicks} clicks
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

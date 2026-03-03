"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertCircle } from "lucide-react"

interface BounceDetails {
  type: "HARD" | "SOFT"
  reason: string
  count: number
}

export function BounceAnalysis({ bounces }: { bounces: BounceDetails[] }) {
  const hardBounces = bounces.filter((b) => b.type === "HARD").reduce((sum, b) => sum + b.count, 0)
  const softBounces = bounces.filter((b) => b.type === "SOFT").reduce((sum, b) => sum + b.count, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bounce Analysis</CardTitle>
        <CardDescription>Email bounce reasons and types</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <div className="text-2xl font-bold text-red-600">{hardBounces}</div>
            <div className="text-sm text-muted-foreground">Hard Bounces</div>
            <p className="text-xs text-muted-foreground mt-2">Invalid addresses - remove from list</p>
          </div>
          <div className="p-4 border rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{softBounces}</div>
            <div className="text-sm text-muted-foreground">Soft Bounces</div>
            <p className="text-xs text-muted-foreground mt-2">Temporary issues - may retry</p>
          </div>
        </div>

        <div className="space-y-3">
          {bounces.map((bounce, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-start gap-3 flex-1">
                <AlertCircle
                  className={`h-4 w-4 mt-1 flex-shrink-0 ${bounce.type === "HARD" ? "text-red-600" : "text-orange-600"}`}
                />
                <div>
                  <p className="text-sm font-medium">{bounce.reason}</p>
                  <Badge variant={bounce.type === "HARD" ? "destructive" : "secondary"} className="mt-1">
                    {bounce.type} Bounce
                  </Badge>
                </div>
              </div>
              <div className="text-sm font-semibold text-right">{bounce.count}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

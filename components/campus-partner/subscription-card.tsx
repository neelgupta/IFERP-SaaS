"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"

interface SubscriptionCardProps {
  plan: string
  status: "trial" | "active" | "expired"
  daysLeft?: number
}

export function SubscriptionCard({ plan, status, daysLeft }: SubscriptionCardProps) {
  const Icon = Icons.package

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{plan}</div>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant={status === "trial" ? "secondary" : "default"}>
            {status === "trial" ? "Trial" : status === "active" ? "Active" : "Expired"}
          </Badge>
          {daysLeft !== undefined && <span className="text-xs text-muted-foreground">{daysLeft} days left</span>}
        </div>
      </CardContent>
    </Card>
  )
}

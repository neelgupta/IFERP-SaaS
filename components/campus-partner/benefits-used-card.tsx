"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Icons } from "@/components/icons"

interface BenefitsUsedCardProps {
  used: number
  total: number
}

export function BenefitsUsedCard({ used, total }: BenefitsUsedCardProps) {
  const Icon = Icons.award
  const percentage = (used / total) * 100

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">Benefits Used</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {used} / {total}
        </div>
        <Progress value={percentage} className="mt-2" />
      </CardContent>
    </Card>
  )
}

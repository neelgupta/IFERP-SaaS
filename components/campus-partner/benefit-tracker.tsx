"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"
import Link from "next/link"

interface BenefitItem {
  name: string
  claimed: number
  total: number
  actionLabel: string
  actionHref: string
}

interface BenefitTrackerProps {
  benefits: BenefitItem[]
}

export function BenefitTracker({ benefits }: BenefitTrackerProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity Plan Tracker</CardTitle>
        <p className="text-sm text-muted-foreground">
          Track your plan benefits and usage. Maximize your partnership value.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {benefits.map((benefit) => {
          const remaining = benefit.total - benefit.claimed
          const percentage = (benefit.claimed / benefit.total) * 100

          return (
            <div key={benefit.name} className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{benefit.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {benefit.claimed} of {benefit.total} claimed • {remaining} remaining
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link href={benefit.actionHref}>
                    {benefit.actionLabel}
                    <Icons.arrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
              <Progress value={percentage} />
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

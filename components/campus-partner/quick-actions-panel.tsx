"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"
import Link from "next/link"

interface QuickAction {
  title: string
  icon: keyof typeof Icons
  href: string
}

interface QuickActionsPanelProps {
  actions: QuickAction[]
}

export function QuickActionsPanel({ actions }: QuickActionsPanelProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {actions.map((action) => {
          const Icon = Icons[action.icon]

          return (
            <Button key={action.title} asChild variant="outline" className="w-full justify-start bg-transparent">
              <Link href={action.href}>
                <Icon className="mr-2 h-4 w-4" />
                {action.title}
              </Link>
            </Button>
          )
        })}
      </CardContent>
    </Card>
  )
}

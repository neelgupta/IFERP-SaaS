"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle, GraduationCap } from "lucide-react"

export default function PartnersPage() {
  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <GraduationCap className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Campus Partner Program</h1>
          <Badge variant="outline">Coming Soon</Badge>
        </div>
        <p className="text-muted-foreground">Campus recruitment and partnership management platform</p>
      </div>

      <Card className="p-8 border-dashed bg-muted/20">
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/20 mb-4">
            <AlertCircle className="h-8 w-8 text-amber-600" />
          </div>

          <h2 className="text-2xl font-bold mb-3">Module Configuration Pending</h2>
          <p className="text-muted-foreground mb-6">
            The Campus Partner Program is currently in the planning phase. Features and functionality will be configured
            once requirements have been finalized and shared by the platform administrator.
          </p>

          <div className="bg-card border rounded-lg p-6 text-left mb-6">
            <h3 className="font-semibold mb-3">Current Module Information:</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Module Name:</dt>
                <dd className="font-medium">Campus Partner Program</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Status:</dt>
                <dd>
                  <Badge variant="outline">Planning Phase</Badge>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Pricing:</dt>
                <dd className="font-medium">TBD</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Organizations Subscribed:</dt>
                <dd className="font-medium">0</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Features Configured:</dt>
                <dd className="font-medium">None yet</dd>
              </div>
            </dl>
          </div>

          <div className="flex gap-3 justify-center">
            <Button variant="outline" disabled>
              Configure Features
            </Button>
            <Button variant="outline" disabled>
              Set Pricing
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-6">
            Feature configuration will be enabled after requirements are provided by the administrator.
          </p>
        </div>
      </Card>
    </div>
  )
}

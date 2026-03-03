"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export function EventManagerDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Event Ops Dashboard</h1>
        <p className="text-muted-foreground mt-2">Manage conferences, sessions, and on-site operations</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6">
          <div className="text-2xl font-bold">5</div>
          <p className="text-sm text-muted-foreground">Active Conferences</p>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">243</div>
          <p className="text-sm text-muted-foreground">Total Attendees</p>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">18</div>
          <p className="text-sm text-muted-foreground">Sessions Scheduled</p>
        </Card>
        <Card className="p-6">
          <div className="text-2xl font-bold">156</div>
          <p className="text-sm text-muted-foreground">QR Codes Scanned</p>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-2">
            <Button asChild className="w-full justify-start">
              <Link href="/event-ops/conferences">Create New Conference</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start bg-transparent">
              <Link href="/event-ops/sessions">Schedule Sessions</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start bg-transparent">
              <Link href="/event-ops/qr-scanner">Scan QR Codes</Link>
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Upcoming Conferences</h2>
          <div className="space-y-3">
            <div className="border-l-4 border-primary pl-3">
              <div className="font-medium">ICML 2025</div>
              <div className="text-sm text-muted-foreground">March 15-18, 2025</div>
            </div>
            <div className="border-l-4 border-muted pl-3">
              <div className="font-medium">NeurIPS 2025</div>
              <div className="text-sm text-muted-foreground">June 10-14, 2025</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

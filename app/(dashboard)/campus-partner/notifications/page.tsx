"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"
import { Badge } from "@/components/ui/badge"
import { formatDistanceToNow } from "date-fns"

export default function NotificationsPage() {
  const notifications = [
    {
      id: "1",
      type: "info" as const,
      title: "New collaboration opportunity available",
      message: "A new research collaboration opportunity has been posted in your area of interest.",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      read: false,
    },
    {
      id: "2",
      type: "success" as const,
      title: "Conference registration confirmed",
      message: "Your registration for International AI Conference 2025 has been confirmed.",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
      read: false,
    },
    {
      id: "3",
      type: "warning" as const,
      title: "Upcoming workshop reminder",
      message: "Faculty Development Workshop starts in 3 days. Please ensure attendees are confirmed.",
      timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      read: true,
    },
    {
      id: "4",
      type: "info" as const,
      title: "New faculty member joined",
      message: "Dr. Sarah Johnson has accepted your invitation and joined the campus partnership.",
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      read: true,
    },
    {
      id: "5",
      type: "warning" as const,
      title: "Trial period ending soon",
      message: "Your trial period will end in 10 days. Upgrade to continue accessing all benefits.",
      timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      read: true,
    },
  ]

  const notificationIcons = {
    info: Icons.bell,
    success: Icons.fileCheck,
    warning: Icons.bell,
  }

  const notificationColors = {
    info: "text-blue-600 bg-blue-100",
    success: "text-green-600 bg-green-100",
    warning: "text-orange-600 bg-orange-100",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground mt-1">Stay updated with your partnership activities</p>
        </div>
        <Button variant="outline">
          <Icons.fileCheck className="mr-2 h-4 w-4" />
          Mark All as Read
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="secondary">{notifications.filter((n) => !n.read).length} Unread</Badge>
        <Badge variant="outline">{notifications.length} Total</Badge>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {notifications.map((notification) => {
              const Icon = notificationIcons[notification.type]

              return (
                <div
                  key={notification.id}
                  className={`flex items-start gap-4 p-4 hover:bg-accent ${!notification.read ? "bg-muted/30" : ""}`}
                >
                  <div className={`rounded-lg p-2 flex-shrink-0 ${notificationColors[notification.type]}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`font-medium ${!notification.read ? "font-bold" : ""}`}>{notification.title}</p>
                      {!notification.read && <div className="h-2 w-2 rounded-full bg-blue-600" />}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Icons.arrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

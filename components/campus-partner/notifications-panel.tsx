"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"

interface Notification {
  id: string
  type: "info" | "success" | "warning"
  message: string
  timestamp: Date
}

interface NotificationsPanelProps {
  notifications: Notification[]
}

const notificationIcons = {
  info: Icons.bell,
  success: Icons.fileCheck,
  warning: Icons.bell,
}

const notificationColors = {
  info: "text-blue-600",
  success: "text-green-600",
  warning: "text-orange-600",
}

export function NotificationsPanel({ notifications }: NotificationsPanelProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {notifications.map((notification) => {
          const Icon = notificationIcons[notification.type]

          return (
            <div key={notification.id} className="flex items-start gap-3">
              <Icon className={`h-4 w-4 mt-0.5 ${notificationColors[notification.type]}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm">{notification.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                </p>
              </div>
            </div>
          )
        })}
        <Button asChild variant="outline" className="w-full mt-4 bg-transparent">
          <Link href="/campus-partner/notifications">View all notifications</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

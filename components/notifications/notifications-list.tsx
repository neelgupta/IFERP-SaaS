"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { formatRelativeTime } from "@/lib/date-utils"
import { Bell, FileText, CreditCard, Award, Clock, CheckCircle2, MessageSquare, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface Notification {
  id: string
  type: string
  title: string
  message: string
  link: string | null
  isRead: boolean
  createdAt: Date
}

interface NotificationsListProps {
  notifications: Notification[]
}

const typeConfig: Record<string, { icon: typeof Bell; borderColor: string; bgColor: string }> = {
  SUBMISSION: { icon: FileText, borderColor: "border-l-blue-500", bgColor: "bg-blue-50" },
  REVIEW: { icon: MessageSquare, borderColor: "border-l-purple-500", bgColor: "bg-purple-50" },
  PAYMENT: { icon: CreditCard, borderColor: "border-l-green-500", bgColor: "bg-green-50" },
  CERTIFICATE: { icon: Award, borderColor: "border-l-teal-500", bgColor: "bg-teal-50" },
  DEADLINE: { icon: AlertCircle, borderColor: "border-l-amber-500", bgColor: "bg-amber-50" },
  SYSTEM: { icon: Bell, borderColor: "border-l-gray-400", bgColor: "bg-gray-50" },
  STATUS: { icon: Clock, borderColor: "border-l-indigo-500", bgColor: "bg-indigo-50" },
}

export function NotificationsList({ notifications }: NotificationsListProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [items, setItems] = useState(notifications)

  const markAsRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "POST" })
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)))
    } catch {
      toast({
        title: "Error",
        description: "Failed to mark notification as read",
        variant: "destructive",
      })
    }
  }

  const markAllAsRead = async () => {
    try {
      await fetch("/api/notifications/read-all", { method: "POST" })
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })))
      toast({
        title: "Success",
        description: "All notifications marked as read",
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to mark all as read",
        variant: "destructive",
      })
    }
  }

  const unreadCount = items.filter((n) => !n.isRead).length

  return (
    <div className="space-y-3">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
        </p>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllAsRead}>
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Notifications */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground mb-3" />
            <h3 className="text-lg font-semibold mb-1">No notifications</h3>
            <p className="text-muted-foreground text-sm">{"You're all caught up!"}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-1">
          {items.map((notification) => {
            const config = typeConfig[notification.type] || typeConfig.SYSTEM
            const Icon = config.icon

            return (
              <div
                key={notification.id}
                className={cn(
                  "flex items-center gap-3 py-2.5 px-3 rounded-md border-l-4 cursor-pointer transition-all hover:bg-muted/50",
                  config.borderColor,
                  !notification.isRead ? "bg-muted/30" : "bg-background",
                )}
                onClick={() => {
                  if (!notification.isRead) {
                    markAsRead(notification.id)
                  }
                  if (notification.link) {
                    router.push(notification.link)
                  }
                }}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 flex-shrink-0",
                    !notification.isRead ? "text-foreground" : "text-muted-foreground",
                  )}
                />

                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <span
                    className={cn(
                      "font-medium text-sm truncate",
                      !notification.isRead ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {notification.title}
                  </span>
                  <span className="text-muted-foreground text-sm hidden sm:inline">•</span>
                  <span className="text-muted-foreground text-sm truncate hidden sm:inline flex-1">
                    {notification.message}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatRelativeTime(notification.createdAt)}
                  </span>
                  {!notification.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

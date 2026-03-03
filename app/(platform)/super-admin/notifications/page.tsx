import { neon } from "@neondatabase/serverless"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bell, CheckCheck, Trash2 } from "lucide-react"

const sql = neon(process.env.DATABASE_URL!)

async function getNotificationsData() {
  try {
    // Get recent platform events as notifications
    const recentOrgs = await sql`
      SELECT 
        id,
        name,
        status,
        "subscriptionPlan",
        "trialEndDate",
        "createdAt"
      FROM "Organization"
      ORDER BY "createdAt" DESC
      LIMIT 10
    `

    // Transform org events into notifications
    const notifications = recentOrgs.map((org: any, idx: number) => {
      const isNew = new Date(org.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const trialEnding =
        org.status === "TRIAL" &&
        org.trialEndDate &&
        new Date(org.trialEndDate) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

      let title = "Organization Activity"
      let message = `${org.name} - ${org.subscriptionPlan} plan`
      let type = "success"

      if (trialEnding) {
        title = "Trial Expiring Soon"
        message = `Organization '${org.name}' trial expires soon`
        type = "warning"
      } else if (isNew) {
        title = "New Organization Signup"
        message = `${org.name} signed up for ${org.subscriptionPlan} plan`
        type = "success"
      }

      const createdAt = new Date(org.createdAt)
      const now = new Date()
      const diffMs = now.getTime() - createdAt.getTime()
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
      const diffDays = Math.floor(diffHours / 24)

      let timeAgo = ""
      if (diffDays > 0) {
        timeAgo = `${diffDays} day${diffDays > 1 ? "s" : ""} ago`
      } else if (diffHours > 0) {
        timeAgo = `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`
      } else {
        timeAgo = "Just now"
      }

      return {
        id: org.id,
        title,
        message,
        time: timeAgo,
        unread: isNew,
        type,
      }
    })

    return { notifications }
  } catch (error) {
    console.error("[v0] Error fetching notifications:", error)
    return { notifications: [] }
  }
}

export default async function NotificationsPage() {
  const { notifications } = await getNotificationsData()

  const emptyState = (
    <Card>
      <CardContent className="p-12 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-muted flex items-center justify-center">
          <Bell className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Notifications</h3>
        <p className="text-muted-foreground">You're all caught up! Check back later for updates.</p>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-muted-foreground">Stay updated on platform activities</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <CheckCheck className="h-4 w-4 mr-2" />
            Mark All Read
          </Button>
          <Button variant="outline" size="sm">
            <Trash2 className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        </div>
      </div>

      {notifications.length === 0 ? (
        emptyState
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Recent Notifications
              {notifications.filter((n: any) => n.unread).length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {notifications.filter((n: any) => n.unread).length} new
                </Badge>
              )}
            </CardTitle>
            <CardDescription>Important updates about your platform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {notifications.map((notification: any) => (
                <div
                  key={notification.id}
                  className={`flex items-start gap-4 p-4 rounded-lg border ${
                    notification.unread ? "bg-muted/50 border-primary/20" : "bg-background"
                  }`}
                >
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                      notification.type === "error"
                        ? "bg-red-100 text-red-600"
                        : notification.type === "warning"
                          ? "bg-yellow-100 text-yellow-600"
                          : "bg-green-100 text-green-600"
                    }`}
                  >
                    <Bell className="h-5 w-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{notification.title}</h4>
                      {notification.unread && <Badge variant="secondary">New</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{notification.message}</p>
                    <p className="text-xs text-muted-foreground">{notification.time}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

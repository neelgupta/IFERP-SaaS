"use client"

import { useState } from "react"
import useSWR from "swr"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Monitor, Smartphone, Tablet, Loader2, AlertCircle, Mail, Shield } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { ChangeEmailDialog } from "./change-email-dialog"

interface SecurityTabProps {
  email: string
}

interface Session {
  id: string
  device: string
  browser: string
  os: string
  ipAddress: string
  location: string | null
  lastActive: string
  lastActiveAt: string
  createdAt: string
  isCurrent: boolean
}

interface LoginActivity {
  id: string
  dateTime: string
  device: string
  location: string
  ipAddress: string
  status: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

function getDeviceIcon(device: string) {
  const deviceLower = device?.toLowerCase() || ""
  if (deviceLower.includes("mobile") || deviceLower.includes("android") || deviceLower.includes("iphone")) {
    return <Smartphone className="h-5 w-5 text-muted-foreground" />
  }
  if (deviceLower.includes("tablet") || deviceLower.includes("ipad")) {
    return <Tablet className="h-5 w-5 text-muted-foreground" />
  }
  return <Monitor className="h-5 w-5 text-muted-foreground" />
}

function formatDate(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins} minutes ago`
  if (diffHours < 24) return `${diffHours} hours ago`
  if (diffDays === 1) return "Yesterday"
  
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function SecurityTab({ email }: SecurityTabProps) {
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [isChangeEmailOpen, setIsChangeEmailOpen] = useState(false)
  const [currentEmail, setCurrentEmail] = useState(email)
  const [isChangingEmail, setIsChangingEmail] = useState(false)

  const { data: sessionsData, error: sessionsError, isLoading: sessionsLoading, mutate: mutateSessions } = useSWR<{ sessions: Session[] }>(
    "/api/user/sessions",
    fetcher
  )

  const { data: activityData, error: activityError, isLoading: activityLoading } = useSWR<{ activities: LoginActivity[] }>(
    "/api/user/login-activity",
    fetcher
  )

  const sessions = sessionsData?.sessions || []
  const activities = activityData?.activities || []

  const handleSignOutAllSessions = async () => {
    setIsSigningOut(true)
    try {
      const response = await fetch("/api/user/sessions", {
        method: "DELETE",
      })
      
      if (!response.ok) {
        throw new Error("Failed to sign out sessions")
      }
      
      toast.success("All other sessions have been signed out")
      mutateSessions()
    } catch (error) {
      toast.error("Failed to sign out other sessions")
    } finally {
      setIsSigningOut(false)
    }
  }

  const handleEmailChanged = (newEmail: string) => {
    setCurrentEmail(newEmail)
    toast.success("Email changed successfully!")
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="h-5 w-5" />
        <h3 className="text-lg font-semibold">Security Settings</h3>
      </div>

      <div className="space-y-8">
        {/* Login Method */}
        <div className="space-y-3">
          <h4 className="font-medium">Login Method</h4>
          <div className="p-4 bg-muted/50 rounded-lg border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-sm">Email OTP Authentication</p>
                <p className="text-xs text-muted-foreground">
                  You sign in using a one-time password sent to your email
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-green-600 border-green-600">
              Active
            </Badge>
          </div>
        </div>

        {/* Primary Email */}
        <div className="space-y-3">
          <h4 className="font-medium">Primary Email Address</h4>
          <div className="p-4 bg-muted/50 rounded-lg border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Your login email</p>
                <p className="font-medium">{currentEmail || "Not set"}</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsChangeEmailOpen(true)}
              >
                Change Email
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Changing your email will require verification via OTP sent to both old and new addresses.
            </p>
          </div>
        </div>

        {/* Active Sessions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Active Sessions</h4>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-destructive hover:text-destructive"
                  disabled={sessions.filter(s => !s.isCurrent).length === 0 || isSigningOut}
                >
                  {isSigningOut ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Signing out...
                    </>
                  ) : (
                    "Sign out all other sessions"
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sign out all other sessions?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will sign you out from all devices except your current session. 
                    You will need to sign in again on those devices.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleSignOutAllSessions}>
                    Sign out all
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          {sessionsLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : sessionsError ? (
            <div className="flex items-center gap-2 p-4 text-sm text-destructive bg-destructive/10 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              Failed to load sessions
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-4 bg-muted/50 rounded-lg border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Monitor className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">Current Session</p>
                    <p className="text-xs text-muted-foreground">Active now</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-green-600 border-green-600">
                  Current
                </Badge>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div key={session.id} className="p-4 bg-muted/50 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getDeviceIcon(session.device)}
                      <div>
                        <p className="font-medium text-sm">
                          {session.isCurrent 
                            ? "Current Session" 
                            : session.browser === "Unknown" && session.os === "Unknown"
                              ? "Unknown Device"
                              : `${session.browser} on ${session.os}`
                          }
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {session.location && `${session.location} · `}Last active: {session.lastActive}
                        </p>
                      </div>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={session.isCurrent ? "text-green-600 border-green-600" : "text-muted-foreground"}
                    >
                      {session.isCurrent ? "Current" : "Active"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Login History */}
        <div className="space-y-4">
          <h4 className="font-medium">Recent Login Activity</h4>
          
          {activityLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : activityError ? (
            <div className="flex items-center gap-2 p-4 text-sm text-destructive bg-destructive/10 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              Failed to load login activity
            </div>
          ) : activities.length === 0 ? (
            <div className="p-4 bg-muted/50 rounded-lg border text-center text-sm text-muted-foreground">
              No recent login activity
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3 font-medium">Date & Time</th>
                    <th className="text-left p-3 font-medium">Device</th>
                    <th className="text-left p-3 font-medium">Location</th>
                    <th className="text-left p-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {activities.map((activity) => (
                    <tr key={activity.id}>
                      <td className="p-3">{activity.dateTime}</td>
                      <td className="p-3">{activity.device}</td>
                      <td className="p-3">{activity.location || "Unknown"}</td>
                      <td className="p-3">
                        <Badge 
                          variant="outline" 
                          className={activity.status === "Success" 
                            ? "text-green-600 border-green-600" 
                            : "text-red-600 border-red-600"
                          }
                        >
                          {activity.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            If you notice any suspicious activity, sign out of all sessions immediately.
          </p>
        </div>

        {/* Security Tips */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">Security Tips</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Keep your email account secure with strong protection</li>
            <li>• Never share your OTP with anyone</li>
            <li>• OTPs expire after 10 minutes for your security</li>
            <li>• Sign out from devices you no longer use</li>
          </ul>
        </div>
      </div>

      {/* Change Email Dialog */}
      <ChangeEmailDialog
        open={isChangeEmailOpen}
        onOpenChange={setIsChangeEmailOpen}
        currentEmail={currentEmail}
        onSuccess={handleEmailChanged}
      />
    </Card>
  )
}

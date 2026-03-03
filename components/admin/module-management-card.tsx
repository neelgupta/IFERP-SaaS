"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Check, Plus, Pause, Play, AlertCircle } from "lucide-react"
import type { PlatformModule } from "@/lib/data/platform-modules"

interface ModuleManagementCardProps {
  module: PlatformModule
  isSubscribed: boolean
  isSuspended?: boolean
  suspendedUntil?: Date
  onSubscriptionChange?: () => void
}

export function ModuleManagementCard({
  module,
  isSubscribed,
  isSuspended = false,
  suspendedUntil,
  onSubscriptionChange,
}: ModuleManagementCardProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [suspendReason, setSuspendReason] = useState("")
  const { toast } = useToast()

  const handleSubscribe = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/modules/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId: module.id }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Module Activated",
          description: `${module.name} has been added to your subscription.`,
        })
        onSubscriptionChange?.()
      } else {
        toast({
          title: "Subscription Failed",
          description: data.error || "Failed to subscribe to module",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSuspend = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/modules/suspend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId: module.id, reason: suspendReason }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Module Suspended",
          description: data.message,
        })
        setSuspendReason("")
        onSubscriptionChange?.()
      } else {
        toast({
          title: "Suspension Failed",
          description: data.error || "Failed to suspend module",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleResume = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/admin/modules/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId: module.id }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Module Reactivated",
          description: data.message,
        })
        onSubscriptionChange?.()
      } else {
        toast({
          title: "Reactivation Failed",
          description: data.error || "Failed to resume module",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = () => {
    if (isSuspended) {
      return (
        <Badge variant="secondary" className="gap-1">
          <Pause className="h-3 w-3" />
          Suspended
        </Badge>
      )
    }
    if (isSubscribed) {
      return (
        <Badge variant="default" className="gap-1">
          <Check className="h-3 w-3" />
          Active
        </Badge>
      )
    }
    if (module.status === "COMING_SOON" || module.status === "PLANNING") {
      return <Badge variant="outline">Coming Soon</Badge>
    }
    return <Badge variant="outline">Available</Badge>
  }

  const getActionButton = () => {
    if (isSuspended) {
      return (
        <Button onClick={handleResume} disabled={isLoading} className="w-full" variant="default">
          <Play className="mr-2 h-4 w-4" />
          Reactivate Module
        </Button>
      )
    }

    if (isSubscribed) {
      return (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="w-full bg-transparent" disabled={isLoading}>
              <Pause className="mr-2 h-4 w-4" />
              Suspend Module
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Suspend {module.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This will immediately suspend the module. Your data will be preserved for 90 days and can be reactivated
                anytime before automatic deletion.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              <Label htmlFor="suspend-reason">Reason (Optional)</Label>
              <Textarea
                id="suspend-reason"
                placeholder="Why are you suspending this module?"
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleSuspend}>Suspend Module</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )
    }

    if (module.status === "ACTIVE") {
      return (
        <Button onClick={handleSubscribe} disabled={isLoading} className="w-full">
          <Plus className="mr-2 h-4 w-4" />
          Add Module
        </Button>
      )
    }

    return (
      <Button disabled className="w-full bg-transparent" variant="outline">
        Coming Soon
      </Button>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              {module.name}
              {getStatusBadge()}
            </CardTitle>
            <CardDescription className="mt-1">{module.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isSuspended && suspendedUntil && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-900 dark:bg-orange-950">
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                <div className="flex-1 text-sm">
                  <p className="font-medium text-orange-900 dark:text-orange-100">Module Suspended</p>
                  <p className="text-orange-700 dark:text-orange-300">
                    Data will be deleted on {suspendedUntil.toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold">${module.price}</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <Separator />
            <div className="space-y-1">
              {module.features.slice(0, 5).map((feature, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm">
                  <Check className="h-4 w-4 text-primary" />
                  <span>{feature}</span>
                </div>
              ))}
              {module.features.length > 5 && (
                <p className="text-sm text-muted-foreground">+{module.features.length - 5} more features</p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter>{getActionButton()}</CardFooter>
    </Card>
  )
}

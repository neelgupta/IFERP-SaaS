"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface FeatureAccessGuardProps {
  feature: "messaging" | "newsletter"
  children: React.ReactNode
  fallback?: React.ReactNode
}

/**
 * Client-side feature access guard component
 * Prevents unauthorized users from viewing protected content
 */
export function FeatureAccessGuard({ feature, children, fallback }: FeatureAccessGuardProps) {
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    async function checkAccess() {
      try {
        console.log(`[v0] FeatureAccessGuard: Checking access for feature: ${feature}`)
        const response = await fetch(`/api/admin/auth/check-feature?feature=${feature}`)
        console.log(`[v0] FeatureAccessGuard: Response status: ${response.status}`)

        const responseData = await response.json()
        console.log(`[v0] FeatureAccessGuard: Response data:`, responseData)

        if (responseData.debug) {
          console.log(`[v0] FeatureAccessGuard: SERVER DEBUG INFO:`, JSON.stringify(responseData.debug, null, 2))
          setDebugInfo(responseData.debug)
        }

        if (response.status === 403) {
          console.log(`[v0] FeatureAccessGuard: 403 Forbidden - Access denied`)
          console.log(`[v0] FeatureAccessGuard: Debug - hasSession:`, responseData.debug?.hasSession)
          console.log(`[v0] FeatureAccessGuard: Debug - sessionInfo:`, responseData.debug?.sessionInfo)
          console.log(`[v0] FeatureAccessGuard: Debug - access:`, responseData.debug?.access)
          setIsAuthorized(false)
          setError(`You don't have access to ${feature}. Contact your administrator.`)
          return
        }

        if (!response.ok) {
          console.log(`[v0] FeatureAccessGuard: Response not OK - status: ${response.status}`)
          setIsAuthorized(false)
          setError("Unable to verify access permissions")
          return
        }

        console.log(`[v0] FeatureAccessGuard: Access GRANTED for ${feature}`)
        setIsAuthorized(true)
      } catch (err) {
        console.error(`[v0] FeatureAccessGuard: Feature access check failed for ${feature}:`, err)
        setIsAuthorized(false)
        setError("Permission check failed")
      }
    }

    checkAccess()
  }, [feature])

  if (isAuthorized === null) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>
  }

  if (!isAuthorized) {
    return (
      fallback || (
        <div className="m-6 space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          {debugInfo && (
            <div className="p-4 bg-muted rounded-lg text-xs font-mono overflow-auto">
              <p className="font-bold mb-2">Debug Info:</p>
              <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
            </div>
          )}
        </div>
      )
    )
  }

  return <>{children}</>
}

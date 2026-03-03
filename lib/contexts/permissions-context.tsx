"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"
import type { SessionUser } from "@/lib/auth"

interface PermissionsContextType {
  permissions: Record<string, boolean>
  hasPermission: (key: string) => boolean
  isLoading: boolean
  refreshPermissions: () => Promise<void>
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined)

interface PermissionsProviderProps {
  children: ReactNode
  user: SessionUser | null
  role: string
}

export function PermissionsProvider({ children, user, role }: PermissionsProviderProps) {
  const [permissions, setPermissions] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(true)

  const fetchPermissions = useCallback(async () => {
    // Admins have all permissions
    if (role === "ADMIN" || role === "SUPER_ADMIN" || user?.role === "ADMIN") {
      setPermissions({
        newsletter_access: true,
        newsletter_view_campaigns: true,
        newsletter_create_campaigns: true,
        newsletter_send_campaigns: true,
        newsletter_view_reports: true,
        newsletter_manage_templates: true,
        newsletter_manage_settings: true,
        contacts_reveal_data: true,
        contacts_delete: true,
        contacts_export: true,
        messaging_view_analytics: true,
        messaging_view_audit_logs: true,
      })
      setIsLoading(false)
      return
    }

    // For Sales Team or other roles, fetch from API
    if (role === "SALES_TEAM") {
      try {
        // TODO: Fetch from API
        // const response = await fetch(`/api/admin/permissions?role=${role}`)
        // const data = await response.json()
        // setPermissions(data.permissions)

        // For now, use empty permissions (most restrictive)
        setPermissions({
          newsletter_access: false,
          newsletter_view_campaigns: false,
          newsletter_create_campaigns: false,
          newsletter_send_campaigns: false,
          newsletter_view_reports: false,
          newsletter_manage_templates: false,
          newsletter_manage_settings: false,
          contacts_reveal_data: false,
          contacts_delete: false,
          contacts_export: false,
          messaging_view_analytics: false,
          messaging_view_audit_logs: false,
        })
      } catch {
        // On error, default to no permissions
        setPermissions({})
      }
    }

    setIsLoading(false)
  }, [role, user?.role])

  useEffect(() => {
    fetchPermissions()
  }, [fetchPermissions])

  const hasPermission = useCallback(
    (key: string): boolean => {
      // Admins always have permission
      if (role === "ADMIN" || role === "SUPER_ADMIN" || user?.role === "ADMIN") {
        return true
      }
      return permissions[key] ?? false
    },
    [permissions, role, user?.role],
  )

  const refreshPermissions = useCallback(async () => {
    setIsLoading(true)
    await fetchPermissions()
  }, [fetchPermissions])

  return (
    <PermissionsContext.Provider value={{ permissions, hasPermission, isLoading, refreshPermissions }}>
      {children}
    </PermissionsContext.Provider>
  )
}

export function usePermissions() {
  const context = useContext(PermissionsContext)
  if (context === undefined) {
    throw new Error("usePermissions must be used within a PermissionsProvider")
  }
  return context
}

"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export type UserRole = "AUTHOR" | "REVIEWER" | "ADMIN" | "EDITORIAL" | "EVENT_OPS" | "SALES_TEAM"

interface User {
  id: string
  email: string
  firstName?: string
  lastName?: string
  roles: UserRole[]
  isEmailVerified: boolean
  isProfileComplete: boolean
  country?: string
}

interface AuthContextType {
  user: User | null
  userRoles: UserRole[]
  activeRole: UserRole
  setActiveRole: (role: UserRole) => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode
  initialUser?: User | null
}) {
  const [user, setUser] = useState<User | null>(initialUser ?? null)
  const [activeRole, setActiveRole] = useState<UserRole>(initialUser?.roles?.[0] ?? "AUTHOR")
  const [isLoading, setIsLoading] = useState(!initialUser)

  useEffect(() => {
    // Skip fetch if we have initial user data
    if (initialUser) {
      setIsLoading(false)
      return
    }

    fetch("/api/auth/me")
      .then(async (res) => {
        // Check if response is JSON before parsing
        const contentType = res.headers.get("content-type")
        if (!contentType || !contentType.includes("application/json")) {
          // Not JSON (likely 404 HTML page), treat as not authenticated
          return { user: null }
        }

        if (!res.ok) {
          // 401 or other error, treat as not authenticated
          return { user: null }
        }

        return res.json()
      })
      .then((data) => {
        if (data.user) {
          setUser(data.user)
          if (data.user.roles?.length > 0) {
            setActiveRole(data.user.roles[0])
          }
        }
      })
      .catch((error) => {
        // Silently handle errors - user is just not authenticated
        console.log("[v0] Auth fetch skipped or failed:", error?.message || "unknown")
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [initialUser])

  const userRoles = user?.roles || []

  return (
    <AuthContext.Provider
      value={{
        user,
        userRoles,
        activeRole,
        setActiveRole,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

"use client"

import { createContext, useContext, type ReactNode } from "react"

type UserRole = "AUTHOR" | "REVIEWER" | "ADMIN" | "EDITORIAL" | "EVENT_OPS" | "SALES_TEAM"

interface RoleContextType {
  userRole: UserRole
  actualRole: UserRole

  // Backward compatibility aliases
  activeRole: UserRole
  userRoles: UserRole[]
  setActiveRole: (role: UserRole) => void
}

const RoleContext = createContext<RoleContextType | undefined>(undefined)

interface RoleProviderProps {
  children: ReactNode
  userRole: UserRole
}

export function RoleProvider({ children, userRole }: RoleProviderProps) {
  const setActiveRole = (role: UserRole) => {
    // No-op function for backward compatibility
    console.warn("setActiveRole is deprecated. Users have a single role that cannot be changed via UI.")
  }

  return (
    <RoleContext.Provider
      value={{
        userRole,
        actualRole: userRole,
        activeRole: userRole,
        userRoles: [userRole], // Single role as array for backward compatibility
        setActiveRole,
      }}
    >
      {children}
    </RoleContext.Provider>
  )
}

export function useRole() {
  const context = useContext(RoleContext)
  if (context === undefined) {
    throw new Error("useRole must be used within a RoleProvider")
  }
  return context
}

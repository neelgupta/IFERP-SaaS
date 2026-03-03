"use client"

import { useState, useEffect, useCallback } from "react"

export interface Profile {
  email: string
  firstName: string
  lastName: string
  phone: string
  organization: string
  department: string
  country: string
  academicTitle: string
  orcid: string
  googleScholar: string
  researchInterests: string[]
  bio: string
}

const defaultProfile: Profile = {
  email: "demo@example.com",
  firstName: "Demo",
  lastName: "User",
  phone: "",
  organization: "",
  department: "",
  country: "",
  academicTitle: "",
  orcid: "",
  googleScholar: "",
  researchInterests: [],
  bio: "",
}

const PROFILE_STORAGE_KEY = "user-profile"

export function useProfile() {
  const [profile, setProfileState] = useState<Profile>(defaultProfile)
  const [isLoading, setIsLoading] = useState(true)

  // Load profile from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PROFILE_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        setProfileState({ ...defaultProfile, ...parsed })
      }
    } catch (error) {
      console.error("Failed to load profile from storage:", error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Update profile and persist to localStorage
  const setProfile = useCallback((updates: Partial<Profile>) => {
    setProfileState((prev) => {
      const updated = { ...prev, ...updates }
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated))
      } catch (error) {
        console.error("Failed to save profile to storage:", error)
      }
      return updated
    })
  }, [])

  // Calculate profile completion percentage
  const calculateCompletion = useCallback(() => {
    const fields = [
      { value: profile.firstName, weight: 10, label: "First Name" },
      { value: profile.lastName, weight: 10, label: "Last Name" },
      { value: profile.email, weight: 10, label: "Email" },
      { value: profile.phone, weight: 5, label: "Phone" },
      { value: profile.organization, weight: 15, label: "Organization" },
      { value: profile.department, weight: 5, label: "Department" },
      { value: profile.country, weight: 10, label: "Country" },
      { value: profile.orcid, weight: 10, label: "ORCID" },
      { value: profile.googleScholar, weight: 5, label: "Google Scholar" },
      { value: profile.academicTitle, weight: 5, label: "Academic Title" },
      { value: profile.bio, weight: 5, label: "Bio" },
      { value: profile.researchInterests.length > 0, weight: 10, label: "Research Interests" },
    ]

    let completed = 0
    const missing: string[] = []

    fields.forEach((field) => {
      if (field.value) {
        completed += field.weight
      } else {
        missing.push(field.label)
      }
    })

    return { percentage: completed, missing }
  }, [profile])

  return {
    profile,
    setProfile,
    isLoading,
    completion: calculateCompletion(),
  }
}

"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { GraduationCap, Briefcase, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { UserType } from "@/lib/types/author-profile"

interface UserTypeSelectorProps {
  value: UserType | ""
  onChange: (value: UserType) => void
  required?: boolean
  disabled?: boolean
  error?: string
}

export function UserTypeSelector({
  value,
  onChange,
  required = false,
  disabled = false,
  error,
}: UserTypeSelectorProps) {
  const userTypes = [
    {
      type: "STUDENT" as UserType,
      label: "Student",
      description: "Currently pursuing or recently completed a degree program",
      icon: GraduationCap,
    },
    {
      type: "PROFESSIONAL" as UserType,
      label: "Professional",
      description: "Working in academia, industry, or research institution",
      icon: Briefcase,
    },
  ]

  return (
    <div className="space-y-3">
      <Label>
        I am a {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {userTypes.map((userType) => {
          const Icon = userType.icon
          const isSelected = value === userType.type

          return (
            <Card
              key={userType.type}
              className={cn(
                "relative cursor-pointer transition-all hover:border-primary/50",
                isSelected && "border-primary ring-2 ring-primary/20",
                disabled && "opacity-50 cursor-not-allowed"
              )}
              onClick={() => !disabled && onChange(userType.type)}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "rounded-full p-2",
                      isSelected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{userType.label}</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      {userType.description}
                    </p>
                  </div>
                  {isSelected && (
                    <div className="absolute top-2 right-2">
                      <Check className="h-5 w-5 text-primary" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      {error && <p className="text-sm text-destructive mt-2">{error}</p>}
    </div>
  )
}

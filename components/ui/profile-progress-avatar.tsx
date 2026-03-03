"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface ProfileProgressAvatarProps {
  initials: string
  imageSrc?: string
  percentage: number
  size?: "sm" | "md" | "lg"
  showTooltip?: boolean
  animate?: boolean
  className?: string
}

export function ProfileProgressAvatar({
  initials,
  imageSrc,
  percentage,
  size = "md",
  showTooltip = true,
  animate = true,
  className,
}: ProfileProgressAvatarProps) {
  const [animatedPercentage, setAnimatedPercentage] = useState(0)

  // Animate the progress on mount
  useEffect(() => {
    if (animate) {
      const timer = setTimeout(() => {
        setAnimatedPercentage(percentage)
      }, 100)
      return () => clearTimeout(timer)
    } else {
      setAnimatedPercentage(percentage)
    }
  }, [percentage, animate])

  // Size configurations
  const sizeConfig = {
    sm: { container: 36, avatar: 28, strokeWidth: 3, radius: 14 },
    md: { container: 44, avatar: 34, strokeWidth: 3.5, radius: 17.5 },
    lg: { container: 56, avatar: 44, strokeWidth: 4, radius: 22 },
  }

  const config = sizeConfig[size]
  const circumference = 2 * Math.PI * config.radius
  const strokeDashoffset = circumference - (animatedPercentage / 100) * circumference

  // Color based on percentage
  const getProgressColor = () => {
    if (percentage >= 80) return "stroke-green-500"
    if (percentage >= 50) return "stroke-amber-500"
    return "stroke-red-500"
  }

  const getGlowColor = () => {
    if (percentage >= 80) return "drop-shadow-[0_0_4px_rgba(34,197,94,0.5)]"
    if (percentage >= 50) return "drop-shadow-[0_0_4px_rgba(245,158,11,0.5)]"
    return "drop-shadow-[0_0_4px_rgba(239,68,68,0.5)]"
  }

  const avatarContent = (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: config.container, height: config.container }}
    >
      {/* SVG Progress Ring */}
      <svg
        className={cn("absolute inset-0 -rotate-90 transition-all duration-1000", animate && getGlowColor())}
        width={config.container}
        height={config.container}
      >
        {/* Background track */}
        <circle
          cx={config.container / 2}
          cy={config.container / 2}
          r={config.radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={config.strokeWidth}
          className="text-muted/30"
        />
        {/* Progress arc */}
        <circle
          cx={config.container / 2}
          cy={config.container / 2}
          r={config.radius}
          fill="none"
          strokeWidth={config.strokeWidth}
          strokeLinecap="round"
          className={cn(getProgressColor(), "transition-all duration-1000 ease-out")}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: strokeDashoffset,
          }}
        />
      </svg>

      {/* Avatar */}
      <Avatar className={cn("relative z-10")} style={{ width: config.avatar, height: config.avatar }}>
        {imageSrc && <AvatarImage src={imageSrc || "/placeholder.svg"} alt="Profile" />}
        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">{initials}</AvatarFallback>
      </Avatar>

      {/* Pulse animation when incomplete */}
      {percentage < 100 && animate && (
        <div
          className={cn(
            "absolute inset-0 rounded-full animate-ping opacity-20",
            percentage >= 80 ? "bg-green-500" : percentage >= 50 ? "bg-amber-500" : "bg-red-500",
          )}
          style={{ animationDuration: "3s" }}
        />
      )}
    </div>
  )

  if (!showTooltip) {
    return avatarContent
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{avatarContent}</TooltipTrigger>
        <TooltipContent side="bottom" className="text-center">
          <p className="font-medium">Profile {percentage}% complete</p>
          {percentage < 100 && <p className="text-xs text-muted-foreground">Click to complete your profile</p>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

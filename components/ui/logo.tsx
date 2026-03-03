import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
  showText?: boolean
  size?: "sm" | "md" | "lg"
  tenantName?: string
  tenantLogoUrl?: string | null
}

export function Logo({ className, showText, size = "md", tenantName, tenantLogoUrl }: LogoProps) {
  const iconSizes = {
    sm: "h-6 w-6",
    md: "h-8 w-8",
    lg: "h-10 w-10",
  }

  const imageSizes = {
    sm: "h-6",
    md: "h-8",
    lg: "h-10",
  }

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  }

  const shouldShowText = showText ?? !tenantLogoUrl

  if (tenantLogoUrl) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <img
          src={tenantLogoUrl || "/placeholder.svg"}
          alt={tenantName || "Logo"}
          className={cn("object-contain", imageSizes[size])}
        />
        {shouldShowText && tenantName && (
          <span className={cn("font-bold tracking-tight", textSizes[size])}>{tenantName}</span>
        )}
      </div>
    )
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold",
          iconSizes[size],
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h6" />
          <path d="M8 11h8" />
        </svg>
      </div>
      {shouldShowText && <span className={cn("font-bold tracking-tight", textSizes[size])}>{tenantName || "CMS"}</span>}
    </div>
  )
}

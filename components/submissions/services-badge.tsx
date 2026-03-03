"use client"

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { FileText } from "lucide-react"

interface Service {
  id?: string
  name?: string
  serviceType?: string
  status: "pending" | "in-progress" | "completed"
  score?: number
}

export function ServicesBadge({ services }: { services?: Service[] }) {
  if (!services || services.length === 0) {
    return null
  }

  const completedCount = services.filter((s) => s.status === "completed").length

  const getServiceName = (service: Service) => {
    // If service has a name field, use it
    if (service.name) {
      const shortNames: Record<string, string> = {
        "Manuscript Editing": "Editing",
        "Plagiarism Check + Detailed Report": "Plagiarism",
        "Journal Scope Matching": "Scope Match",
        "Proofreading + Formatting": "Proofreading",
        "Pre-submission Peer Review Feedback": "Peer Review",
        "Journal Submission Assistance": "Submission",
        "Publication Pathway - Scopus/WoS": "Publication",
        "Plagiarism Check": "Plagiarism",
        Proofreading: "Proofreading",
        "Fast-Track Review": "Fast-Track",
      }
      return shortNames[service.name] || service.name
    }

    // Otherwise, map serviceType to display name
    const typeToName: Record<string, string> = {
      "manuscript-editing": "Editing",
      plagiarism: "Plagiarism",
      "journal-scope": "Scope Match",
      proofreading: "Proofreading",
      "peer-review": "Peer Review",
      "submission-assistance": "Submission",
      "publication-pathway": "Publication",
      "fast-track": "Fast-Track",
    }
    return typeToName[service.serviceType || ""] || service.serviceType || "Service"
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <span className="text-green-500">✓</span>
      case "in-progress":
        return <span className="text-blue-500">◐</span>
      case "pending":
        return <span className="text-gray-400">○</span>
      default:
        return null
    }
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-violet-50 text-violet-700 border border-violet-200 cursor-help">
            <FileText className="h-3 w-3" />
            {services.length} Service{services.length > 1 ? "s" : ""}
            {completedCount > 0 && <span className="text-green-600">({completedCount}✓)</span>}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <div className="space-y-1 text-xs">
            <p className="font-medium border-b pb-1 mb-1">Services</p>
            {services.map((service, index) => (
              <div key={service.id || index} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1">
                  {getStatusIcon(service.status)}
                  {getServiceName(service)}
                </span>
                {service.status === "completed" && service.score !== undefined && (
                  <span className={service.score > 20 ? "text-red-500" : "text-green-500"}>{service.score}%</span>
                )}
              </div>
            ))}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

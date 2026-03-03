"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import type { SubmissionData } from "../submission-wizard"
import { FileSearch, Languages, Zap } from "lucide-react"

interface StepServicesProps {
  data: SubmissionData
  updateData: (updates: Partial<SubmissionData>) => void
}

const services = [
  {
    id: "plagiarismCheck",
    name: "Plagiarism Check",
    description: "Run your manuscript through professional plagiarism detection software to ensure originality.",
    price: "$25",
    icon: FileSearch,
    recommended: true,
  },
  {
    id: "languageEditing",
    name: "Language Editing",
    description: "Professional proofreading and language editing by native English speakers.",
    price: "$75",
    icon: Languages,
    recommended: false,
  },
  {
    id: "fastTrackReview",
    name: "Fast-Track Review",
    description: "Expedited peer review process with priority handling. Get results in 2 weeks instead of 4-6 weeks.",
    price: "$50",
    icon: Zap,
    recommended: false,
  },
]

export function StepServices({ data, updateData }: StepServicesProps) {
  const handleServiceToggle = (serviceId: string, checked: boolean) => {
    updateData({
      services: {
        ...data.services,
        [serviceId]: checked,
      },
    })
  }

  const selectedCount = Object.values(data.services).filter(Boolean).length

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Optional Services</h3>
        <p className="text-sm text-muted-foreground">
          Enhance your submission with optional professional services. These are not required for submission.
        </p>
      </div>

      <div className="grid gap-4">
        {services.map((service) => {
          const Icon = service.icon
          const isSelected = data.services[service.id as keyof typeof data.services]

          return (
            <Card
              key={service.id}
              className={`cursor-pointer transition-all ${
                isSelected ? "border-primary ring-1 ring-primary" : "hover:border-muted-foreground/50"
              }`}
              onClick={() => handleServiceToggle(service.id, !isSelected)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isSelected ? "bg-primary/10" : "bg-muted"}`}>
                      <Icon className={`h-5 w-5 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        {service.name}
                        {service.recommended && (
                          <Badge variant="secondary" className="text-xs">
                            Recommended
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="mt-1">{service.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-lg">{service.price}</span>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => handleServiceToggle(service.id, checked as boolean)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
              </CardHeader>
            </Card>
          )
        })}
      </div>

      {selectedCount > 0 && (
        <Card className="bg-muted/50">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {selectedCount} service{selectedCount > 1 ? "s" : ""} selected
              </span>
              <span className="font-semibold">
                Total: $
                {services
                  .filter((s) => data.services[s.id as keyof typeof data.services])
                  .reduce((sum, s) => sum + parseInt(s.price.replace("$", "")), 0)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Payment will be processed after your submission is accepted.
            </p>
          </CardContent>
        </Card>
      )}

      {selectedCount === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          No services selected. You can proceed without selecting any services.
        </p>
      )}
    </div>
  )
}

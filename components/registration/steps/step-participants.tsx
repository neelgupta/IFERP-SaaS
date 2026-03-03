"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, ArrowRight, User } from "lucide-react"
import type { RegistrationFormData, Participant } from "../types"

interface StepParticipantsProps {
  formData: RegistrationFormData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
}

export function StepParticipants({ formData, onUpdate, onNext, onBack }: StepParticipantsProps) {
  // Initialize participants array if needed
  const participants: Participant[] = formData.participants.length > 0 
    ? formData.participants 
    : Array.from({ length: formData.groupSize || 1 }, (_, i) => ({
        name: i === 0 ? formData.fullName : "",
        email: i === 0 ? formData.email : "",
        phone: i === 0 ? formData.phone : ""
      }))

  const updateParticipant = (index: number, field: keyof Participant, value: string) => {
    const updated = [...participants]
    updated[index] = { ...updated[index], [field]: value }
    onUpdate({ participants: updated })
  }

  const isValid = participants.every(p => p.name && p.email)

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
          Participant Details
        </h1>
        <p className="text-muted-foreground mt-2">
          Enter details for all {formData.groupSize || 1} participants
        </p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {participants.map((participant, index) => (
          <div key={index} className="p-4 border rounded-lg space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <User className="h-4 w-4" />
              Participant {index + 1}
              {index === 0 && <span className="text-xs bg-muted px-2 py-0.5 rounded">(Primary)</span>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={`name-${index}`}>Full Name *</Label>
                <Input
                  id={`name-${index}`}
                  value={participant.name}
                  onChange={(e) => updateParticipant(index, "name", e.target.value)}
                  placeholder="Enter full name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`email-${index}`}>Email *</Label>
                <Input
                  id={`email-${index}`}
                  type="email"
                  value={participant.email}
                  onChange={(e) => updateParticipant(index, "email", e.target.value)}
                  placeholder="Enter email"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor={`phone-${index}`}>Phone (Optional)</Label>
                <Input
                  id={`phone-${index}`}
                  value={participant.phone || ""}
                  onChange={(e) => updateParticipant(index, "phone", e.target.value)}
                  placeholder="Enter phone number"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center pt-4 max-w-2xl mx-auto">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button 
          onClick={onNext}
          disabled={!isValid}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

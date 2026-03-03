"use client"

import type React from "react"
import { ArrowRight, ArrowLeft, X, Pencil, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { RegistrationFormData, Participant } from "../types"

interface StepParticipantsProps {
  formData: RegistrationFormData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
  onBack: () => void
}

const EMPTY_PARTICIPANT: Participant = {
  fullName: "",
  email: "",
  phone: "",
  phoneCountryCode: "+91",
  whatsappNumber: "",
  whatsappCountryCode: "+91",
  sameWhatsappAsPhone: false,
}

export function StepParticipants({
  formData,
  onUpdate,
  onNext,
  onBack,
}: StepParticipantsProps) {
  const participants = formData.participants.length > 0
    ? formData.participants
    : [{
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        phoneCountryCode: formData.phoneCountryCode,
        whatsappNumber: formData.whatsappNumber,
        whatsappCountryCode: formData.whatsappCountryCode,
        sameWhatsappAsPhone: formData.sameWhatsappAsPhone,
      }]

  // Sync on first render
  if (formData.participants.length === 0) {
    onUpdate({ participants })
  }

  const updateParticipant = (index: number, data: Partial<Participant>) => {
    const updated = [...participants]
    updated[index] = { ...updated[index], ...data }
    if (data.sameWhatsappAsPhone) {
      updated[index].whatsappNumber = updated[index].phone
      updated[index].whatsappCountryCode = updated[index].phoneCountryCode
    }
    onUpdate({ participants: updated })
  }

  const addParticipant = () => {
    onUpdate({
      participants: [...participants, { ...EMPTY_PARTICIPANT }],
      groupSize: participants.length + 1,
    })
  }

  const removeParticipant = (index: number) => {
    if (index === 0) return // Can't remove primary participant
    const updated = participants.filter((_, i) => i !== index)
    onUpdate({ participants: updated, groupSize: updated.length })
  }

  const validate = (): boolean => {
    for (const p of participants) {
      if (!p.fullName.trim()) return false
    }
    return true
  }

  const handleContinue = () => {
    if (validate()) {
      onNext()
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div />
        <button
          type="button"
          onClick={addParticipant}
          className="flex items-center gap-1.5 text-sm font-medium text-foreground hover:text-foreground/80"
        >
          Add Participant
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border text-xs">
            {participants.length}
          </span>
        </button>
      </div>

      <div className="space-y-6">
        {participants.map((participant, index) => (
          <div key={index} className="rounded-xl border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">
                Participant {index + 1} :
              </h3>
              {index === 0 ? (
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Details
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => removeParticipant(index)}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label={`Remove participant ${index + 1}`}
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={participant.fullName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    updateParticipant(index, { fullName: e.target.value })
                  }
                  placeholder="Full name"
                  disabled={index === 0}
                />
              </div>
              <div className="space-y-2">
                <Label>Email ID</Label>
                <Input
                  type="email"
                  value={participant.email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    updateParticipant(index, { email: e.target.value })
                  }
                  placeholder="email@example.com"
                  disabled={index === 0}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <div className="flex gap-2">
                  <select
                    value={participant.phoneCountryCode}
                    onChange={(e) => updateParticipant(index, { phoneCountryCode: e.target.value })}
                    className="flex h-10 w-24 items-center rounded-md border border-input bg-background px-2 text-sm"
                    disabled={index === 0}
                    aria-label="Phone country code"
                  >
                    <option value="+91">IN +91</option>
                    <option value="+1">US +1</option>
                    <option value="+44">UK +44</option>
                    <option value="+61">AU +61</option>
                  </select>
                  <Input
                    value={participant.phone}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      updateParticipant(index, { phone: e.target.value })
                    }
                    placeholder="Phone number"
                    className="flex-1"
                    disabled={index === 0}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>WhatsApp Number</Label>
                <div className="flex gap-2">
                  <select
                    value={participant.whatsappCountryCode}
                    onChange={(e) => updateParticipant(index, { whatsappCountryCode: e.target.value })}
                    className="flex h-10 w-24 items-center rounded-md border border-input bg-background px-2 text-sm"
                    disabled={index === 0 || participant.sameWhatsappAsPhone}
                    aria-label="WhatsApp country code"
                  >
                    <option value="+91">IN +91</option>
                    <option value="+1">US +1</option>
                    <option value="+44">UK +44</option>
                    <option value="+61">AU +61</option>
                  </select>
                  <Input
                    value={participant.sameWhatsappAsPhone ? participant.phone : participant.whatsappNumber}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      updateParticipant(index, { whatsappNumber: e.target.value })
                    }
                    placeholder="WhatsApp number"
                    className="flex-1"
                    disabled={index === 0 || participant.sameWhatsappAsPhone}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={participant.sameWhatsappAsPhone}
                    onChange={(e) =>
                      updateParticipant(index, { sameWhatsappAsPhone: e.target.checked })
                    }
                    className="rounded border-input"
                    disabled={index === 0}
                  />
                  Same as WhatsApp number
                </label>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleContinue}>
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

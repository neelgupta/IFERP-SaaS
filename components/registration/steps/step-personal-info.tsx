"use client"

import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { RegistrationFormData } from "../types"

interface StepPersonalInfoProps {
  formData: RegistrationFormData
  onUpdate: (data: Partial<RegistrationFormData>) => void
  onNext: () => void
}

const COUNTRY_CODES = [
  { code: "+91", label: "IN +91", flag: "🇮🇳" },
  { code: "+1", label: "US +1", flag: "🇺🇸" },
  { code: "+44", label: "UK +44", flag: "🇬🇧" },
  { code: "+61", label: "AU +61", flag: "🇦🇺" },
  { code: "+81", label: "JP +81", flag: "🇯🇵" },
  { code: "+86", label: "CN +86", flag: "🇨🇳" },
  { code: "+49", label: "DE +49", flag: "🇩🇪" },
  { code: "+33", label: "FR +33", flag: "🇫🇷" },
  { code: "+971", label: "AE +971", flag: "🇦🇪" },
  { code: "+65", label: "SG +65", flag: "🇸🇬" },
  { code: "+60", label: "MY +60", flag: "🇲🇾" },
  { code: "+966", label: "SA +966", flag: "🇸🇦" },
]

export function StepPersonalInfo({
  formData,
  onUpdate,
  onNext,
}: StepPersonalInfoProps) {
  const handleContinue = () => {
    // If sameWhatsappAsPhone is checked, sync WhatsApp with phone
    if (formData.sameWhatsappAsPhone) {
      onUpdate({
        whatsappNumber: formData.phone,
        whatsappCountryCode: formData.phoneCountryCode,
      })
    }
    onNext()
  }

  const getCountryFlag = (code: string) => {
    return COUNTRY_CODES.find(c => c.code === code)?.flag || "🇮🇳"
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Tell us about yourself</h2>
        <p className="text-muted-foreground">We'll use this information for your registration and certificate</p>
      </div>

      <div className="space-y-5">
        {/* Full Name */}
        <div className="space-y-2">
          <Label htmlFor="fullName">
            Full Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="fullName"
            value={formData.fullName}
            onChange={(e) => onUpdate({ fullName: e.target.value })}
            placeholder="Jane"
          />
        </div>

        {/* Email ID */}
        <div className="space-y-2">
          <Label htmlFor="email">
            Email ID <span className="text-destructive">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => onUpdate({ email: e.target.value })}
            placeholder="jane.smith@university.edu"
          />
        </div>

        {/* Phone Number */}
        <div className="space-y-2">
          <Label htmlFor="phone">
            Phone Number <span className="text-destructive">*</span>
          </Label>
          <div className="flex gap-2">
            <Select
              value={formData.phoneCountryCode}
              onValueChange={(value) => onUpdate({ phoneCountryCode: value })}
            >
              <SelectTrigger className="w-28">
                <SelectValue>
                  <span className="flex items-center gap-1">
                    <span>{getCountryFlag(formData.phoneCountryCode)}</span>
                    <span>{formData.phoneCountryCode}</span>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {COUNTRY_CODES.map((country) => (
                  <SelectItem key={country.code} value={country.code}>
                    <span className="flex items-center gap-2">
                      <span>{country.flag}</span>
                      <span>{country.code}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => onUpdate({ phone: e.target.value })}
              placeholder="9876543210"
              className="flex-1"
            />
          </div>
        </div>

        {/* Same for WhatsApp Checkbox */}
        <div className="flex items-center space-x-2">
          <Checkbox
            id="sameWhatsapp"
            checked={formData.sameWhatsappAsPhone}
            onCheckedChange={(checked) =>
              onUpdate({
                sameWhatsappAsPhone: checked === true,
                ...(checked === true
                  ? { whatsappNumber: formData.phone, whatsappCountryCode: formData.phoneCountryCode }
                  : {}),
              })
            }
          />
          <label
            htmlFor="sameWhatsapp"
            className="text-sm text-muted-foreground cursor-pointer"
          >
            Same for WhatsApp
          </label>
        </div>

        {/* WhatsApp Number (shown when not same as phone) */}
        {!formData.sameWhatsappAsPhone && (
          <div className="space-y-2">
            <Label htmlFor="whatsapp">
              WhatsApp Number <span className="text-destructive">*</span>
            </Label>
            <div className="flex gap-2">
              <Select
                value={formData.whatsappCountryCode}
                onValueChange={(value) => onUpdate({ whatsappCountryCode: value })}
              >
                <SelectTrigger className="w-28">
                  <SelectValue>
                    <span className="flex items-center gap-1">
                      <span>{getCountryFlag(formData.whatsappCountryCode)}</span>
                      <span>{formData.whatsappCountryCode}</span>
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {COUNTRY_CODES.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <span className="flex items-center gap-2">
                        <span>{country.flag}</span>
                        <span>{country.code}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="whatsapp"
                value={formData.whatsappNumber}
                onChange={(e) => onUpdate({ whatsappNumber: e.target.value })}
                placeholder="9876543210"
                className="flex-1"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end pt-4">
        <Button onClick={handleContinue}>
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}

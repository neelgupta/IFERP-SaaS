"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SearchableCountrySelect } from "@/components/ui/searchable-country-select"
import { Phone } from "lucide-react"

interface PhoneInputWithCountryProps {
  value: string
  countryCode: string
  onValueChange: (value: string) => void
  onCountryCodeChange: (code: string) => void
  onBlur?: () => void
  label?: string
  required?: boolean
  disabled?: boolean
  error?: string
  placeholder?: string
}

export function PhoneInputWithCountry({
  value,
  countryCode,
  onValueChange,
  onCountryCodeChange,
  onBlur,
  label = "Phone Number",
  required = false,
  disabled = false,
  error,
  placeholder = "Enter phone number",
}: PhoneInputWithCountryProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="phone">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="flex gap-2">
        <SearchableCountrySelect
          value={countryCode}
          onValueChange={onCountryCodeChange}
          disabled={disabled}
          mode="phoneCode"
          placeholder="+1"
          className="w-[120px]"
        />
        <div className="relative flex-1">
          <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="phone"
            type="tel"
            value={value}
            onChange={(e) => onValueChange(e.target.value.replace(/[^0-9]/g, ""))}
            onBlur={onBlur}
            placeholder={placeholder}
            disabled={disabled}
            className={`pl-10 ${error ? "border-destructive" : ""}`}
          />
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

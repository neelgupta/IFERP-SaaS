"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { COUNTRIES, getPhoneCode } from "@/lib/constants/countries"
import { Phone } from "lucide-react"

interface PhoneInputWithCodeProps {
  value: string
  countryCode: string
  onValueChange: (phone: string) => void
  onCountryCodeChange: (code: string) => void
  label?: string
  required?: boolean
  disabled?: boolean
  error?: string
  autoSetFromCountry?: string // Country code to auto-set phone code from
}

export function PhoneInputWithCode({
  value,
  countryCode,
  onValueChange,
  onCountryCodeChange,
  label = "Phone Number",
  required = false,
  disabled = false,
  error,
  autoSetFromCountry,
}: PhoneInputWithCodeProps) {
  // Auto-set phone code when country changes
  useEffect(() => {
    if (autoSetFromCountry && !countryCode) {
      const phoneCode = getPhoneCode(autoSetFromCountry)
      if (phoneCode) {
        onCountryCodeChange(phoneCode)
      }
    }
  }, [autoSetFromCountry, countryCode, onCountryCodeChange])

  // Get unique phone codes for the dropdown
  const phoneCodes = [...new Set(COUNTRIES.map((c) => c.phoneCode))].sort((a, b) => {
    const numA = parseInt(a.replace("+", ""))
    const numB = parseInt(b.replace("+", ""))
    return numA - numB
  })

  return (
    <div className="space-y-2">
      <Label htmlFor="phone">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="flex gap-2">
        <Select
          value={countryCode}
          onValueChange={onCountryCodeChange}
          disabled={disabled}
        >
          <SelectTrigger className={`w-[100px] ${error ? "border-destructive" : ""}`}>
            <SelectValue placeholder="+00" />
          </SelectTrigger>
          <SelectContent>
            {COUNTRIES.map((country) => (
              <SelectItem key={country.code} value={country.phoneCode}>
                {country.phoneCode} ({country.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative flex-1">
          <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="phone"
            type="tel"
            value={value}
            onChange={(e) => onValueChange(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="Enter phone number"
            className={`pl-10 ${error ? "border-destructive" : ""}`}
            disabled={disabled}
          />
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

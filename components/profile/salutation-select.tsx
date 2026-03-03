"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { SALUTATIONS, type Salutation } from "@/lib/constants/salutations"

interface SalutationSelectProps {
  value: string
  onChange: (value: Salutation) => void
  required?: boolean
  disabled?: boolean
  error?: string
}

export function SalutationSelect({
  value,
  onChange,
  required = false,
  disabled = false,
  error,
}: SalutationSelectProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="salutation">
        Salutation {required && <span className="text-destructive">*</span>}
      </Label>
      <Select
        value={value}
        onValueChange={(val) => onChange(val as Salutation)}
        disabled={disabled}
      >
        <SelectTrigger id="salutation" className={error ? "border-destructive" : ""}>
          <SelectValue placeholder="Select salutation" />
        </SelectTrigger>
        <SelectContent>
          {SALUTATIONS.map((salutation) => (
            <SelectItem key={salutation.value} value={salutation.value}>
              {salutation.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

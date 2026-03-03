"use client"

import * as React from "react"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { COUNTRIES } from "@/lib/constants/countries"

interface SearchableCountrySelectProps {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  mode?: "country" | "phoneCode"
}

export function SearchableCountrySelect({
  value,
  onValueChange,
  placeholder = "Select country",
  disabled = false,
  className,
  mode = "country",
}: SearchableCountrySelectProps) {
  const [searchQuery, setSearchQuery] = React.useState("")

  const filteredCountries = React.useMemo(() => {
    if (!searchQuery) return COUNTRIES
    const query = searchQuery.toLowerCase()
    return COUNTRIES.filter(
      (country) =>
        country.name.toLowerCase().includes(query) ||
        country.code.toLowerCase().includes(query) ||
        country.phoneCode.includes(query)
    )
  }, [searchQuery])

  // Find the selected country based on value and mode
  const selectedCountry = React.useMemo(() => {
    if (!value) return null
    if (mode === "phoneCode") {
      return COUNTRIES.find((c) => c.phoneCode === value)
    }
    return COUNTRIES.find((c) => c.code === value)
  }, [value, mode])

  // Display value in trigger
  const getDisplayValue = () => {
    if (!selectedCountry) return undefined
    if (mode === "phoneCode") {
      return `${selectedCountry.code} ${selectedCountry.phoneCode}`
    }
    return selectedCountry.name
  }

  // Handle selection - return appropriate value based on mode
  const handleValueChange = (selectedCode: string) => {
    const country = COUNTRIES.find((c) => c.code === selectedCode)
    if (country) {
      if (mode === "phoneCode") {
        onValueChange(country.phoneCode)
      } else {
        onValueChange(country.code)
      }
    }
  }

  // Get the value to use for Select (always country code internally)
  const selectValue = selectedCountry?.code || ""

  return (
    <Select
      value={selectValue}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(
          "w-full",
          mode === "phoneCode" && "w-[120px]",
          !value && "text-muted-foreground",
          className
        )}
      >
        <SelectValue placeholder={placeholder}>
          {getDisplayValue()}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className="max-h-[300px]"
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          setSearchQuery("")
        }}
      >
        <div className="flex items-center border-b px-3 pb-2 pt-1 sticky top-0 bg-popover z-10">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder="Search country..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 border-0 bg-transparent p-0 placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
            onKeyDown={(e) => {
              // Prevent Select from handling these keys while typing
              e.stopPropagation()
            }}
          />
        </div>
        <div className="max-h-[250px] overflow-y-auto">
          {filteredCountries.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No country found.
            </div>
          ) : (
            filteredCountries.map((country) => (
              <SelectItem
                key={country.code}
                value={country.code}
                className="cursor-pointer"
              >
                {mode === "phoneCode" ? (
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-muted-foreground w-6">{country.code}</span>
                    <span className="w-10">{country.phoneCode}</span>
                    <span>{country.name}</span>
                  </span>
                ) : (
                  <span>{country.name}</span>
                )}
              </SelectItem>
            ))
          )}
        </div>
      </SelectContent>
    </Select>
  )
}

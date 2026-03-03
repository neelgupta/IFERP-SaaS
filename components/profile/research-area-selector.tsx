"use client"

import React from "react"

import { useState, useRef, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { X, Plus, Search } from "lucide-react"
import type { ResearchArea } from "@/lib/types/author-profile"
import { cn } from "@/lib/utils"

// Common research areas for suggestions
const SUGGESTED_RESEARCH_AREAS = [
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
  "Computer Vision",
  "Natural Language Processing",
  "Data Science",
  "Big Data Analytics",
  "Cloud Computing",
  "Internet of Things (IoT)",
  "Cybersecurity",
  "Blockchain",
  "Quantum Computing",
  "Robotics",
  "Software Engineering",
  "Human-Computer Interaction",
  "Computer Networks",
  "Database Systems",
  "Distributed Systems",
  "Embedded Systems",
  "Signal Processing",
  "Image Processing",
  "Bioinformatics",
  "Computational Biology",
  "Medical Imaging",
  "Healthcare Informatics",
  "Renewable Energy",
  "Materials Science",
  "Nanotechnology",
  "Environmental Engineering",
  "Sustainable Development",
]

interface ResearchAreaSelectorProps {
  value: ResearchArea[]
  onChange: (areas: ResearchArea[]) => void
  maxAreas?: number
  required?: boolean
  disabled?: boolean
  error?: string
}

export function ResearchAreaSelector({
  value = [],
  onChange,
  maxAreas = 10,
  required = false,
  disabled = false,
  error,
}: ResearchAreaSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const addArea = (areaName: string) => {
    if (value.length >= maxAreas) return
    if (value.some((a) => a.name.toLowerCase() === areaName.toLowerCase())) return

    const newArea: ResearchArea = {
      id: crypto.randomUUID(),
      name: areaName,
      isCustom: !SUGGESTED_RESEARCH_AREAS.includes(areaName),
    }
    onChange([...value, newArea])
    setSearchInput("")
    setIsOpen(false)
  }

  const removeArea = (id: string) => {
    onChange(value.filter((a) => a.id !== id))
  }

  const availableSuggestions = SUGGESTED_RESEARCH_AREAS.filter(
    (area) => !value.some((v) => v.name.toLowerCase() === area.toLowerCase())
  )

  const filteredSuggestions = availableSuggestions
    .filter((area) => area.toLowerCase().includes(searchInput.toLowerCase()))
    .slice(0, 10)

  const showCustomOption =
    searchInput &&
    !availableSuggestions.some((a) => a.toLowerCase() === searchInput.toLowerCase()) &&
    !value.some((v) => v.name.toLowerCase() === searchInput.toLowerCase())

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchInput) {
      e.preventDefault()
      if (filteredSuggestions.length > 0) {
        addArea(filteredSuggestions[0])
      } else if (showCustomOption) {
        addArea(searchInput)
      }
    }
    if (e.key === "Escape") {
      setIsOpen(false)
      inputRef.current?.blur()
    }
  }

  return (
    <div className="space-y-3">
      <Label>
        Research Areas {required && <span className="text-destructive">*</span>}
        <span className="text-sm font-normal text-muted-foreground ml-2">
          ({value.length}/{maxAreas} selected)
        </span>
      </Label>

      {/* Selected Areas */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((area) => (
            <Badge
              key={area.id}
              variant={area.isCustom ? "outline" : "secondary"}
              className="px-3 py-1 text-sm"
            >
              {area.name}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeArea(area.id)}
                  className="ml-2 hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      )}

      {/* Area Selector - Input based */}
      {!disabled && value.length < maxAreas && (
        <div ref={containerRef} className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              type="text"
              placeholder="Search or add research area..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onFocus={() => setIsOpen(true)}
              onKeyDown={handleKeyDown}
              className="pl-10"
            />
          </div>

          {/* Dropdown List */}
          {isOpen && (
            <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-md max-h-[300px] overflow-auto">
              {filteredSuggestions.length === 0 && !showCustomOption && (
                <div className="p-3 text-sm text-muted-foreground text-center">
                  {searchInput ? "No matching areas found." : "Type to search..."}
                </div>
              )}

              {/* Suggested Areas */}
              {filteredSuggestions.length > 0 && (
                <div className="p-1">
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    Suggested Areas
                  </div>
                  {filteredSuggestions.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => addArea(area)}
                      className={cn(
                        "w-full text-left px-2 py-1.5 text-sm rounded-sm",
                        "hover:bg-accent hover:text-accent-foreground",
                        "focus:bg-accent focus:text-accent-foreground focus:outline-none"
                      )}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              )}

              {/* Custom Area Option */}
              {showCustomOption && (
                <div className="p-1 border-t border-border">
                  <button
                    type="button"
                    onClick={() => addArea(searchInput)}
                    className={cn(
                      "w-full text-left px-2 py-1.5 text-sm rounded-sm flex items-center",
                      "hover:bg-accent hover:text-accent-foreground",
                      "focus:bg-accent focus:text-accent-foreground focus:outline-none"
                    )}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add "{searchInput}" as custom area
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

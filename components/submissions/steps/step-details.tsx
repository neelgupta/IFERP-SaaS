"use client"

import type React from "react"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { SubmissionData } from "../submission-wizard"
import { X, Plus } from "lucide-react"

interface StepDetailsProps {
  data: SubmissionData
  updateData: (updates: Partial<SubmissionData>) => void
}

export function StepDetails({ data, updateData }: StepDetailsProps) {
  const [keywordInput, setKeywordInput] = useState("")

  const addKeyword = () => {
    const keyword = keywordInput.trim().toLowerCase()
    if (keyword && !data.keywords.includes(keyword) && data.keywords.length < 10) {
      updateData({ keywords: [...data.keywords, keyword] })
      setKeywordInput("")
    }
  }

  const removeKeyword = (keyword: string) => {
    updateData({ keywords: data.keywords.filter((k) => k !== keyword) })
  }

  const handleKeywordKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      addKeyword()
    }
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="space-y-2">
        <Label htmlFor="title">
          Paper Title <span className="text-destructive">*</span>
        </Label>
        <Input
          id="title"
          value={data.title}
          onChange={(e) => updateData({ title: e.target.value })}
          placeholder="Enter your paper title"
          maxLength={300}
        />
        <p className="text-xs text-muted-foreground">{data.title.length}/300 characters (minimum 10)</p>
      </div>

      {/* Abstract */}
      <div className="space-y-2">
        <Label htmlFor="abstract">
          Abstract <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="abstract"
          value={data.abstract}
          onChange={(e) => updateData({ abstract: e.target.value })}
          placeholder="Enter your paper abstract (minimum 100 characters)"
          rows={8}
          maxLength={5000}
        />
        <p className="text-xs text-muted-foreground">{data.abstract.length}/5000 characters (minimum 100)</p>
      </div>

      {/* Keywords */}
      <div className="space-y-2">
        <Label htmlFor="keywords">
          Keywords <span className="text-destructive">*</span>
        </Label>
        <div className="flex gap-2">
          <Input
            id="keywords"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onKeyDown={handleKeywordKeyDown}
            placeholder="Type a keyword and press Enter"
            disabled={data.keywords.length >= 10}
          />
          <Button
            type="button"
            variant="outline"
            onClick={addKeyword}
            disabled={!keywordInput.trim() || data.keywords.length >= 10}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Add 3-10 keywords. {data.keywords.length}/10 keywords added.</p>
        {data.keywords.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {data.keywords.map((keyword) => (
              <Badge key={keyword} variant="secondary" className="flex items-center gap-1">
                {keyword}
                <button type="button" onClick={() => removeKeyword(keyword)} className="ml-1 hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

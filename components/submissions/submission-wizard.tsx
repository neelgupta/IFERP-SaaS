"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { StepConference } from "./steps/step-conference"
import { StepFiles } from "./steps/step-files"
import { StepDetails } from "./steps/step-details"
import { StepAuthors } from "./steps/step-authors"
import { StepServices } from "./steps/step-services"
import { StepReview } from "./steps/step-review"
import { Check, ChevronLeft, ChevronRight, Save } from "lucide-react"
import { cn } from "@/lib/utils"

interface Conference {
  id: string
  name: string
  shortName: string
  submissionDeadline: Date | null
  tracks: { id: string; name: string; description: string | null }[]
}

interface CoAuthor {
  id?: string
  email: string
  firstName: string
  lastName: string
  affiliation: string
  country: string
  orcid: string
  isCorresponding: boolean
}

export interface ExtractedPaperData {
  title: string
  abstract: string
  keywords: string[]
  authors: CoAuthor[]
}

interface SubmissionFile {
  id?: string
  fileName: string
  fileUrl: string
  fileType: string
  fileSize: number
}

export interface SubmissionData {
  conferenceId: string
  trackId: string
  type: "FULL_PAPER" | "ABSTRACT"
  title: string
  abstract: string
  keywords: string[]
  coAuthors: CoAuthor[]
  files: SubmissionFile[]
  smartSubmission: boolean
  services: {
    plagiarismCheck: boolean
    languageEditing: boolean
    fastTrackReview: boolean
  }
}

interface SubmissionWizardProps {
  conferences: Conference[]
  userId: string
  draftId?: string
  initialData?: Partial<SubmissionData>
}

const steps = [
  { id: 1, name: "Conference", description: "Select conference and track" },
  { id: 2, name: "Upload", description: "Upload manuscript" },
  { id: 3, name: "Paper Details", description: "Title and abstract" },
  { id: 4, name: "Authors & Files", description: "Add co-authors" },
  { id: 5, name: "Services", description: "Optional services" },
  { id: 6, name: "Review", description: "Review and submit" },
]

export function SubmissionWizard({ conferences, userId, draftId, initialData }: SubmissionWizardProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [submissionId, setSubmissionId] = useState<string | null>(draftId || null)

  const [data, setData] = useState<SubmissionData>({
    conferenceId: initialData?.conferenceId || "",
    trackId: initialData?.trackId || "",
    type: initialData?.type || "FULL_PAPER",
    title: initialData?.title || "",
    abstract: initialData?.abstract || "",
    keywords: initialData?.keywords || [],
    coAuthors: initialData?.coAuthors || [],
    files: initialData?.files || [],
    smartSubmission: true, // Enable Smart Submission by default
    services: {
      plagiarismCheck: false,
      languageEditing: false,
      fastTrackReview: false,
    },
  })

  const updateData = useCallback((updates: Partial<SubmissionData>) => {
    setData((prev) => ({ ...prev, ...updates }))
  }, [])

  const handleExtractedData = useCallback((extracted: ExtractedPaperData) => {
    // Update form with extracted data, preserving any existing values user may have entered
    setData((prev) => ({
      ...prev,
      title: extracted.title || prev.title,
      abstract: extracted.abstract || prev.abstract,
      keywords: extracted.keywords.length > 0 ? extracted.keywords : prev.keywords,
      coAuthors: extracted.authors.length > 0 ? extracted.authors : prev.coAuthors,
    }))
    
    toast({
      title: "Paper details extracted",
      description: "Please review the extracted information in the Details and Authors steps.",
    })
  }, [toast])

  const selectedConference = conferences.find((c) => c.id === data.conferenceId)

  const saveDraft = async () => {
    setIsSavingDraft(true)
    try {
      const response = await fetch("/api/submissions/draft", {
        method: submissionId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: submissionId,
          ...data,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to save draft")
      }

      const result = await response.json()
      setSubmissionId(result.id)

      toast({
        title: "Draft saved",
        description: "Your submission draft has been saved.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save draft",
        variant: "destructive",
      })
    } finally {
      setIsSavingDraft(false)
    }
  }

  const handleSubmit = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: submissionId,
          ...data,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to submit")
      }

      toast({
        title: "Submission successful!",
        description: "Your paper has been submitted for review.",
      })

      router.push("/submissions")
      router.refresh()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit paper",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const canProceed = () => {
    switch (currentStep) {
      case 1: // Conference
        return data.conferenceId && data.trackId && data.type
      case 2: // Upload
        return data.files.some((f) => f.fileType === "manuscript")
      case 3: // Paper Details
        return data.title.length >= 10 && data.abstract.length >= 100 && data.keywords.length >= 3
      case 4: // Authors
        return true // Co-authors are optional
      case 5: // Services
        return true // Services are optional
      case 6: // Review
        return true
      default:
        return false
    }
  }

  return (
    <div className="space-y-8">
      {/* Progress Steps */}
      <nav aria-label="Progress">
        <ol className="flex items-center justify-between">
          {steps.map((step, index) => (
            <li key={step.id} className="relative flex-1">
              <div className="flex items-center">
                <div
                  className={cn(
                    "relative flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors",
                    currentStep > step.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : currentStep === step.id
                        ? "border-primary bg-background text-primary"
                        : "border-muted bg-background text-muted-foreground",
                  )}
                >
                  {currentStep > step.id ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <span className="text-sm font-medium">{step.id}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "hidden sm:block flex-1 h-0.5 mx-4",
                      currentStep > step.id ? "bg-primary" : "bg-muted",
                    )}
                  />
                )}
              </div>
              <div className="hidden sm:block mt-2">
                <p
                  className={cn(
                    "text-sm font-medium",
                    currentStep >= step.id ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {step.name}
                </p>
                <p className="text-xs text-muted-foreground">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </nav>

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle>{steps[currentStep - 1].name}</CardTitle>
          <CardDescription>{steps[currentStep - 1].description}</CardDescription>
        </CardHeader>
        <CardContent>
          {currentStep === 1 && <StepConference conferences={conferences} data={data} updateData={updateData} />}
          {currentStep === 2 && <StepFiles data={data} updateData={updateData} submissionId={submissionId} onExtractedData={data.smartSubmission ? handleExtractedData : undefined} />}
          {currentStep === 3 && <StepDetails data={data} updateData={updateData} />}
          {currentStep === 4 && <StepAuthors data={data} updateData={updateData} />}
          {currentStep === 5 && <StepServices data={data} updateData={updateData} />}
          {currentStep === 6 && <StepReview data={data} conference={selectedConference} />}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentStep((s) => s - 1)}
          disabled={currentStep === 1 || isLoading}
          className="bg-transparent"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>

        <div className="flex items-center gap-4">
          {currentStep < 6 && (
            <Button variant="ghost" onClick={saveDraft} disabled={isSavingDraft || isLoading}>
              {isSavingDraft ? <LoadingSpinner size="sm" className="mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Draft
            </Button>
          )}

          {currentStep < 6 ? (
            <Button onClick={() => setCurrentStep((s) => s + 1)} disabled={!canProceed() || isLoading}>
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={isLoading}>
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Submitting...
                </>
              ) : (
                "Submit Paper"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

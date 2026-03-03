"use client"

import { AlertDialogAction } from "@/components/ui/alert-dialog"

import { AlertDialogCancel } from "@/components/ui/alert-dialog"

import { AlertDialogFooter } from "@/components/ui/alert-dialog"

import { AlertDialogDescription } from "@/components/ui/alert-dialog"

import { AlertDialogTitle } from "@/components/ui/alert-dialog"

import { AlertDialogHeader } from "@/components/ui/alert-dialog"

import { AlertDialogContent } from "@/components/ui/alert-dialog"

import { AlertDialogTrigger } from "@/components/ui/alert-dialog"

import { AlertDialog } from "@/components/ui/alert-dialog"

import { useState, useEffect, Suspense, useRef, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Lock, Upload, FileText, Loader2, Info, CheckCircle2, Cloud, CloudOff, Check, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { CountrySelect } from "@/components/ui/country-select"
import { useAutoSave } from "@/hooks/use-auto-save"
import { ConferenceSelector } from "@/components/conference-selector"
import { useConferences } from "@/hooks/use-conferences"

const availableServices = [
  {
    id: "manuscript-editing",
    name: "Manuscript Editing",
    description: "Professional editing to improve clarity and language",
  },
  {
    id: "plagiarism-check",
    name: "Plagiarism Check + Detailed Report",
    description: "Comprehensive plagiarism analysis with detailed report",
  },
  { id: "journal-matching", name: "Journal Scope Matching", description: "Find the best journals for your research" },
  {
    id: "proofreading",
    name: "Proofreading + Formatting",
    description: "Final proofreading and formatting as per guidelines",
  },
  { id: "peer-review", name: "Pre-submission Peer Review Feedback", description: "Expert feedback before submission" },
  {
    id: "submission-assistance",
    name: "Journal Submission Assistance",
    description: "Help with the submission process",
  },
  {
    id: "publication-pathway",
    name: "Publication Pathway - Scopus/WoS",
    description: "Guidance for Scopus/Web of Science indexing",
  },
]

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
  
  if (seconds < 10) return "just now"
  if (seconds < 60) return `${seconds} seconds ago`
  
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`
  
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`
  
  const days = Math.floor(hours / 24)
  return `${days} day${days !== 1 ? 's' : ''} ago`
}

type AuthorCategory = "student" | "professional" | "researcher"

type Author = {
  id: string
  salutation: string
  firstName: string
  lastName: string
  email: string
  affiliation: string
  country: string
  mobileCountryCode: string
  mobile: string
  whatsappCountryCode: string
  whatsapp: string
  orcid: string
  scopusId: string
  category: AuthorCategory
  department: string // Required for students
  designation: string // Required for professionals
  isPrimary: boolean
  isCorresponding: boolean
}

function NewSubmissionContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // Check if we have a draftId to determine initial loading state
  const draftIdParam = searchParams.get("draftId")
  const [isDraftLoading, setIsDraftLoading] = useState(!!draftIdParam)
  
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionId, setSubmissionId] = useState<string | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const [submissionType, setSubmissionType] = useState<"abstract" | "full-paper">("abstract")

  const createEmptyAuthor = (id: string, isPrimary: boolean = false): Author => ({
    id,
    salutation: "",
    firstName: "",
    lastName: "",
    email: "",
    affiliation: "",
    country: "",
    mobileCountryCode: "+91",
    mobile: "",
    whatsappCountryCode: "+91",
    whatsapp: "",
    orcid: "",
    scopusId: "",
    category: "researcher",
    department: "",
    designation: "",
    isPrimary,
    isCorresponding: isPrimary,
  })

const [authors, setAuthors] = useState<Author[]>([
  createEmptyAuthor("1", true),
  ])
  const [selectedAuthorIndex, setSelectedAuthorIndex] = useState(0)

  const [files, setFiles] = useState<{ 
    manuscript?: File; 
    supplementary?: File[];
    manuscriptUrl?: string;
    manuscriptName?: string;
    manuscriptSize?: number;
    supplementaryUrls?: string[];
  }>({})
  const [smartSubmission, setSmartSubmission] = useState(true)
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionComplete, setExtractionComplete] = useState(false)

  const [selectedServices, setSelectedServices] = useState<string[]>([])
  const [termsAccepted, setTermsAccepted] = useState(false)
  
  // Author profile state
  const [profileLoaded, setProfileLoaded] = useState(false)
  const [saveToProfile, setSaveToProfile] = useState(true)
  const [hasExistingProfile, setHasExistingProfile] = useState(false)

  // SDG Detection state
  const [detectedSdgs, setDetectedSdgs] = useState<{
    id: number
    name: string
    color: string
    confidence: number
    reason: string
  }[]>([])
  const [primarySdgId, setPrimarySdgId] = useState<number | null>(null)
  const [isDetectingSdg, setIsDetectingSdg] = useState(false)
  const [sdgDetectionComplete, setSdgDetectionComplete] = useState(false)

  // Track Suggestion state
  const [suggestedTracks, setSuggestedTracks] = useState<{
    trackId: string
    trackName: string
    confidence: number
    reason: string
  }[]>([])
  const [isSuggestingTrack, setIsSuggestingTrack] = useState(false)
  const [trackSuggestionComplete, setTrackSuggestionComplete] = useState(false)

  const [formData, setFormData] = useState({
    conferenceId: "",
    trackId: "",
    title: "",
    abstract: "",
    keywords: "",
    paperType: "" as "conference" | "conference-publication" | "",
    participantMode: "" as "physical" | "virtual" | "",
  })

  const [pendingTrackId, setPendingTrackId] = useState<string | null>(null)

  // Fetch real conferences from DB
  const { conferences, isLoading: isLoadingConferences } = useConferences()

  // Define selectedConference early so it can be used in callbacks
  const rawSelectedConference = conferences.find((c) => c.id === formData.conferenceId)
  // Normalize tracks: DB stores as plain strings ["Machine Learning", ...] but UI expects {id, name} objects
  const selectedConference = rawSelectedConference
    ? {
        ...rawSelectedConference,
        tracks: (rawSelectedConference.tracks || []).map((t: unknown) =>
          typeof t === "string" ? { id: t, name: t } : t
        ),
      }
    : rawSelectedConference

  // Auto-save hook - pass initialDraftId when editing an existing draft
  const { isSaving, lastSavedAt, draftId, queueSave, saveNow, loadDraft, markSubmitted } = useAutoSave({
    debounceMs: 2000,
    enabled: true,
    initialDraftId: draftIdParam,  // Use existing draft ID from URL when editing
    onSave: () => {
      // Draft saved successfully
    },
    onError: (error) => {
      console.error("[v0] Auto-save error:", error)
    },
  })

  // Helper function to save draft manually - called by "Save Draft" button
  const saveDraft = useCallback(async () => {
    if (!formData.conferenceId) return
    
    // Use saveNow for immediate save (bypasses debounce)
    // Get track name from selected conference for display in My Submissions
    const trackName = selectedConference?.tracks?.find((t: { id: string }) => t.id === formData.trackId)?.name || ""
    await saveNow({
      conferenceId: formData.conferenceId,
      conferenceName: selectedConference?.name || "",
      conferenceAcronym: selectedConference?.acronym || "",
      submissionType,
      trackId: formData.trackId,
      trackName,
      formData: {
        ...formData,
        submissionType,
        trackName,
      },
      authors,
      files: {
        manuscriptName: files.manuscript?.name || files.manuscriptName,
        manuscriptUrl: files.manuscriptUrl,
        manuscriptSize: files.manuscript?.size || files.manuscriptSize,
        supplementaryNames: files.supplementary?.map(f => f.name),
        supplementaryUrls: files.supplementaryUrls,
      },
      services: selectedServices,
      currentStep: step,
    })
  }, [formData, authors, files, selectedServices, step, submissionType, saveNow, selectedConference])

  // Helper to navigate to next step (no auto-save)
  const goToStep = useCallback((newStep: number) => {
    setStep(newStep)
  }, [])

  useEffect(() => {
    if (pendingTrackId && selectedConference?.tracks?.length > 0) {
      const trackExists = selectedConference.tracks.some((t) => t.id === pendingTrackId)
      if (trackExists) {
        setFormData((prev) => ({ ...prev, trackId: pendingTrackId }))
        setPendingTrackId(null)
      }
    }
  }, [pendingTrackId, selectedConference])

  const addAuthor = () => {
    setAuthors([
      ...authors,
      createEmptyAuthor(Date.now().toString(), false),
    ])
  }

  const removeAuthor = (id: string) => {
    if (authors.length > 1) {
      setAuthors(authors.filter((a) => a.id !== id))
    }
  }

  const updateAuthor = (id: string, field: keyof Author, value: string | boolean) => {
    setAuthors(
      authors.map((a) => {
        if (a.id === id) {
          if (field === "isCorresponding" && value === true) {
            // Only one corresponding author allowed
            return { ...a, isCorresponding: true }
          }
          return { ...a, [field]: value }
        }
        if (field === "isCorresponding" && value === true) {
          return { ...a, isCorresponding: false }
        }
        return a
      }),
    )
  }

  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId],
    )
  }

  // Track Suggestion function
  const suggestTrack = useCallback(async (title: string, abstract: string, keywords: string) => {
    if (!selectedConference?.tracks || selectedConference.tracks.length === 0) return

    setIsSuggestingTrack(true)
    setTrackSuggestionComplete(false)

    try {
      const response = await fetch("/api/submissions/suggest-track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          abstract,
          keywords,
          tracks: selectedConference.tracks.map((t) => ({
            id: String(t.id),
            name: String(t.name),
          })),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setSuggestedTracks(data.suggestedTracks || [])
        setTrackSuggestionComplete(true)
      }
    } catch (error) {
      console.error("[v0] Track suggestion failed:", error)
    } finally {
      setIsSuggestingTrack(false)
    }
  }, [selectedConference])

  // SDG Detection function
  const detectSdgAlignment = useCallback(async (title: string, abstract: string, keywords: string) => {
    if (!title && !abstract) return
    
    setIsDetectingSdg(true)
    setSdgDetectionComplete(false)
    
    try {
      const response = await fetch("/api/submissions/detect-sdg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, abstract, keywords }),
        credentials: "include",
      })
      
      if (!response.ok) {
        throw new Error("SDG detection failed")
      }
      
      const data = await response.json()
      
      if (data.success && data.data) {
        setDetectedSdgs(data.data.matchedSdgs || [])
        setPrimarySdgId(data.data.primarySdgId)
        setSdgDetectionComplete(true)
      }
    } catch (error) {
      console.error("[v0] SDG detection error:", error)
      // Non-blocking - don't show error to user
    } finally {
      setIsDetectingSdg(false)
    }
  }, [])

  // GROBID extraction function
  const handleExtractPaperDetails = useCallback(async (file: File) => {
    if (!smartSubmission || !file) return
    
    setIsExtracting(true)
    setExtractionComplete(false)
    
    try {
      // Upload file to blob storage first
      const uploadFormData = new FormData()
      uploadFormData.append("file", file)
      
      const uploadRes = await fetch("/api/submissions/upload", {
        method: "POST",
        body: uploadFormData,
        credentials: "include", // Ensure cookies are sent
      })
      
      if (!uploadRes.ok) {
        const errorData = await uploadRes.json().catch(() => ({ error: "Upload failed" }))
        if (uploadRes.status === 401) {
          throw new Error("Please log in to use Smart Submission. Your session may have expired.")
        }
        throw new Error(errorData.error || "Failed to upload file for extraction")
      }
      
      const uploadData = await uploadRes.json()
      const { url: fileUrl } = uploadData
      
      // Save the URL to files state for draft persistence
      setFiles(prev => ({
        ...prev,
        manuscriptUrl: fileUrl,
        manuscriptName: file.name,
        manuscriptSize: file.size,
      }))
      
      // Call GROBID extraction API (supports PDF, DOC, DOCX via Gotenberg conversion)
      const extractRes = await fetch("/api/submissions/extract-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileUrl, filename: file.name }),
        credentials: "include",
      })
      
      if (!extractRes.ok) {
        const error = await extractRes.json().catch(() => ({ error: "Extraction failed" }))
        if (extractRes.status === 401) {
          throw new Error("Please log in to use Smart Submission. Your session may have expired.")
        }
        throw new Error(error.error || "Failed to extract paper details")
      }
      
      const response = await extractRes.json()
      const extracted = response.data // API returns { success, data, message }
      
      if (!extracted) {
        throw new Error("No data returned from extraction")
      }
      
      // Update form with extracted data
      const extractedTitle = extracted.title || ""
      const extractedAbstract = extracted.abstract || ""
      const extractedKeywords = extracted.keywords?.join(", ") || ""
      
      setFormData(prev => ({
        ...prev,
        title: extractedTitle || prev.title,
        abstract: extractedAbstract || prev.abstract,
        keywords: extractedKeywords || prev.keywords,
      }))
      
      // Trigger SDG detection and track suggestion in parallel (non-blocking)
      if (extractedTitle || extractedAbstract) {
        detectSdgAlignment(extractedTitle, extractedAbstract, extractedKeywords)
        suggestTrack(extractedTitle, extractedAbstract, extractedKeywords)
      }
      
      // Update authors if extracted
      if (extracted.authors && extracted.authors.length > 0) {
        const extractedAuthors = extracted.authors.map((a: {
          firstName?: string
          lastName?: string
          email?: string
          affiliation?: string
          country?: string
        }, idx: number): Author => ({
          id: `extracted-${idx}`,
          salutation: "",
          firstName: a.firstName || "",
          lastName: a.lastName || "",
          email: a.email || "",
          affiliation: a.affiliation || "",
          country: a.country || "",
          mobileCountryCode: "+91",
          mobile: "",
          whatsappCountryCode: "+91",
          whatsapp: "",
          orcid: "",
          scopusId: "",
          category: "researcher",
          department: "",
          designation: "",
          isPrimary: idx === 0,
          isCorresponding: idx === 0,
        }))
        setAuthors(extractedAuthors.length > 0 ? extractedAuthors : authors)
      }
      
  setExtractionComplete(true)
  toast.success("Paper details extracted successfully!", {
  description: "Please review the extracted information.",
  })
  // Auto-navigate to next step (Paper Details)
  setStep(3)
    } catch (error) {
      console.error("[v0] Extraction error:", error)
      toast.error("Could not extract paper details", {
        description: "You can still enter the details manually.",
      })
    } finally {
      setIsExtracting(false)
    }
  }, [smartSubmission, authors, detectSdgAlignment])

  const handleSubmit = async () => {
    // Prevent duplicate submissions
    if (isSubmitted || isSubmitting) {
      console.log("[v0] Submission already in progress or completed, skipping")
      return
    }
    
    setIsSubmitting(true)
    try {
      // Build files array in the format expected by the API
      const filesArray: Array<{
        fileName: string
        fileUrl: string
        fileType: string
        fileSize: number
        mimeType: string
      }> = []

      // Add manuscript file
      if ((files as any).manuscriptUrl) {
        filesArray.push({
          fileName: files.manuscript?.name || "manuscript.pdf",
          fileUrl: (files as any).manuscriptUrl,
          fileType: "manuscript",
          fileSize: files.manuscript?.size || 0,
          mimeType: files.manuscript?.type || "application/pdf",
        })
      }

      // Add supplementary files
      const suppUrls = (files as any).supplementaryUrls || []
      if (files.supplementary && suppUrls.length > 0) {
        files.supplementary.forEach((file, idx) => {
          if (suppUrls[idx]) {
            filesArray.push({
              fileName: file.name,
              fileUrl: suppUrls[idx],
              fileType: "supplementary",
              fileSize: file.size,
              mimeType: file.type || "application/octet-stream",
            })
          }
        })
      }

      // Build co-authors array (exclude primary author)
      const coAuthors = authors.slice(1).filter(a => a.email).map((a) => ({
        email: a.email,
        firstName: a.firstName || "",
        lastName: a.lastName || "",
        affiliation: a.department ? `${a.department}, ${a.affiliation}` : a.affiliation,
        country: a.country,
        orcid: a.orcid || null,
        isCorresponding: a.isCorresponding,
      }))

      // Parse keywords (with null safety)
      const keywordsArray = (formData.keywords || "")
        .split(",")
        .map((k: string) => k.trim())
        .filter(Boolean)

      // Build all authors array with full details for storage
      const allAuthors = authors.filter(a => a.email).map((a) => ({
        salutation: a.salutation || "",
        firstName: a.firstName || "",
        lastName: a.lastName || "",
        email: a.email,
        affiliation: a.affiliation || "",
        department: a.department || "",
        country: a.country || "",
        mobile: a.mobile || "",
        mobileCountryCode: a.mobileCountryCode || "+91",
        orcid: a.orcid || null,
        scopusId: a.scopusId || null,
        isPrimary: a.isPrimary || false,
        isCorresponding: a.isCorresponding || false,
        category: a.category || "researcher",
      }))

      // Create the submission in the database
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          conferenceId: formData.conferenceId,
          trackId: formData.trackId,
          type: submissionType === "abstract" ? "ABSTRACT" : "FULL_PAPER",
          title: formData.title,
          abstract: formData.abstract,
          keywords: keywordsArray,
          allAuthors,
          coAuthors,
          files: filesArray,
          // Pass both possible draftIds to ensure proper cleanup
          draftId: draftId || draftIdParam,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to submit paper")
      }

      const result = await response.json()
      
      // Mark draft as submitted
      await markSubmitted()
      
  // Store submission ID and show success with inline services
  setSubmissionId(result.id)
  setIsSubmitted(true)
  
  // Scroll to top so user can see the success message
  window.scrollTo({ top: 0, behavior: 'smooth' })
  
  toast.success("Paper submitted successfully!")
    } catch (error) {
      console.error("[v0] Submission error:", error)
      toast.error(error instanceof Error ? error.message : "Failed to submit paper")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Step 1 -> 2: Need conference selected
  const canProceedStep1 = !!formData.conferenceId
  // Step 2 -> 3: Need manuscript uploaded (either File object or restored URL from draft)
  const canProceedStep2 = !!(files.manuscript || files.manuscriptUrl)
  // Step 3 -> 4: Need title, abstract, track, paper type, participant mode, and at least 3 keywords
  const keywordsCount = (formData.keywords || "").split(",").map(k => k.trim()).filter(Boolean).length
  const hasEnoughKeywords = keywordsCount >= 3
  const canProceedStep3 = formData.title && formData.abstract && formData.trackId && formData.paperType && formData.participantMode && hasEnoughKeywords
  
  // Get validation errors for Step 3 (Paper Details)
  const getStep3Errors = (): string[] => {
    const errors: string[] = []
    if (!formData.title) errors.push("Paper Title")
    if (!formData.abstract) errors.push("Abstract")
    if (!formData.trackId) errors.push("Conference Track")
    if (!formData.paperType) errors.push("Paper Type")
    if (!formData.participantMode) errors.push("Participant Mode")
    if (!hasEnoughKeywords) errors.push(`Keywords (${keywordsCount}/3 minimum)`)
    return errors
  }
  // Step 4 -> 5: ALL authors must have required fields filled
  const isAuthorValid = (a: Author) => {
    // Base required fields for all authors
    const baseValid = !!(a.firstName && a.lastName && a.email && a.mobile && a.affiliation && a.country && a.category)
    // Additional requirements based on category
    if (a.category === "student") return baseValid && !!a.department
    if (a.category === "professional") return baseValid && !!a.designation
    return baseValid
  }
  const canProceedStep4 = authors.length > 0 && authors.every(isAuthorValid)
  
  // Get validation errors for a specific author (for UI feedback)
  const getAuthorErrors = (a: Author): string[] => {
    const errors: string[] = []
    if (!a.firstName) errors.push("First Name")
    if (!a.lastName) errors.push("Last Name")
    if (!a.email) errors.push("Email")
    if (!a.mobile) errors.push("Mobile Number")
    if (!a.affiliation) errors.push("Affiliation")
    if (!a.country) errors.push("Country")
    if (!a.category) errors.push("Category")
    if (a.category === "student" && !a.department) errors.push("Department")
    if (a.category === "professional" && !a.designation) errors.push("Designation")
    return errors
  }
  // Step 5 -> 6: Services are optional
  const canProceedStep5 = true

  const hasProcessedParams = useRef(false)
  const [isConferenceLocked, setIsConferenceLocked] = useState(false)

  useEffect(() => {
    // Only process URL params once
    if (hasProcessedParams.current) return
    hasProcessedParams.current = true

    const draftIdFromUrl = searchParams.get("draftId")
    const conferenceIdFromUrl = searchParams.get("conferenceId")
    const conferenceNameFromUrl = searchParams.get("conferenceName")
    const submissionTypeFromUrl = searchParams.get("submissionType")
    const trackIdFromUrl = searchParams.get("trackId")

    // If draftId is provided, load the draft data
    if (draftIdFromUrl) {
      fetch(`/api/submissions/draft?draftId=${draftIdFromUrl}`)
        .then(res => res.json())
        .then(data => {
          if (data.draft) {
            const draft = data.draft
            const savedData = typeof draft.formData === 'string' 
              ? JSON.parse(draft.formData) 
              : draft.formData || {}
            
            // Restore form data
            setFormData(prev => ({
              ...prev,
              conferenceId: draft.conferenceId || savedData.conferenceId || '',
              trackId: draft.trackId || savedData.trackId || '',
              title: savedData.title || '',
              abstract: savedData.abstract || '',
              keywords: savedData.keywords || '',
              paperType: savedData.paperType || '',
              participantMode: savedData.participantMode || '',
            }))
            
            // Restore submission type
            if (savedData.submissionType) {
              setSubmissionType(savedData.submissionType)
            }
            
            // Restore authors (authors are stored inside formData.authors, not as a separate column)
            const authorsData = savedData.authors
            if (authorsData && Array.isArray(authorsData) && authorsData.length > 0) {
              // Ensure each author has all required fields with proper types
const validatedAuthors = authorsData.map((a: Record<string, unknown>, idx: number) => ({
  id: String(a.id || `restored-${idx}`),
  salutation: String(a.salutation || ''),
  firstName: String(a.firstName || (a.name ? String(a.name).split(' ')[0] : '')),
  lastName: String(a.lastName || (a.name ? String(a.name).split(' ').slice(1).join(' ') : '')),
  email: String(a.email || ''),
                affiliation: String(a.affiliation || ''),
                country: String(a.country || ''),
                mobileCountryCode: String(a.mobileCountryCode || '+91'),
                mobile: String(a.mobile || ''),
                whatsappCountryCode: String(a.whatsappCountryCode || '+91'),
                whatsapp: String(a.whatsapp || ''),
                orcid: String(a.orcid || ''),
                scopusId: String(a.scopusId || ''),
                category: (a.category === 'student' || a.category === 'professional' || a.category === 'researcher') 
                  ? a.category as AuthorCategory 
                  : 'researcher',
                department: String(a.department || ''),
                designation: String(a.designation || ''),
                isPrimary: Boolean(a.isPrimary),
                isCorresponding: Boolean(a.isCorresponding),
              }))
              setAuthors(validatedAuthors)
            }
            
            // Restore services (services are stored inside formData.services, not as a separate column)
            const servicesData = savedData.services || savedData.selectedServices
            if (servicesData && Array.isArray(servicesData)) {
              setSelectedServices(servicesData.map((s: unknown) => String(s)))
            }
            
            // Restore files metadata (URLs, names, sizes - actual File objects can't be serialized)
            if (savedData.files) {
              const filesData = savedData.files
              // If we have file info, set it so the UI shows the uploaded file
              if (filesData.manuscriptUrl || filesData.manuscript?.url) {
                setFiles((prev: any) => ({
                  ...prev,
                  manuscriptUrl: filesData.manuscriptUrl || filesData.manuscript?.url,
                  manuscriptName: filesData.manuscriptName || filesData.manuscript?.name || 'manuscript.pdf',
                  manuscriptSize: filesData.manuscriptSize || filesData.manuscript?.size || 0,
                }))
              }
            }
            
            // Restore step
            if (draft.currentStep) {
              setStep(draft.currentStep)
            }
            
            // Lock conference selection if draft has conference
            if (draft.conferenceId || savedData.conferenceId) {
              setIsConferenceLocked(true)
            }
            
            // Mark extraction as complete if we have title data
            if (savedData.title) {
              setExtractionComplete(true)
            }
            
            toast.success("Draft loaded", {
              description: "Your saved progress has been restored.",
            })
          }
        })
        .catch(err => {
          console.error("[v0] Failed to load draft:", err)
        })
        .finally(() => {
          setIsDraftLoading(false)
        })
      return
    } else {
      // No draft to load, so we're not in draft loading state
      setIsDraftLoading(false)
    }

    if (conferenceIdFromUrl || conferenceNameFromUrl) {
      // Match by ID first, then by acronym (which corresponds to shortName in submission data)
      const matchedConference = conferences.find(
        (c) =>
          c.id === conferenceIdFromUrl ||
          c.acronym === conferenceNameFromUrl ||
          c.name.toLowerCase().includes(conferenceNameFromUrl?.toLowerCase() || ""),
      )
      if (matchedConference) {
        setFormData((prev) => ({ ...prev, conferenceId: matchedConference.id }))
        setIsConferenceLocked(true)
        if (trackIdFromUrl) {
          setPendingTrackId(trackIdFromUrl)
        }
      }
    }

    // Set submission type if provided - handles "full-paper", "FULL_PAPER", etc.
    if (submissionTypeFromUrl) {
      const normalizedType = submissionTypeFromUrl.toLowerCase().replace("_", "-")
      if (normalizedType === "full-paper" || normalizedType.includes("full")) {
        setSubmissionType("full-paper")
      } else {
        setSubmissionType("abstract")
      }
    }

    if (trackIdFromUrl) {
      setPendingTrackId(trackIdFromUrl)
    }
  }, [searchParams])

  // Fetch author profile on mount to pre-populate primary author
  useEffect(() => {
    const fetchAuthorProfile = async () => {
      try {
        const response = await fetch("/api/author/profile")
        if (!response.ok) {
          // User not logged in or profile doesn't exist - that's okay
          setProfileLoaded(true)
          return
        }
        
        const profile = await response.json()
        
        // Check if profile has any data
        const hasData = profile.firstName || profile.lastName || profile.email
        setHasExistingProfile(hasData)
        
        if (hasData) {
          // Pre-populate primary author with profile data ONLY if primary author is empty
          // (i.e., draft data should NOT be overwritten by profile)
          setAuthors(prev => {
            const updated = [...prev]
            if (updated.length > 0 && updated[0].isPrimary) {
              // Check if primary author already has data (from draft restoration)
              const primaryAuthor = updated[0]
              const hasExistingData = primaryAuthor.firstName || primaryAuthor.email
              
              // Only apply profile data if primary author is empty
              if (!hasExistingData) {
                // Map userType to category
                let category: AuthorCategory = "researcher"
                if (profile.userType === "STUDENT") category = "student"
                else if (profile.userType === "WORKING_PROFESSIONAL") category = "professional"
                
                updated[0] = {
                  ...updated[0],
                  salutation: profile.salutation || "",
                  firstName: profile.firstName || "",
                  lastName: profile.lastName || "",
                  email: profile.email || "",
                  affiliation: profile.currentOrganization || profile.university || profile.affiliation || "",
                  country: profile.country || "",
                  mobileCountryCode: profile.phoneCountryCode || "+91",
                  mobile: profile.phone || "",
                  whatsappCountryCode: profile.whatsappCountryCode || "+91",
                  whatsapp: profile.whatsappNumber || "",
                  orcid: profile.orcid || "",
                  category,
                  department: profile.department || profile.currentDepartment || "",
                  designation: profile.designation || "",
                }
              }
            }
            return updated
          })
          
          // If profile exists, default to not save (user can opt-in if they make changes)
          setSaveToProfile(false)
        } else {
          // No profile - default to save
          setSaveToProfile(true)
        }
        
        setProfileLoaded(true)
      } catch (error) {
        console.error("[v0] Failed to fetch author profile:", error)
        setProfileLoaded(true)
      }
    }
    
    fetchAuthorProfile()
  }, [])

  // Function to save primary author data to profile
  const saveAuthorProfile = useCallback(async () => {
    const primaryAuthor = authors.find(a => a.isPrimary)
    if (!primaryAuthor || !saveToProfile) return
    
    try {
      // Use firstName and lastName from author (not .name which doesn't exist)
      const firstName = primaryAuthor.firstName?.trim() || ""
      const lastName = primaryAuthor.lastName?.trim() || ""
      
      // Map category to userType
      let userType = null
      if (primaryAuthor.category === "student") userType = "STUDENT"
      else if (primaryAuthor.category === "professional") userType = "WORKING_PROFESSIONAL"
      else if (primaryAuthor.category === "researcher") userType = "RESEARCHER"
      
      const profileData = {
        firstName,
        lastName,
        email: primaryAuthor.email,
        country: primaryAuthor.country,
        phone: primaryAuthor.mobile,
        phoneCountryCode: primaryAuthor.mobileCountryCode,
        whatsappNumber: primaryAuthor.whatsapp,
        whatsappCountryCode: primaryAuthor.whatsappCountryCode,
        userType,
        affiliation: primaryAuthor.affiliation,
        orcid: primaryAuthor.orcid,
        department: primaryAuthor.department,
        designation: primaryAuthor.designation,
        currentOrganization: primaryAuthor.category === "professional" ? primaryAuthor.affiliation : "",
        currentDepartment: primaryAuthor.category === "professional" ? primaryAuthor.department : "",
        university: primaryAuthor.category === "student" ? primaryAuthor.affiliation : "",
      }
      
      await fetch("/api/author/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(profileData),
      })
    } catch (error) {
      console.error("[v0] Failed to save author profile:", error)
    }
  }, [authors, saveToProfile])
  
  // Show loading skeleton while draft is being loaded
  if (isDraftLoading) {
    return (
      <div className="max-w-6xl mx-auto px-2">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="h-8 w-20 bg-muted animate-pulse rounded" />
            <div className="flex items-center gap-3">
              <div className="h-8 w-24 bg-muted animate-pulse rounded" />
              <div className="h-8 w-20 bg-muted animate-pulse rounded" />
            </div>
          </div>
          <div className="h-10 w-64 bg-muted animate-pulse rounded mt-4" />
          <div className="h-5 w-96 bg-muted animate-pulse rounded mt-2" />
        </div>
        <div className="border rounded-lg p-6 bg-card">
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Loading your draft...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }
  
  return (
    <div className="max-w-6xl mx-auto px-2">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="-ml-2 mb-2">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Button>
          {/* Save Draft button and status indicator - only show from Step 3 onwards */}
          {formData.conferenceId && step >= 3 && (
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => saveDraft()}
                disabled={isSaving}
                className="bg-transparent"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Cloud className="h-4 w-4 mr-2" />
                    Save Draft
                  </>
                )}
              </Button>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {lastSavedAt ? (
                  <>
                    <Check className="h-4 w-4 text-green-600" />
                    <span>Saved {formatTimeAgo(lastSavedAt)}</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="h-4 w-4" />
                    <span>Not saved</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">New Submission</h1>
        <p className="text-muted-foreground mt-2">Submit your research paper to a conference</p>
      </div>

      {/* Step 1: Select Conference */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Conference</CardTitle>
            <CardDescription>Choose the conference and submission type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label>Submission Type</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  onClick={() => setSubmissionType("abstract")}
                  className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    submissionType === "abstract"
                      ? "border-primary bg-primary/5"
                      : "border-muted hover:border-muted-foreground/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        submissionType === "abstract" ? "border-primary bg-primary" : "border-muted-foreground"
                      }`}
                    >
                      {submissionType === "abstract" && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-medium">Abstract Only</p>
                      <p className="text-sm text-muted-foreground">Submit abstract for initial review</p>
                    </div>
                  </div>
                </div>
                <div
                  onClick={() => setSubmissionType("full-paper")}
                  className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    submissionType === "full-paper"
                      ? "border-primary bg-primary/5"
                      : "border-muted hover:border-muted-foreground/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 ${
                        submissionType === "full-paper" ? "border-primary bg-primary" : "border-muted-foreground"
                      }`}
                    >
                      {submissionType === "full-paper" && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-medium">Full Paper</p>
                      <p className="text-sm text-muted-foreground">Submit complete manuscript</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label htmlFor="conference" className="flex items-center gap-2">
                Conference
                {isConferenceLocked && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    Locked
                  </span>
                )}
              </Label>
              <ConferenceSelector
                conferences={conferences}
                value={formData.conferenceId}
                onValueChange={(value) => setFormData({ ...formData, conferenceId: value, trackId: "" })}
                disabled={isConferenceLocked}
              />
              {selectedConference && (
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg flex items-center justify-between">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Submission Deadline:</span>{" "}
                    <strong>{new Date(selectedConference.submissionDeadline).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button onClick={() => goToStep(2)} disabled={!canProceedStep1}>
                Next
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Upload Manuscript */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Manuscript</CardTitle>
            <CardDescription>Upload your paper to auto-extract details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* File Upload */}
            <div className="space-y-2">
              <Label htmlFor="manuscript">
                {submissionType === "abstract" ? "Abstract Document" : "Manuscript"} *
              </Label>
              <div 
                          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                            (files.manuscript || (files as any).manuscriptUrl)
                              ? "border-primary bg-primary/5"
                              : "hover:border-primary/50"
                          }`}
              >
                <input
                  type="file"
                  id="manuscript"
                  accept=".pdf,.doc,.docx"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      // Set file immediately for UI feedback
                      setFiles({ ...files, manuscript: file })
                      setExtractionComplete(false)
                      
                      // Check if smart submission will handle extraction (which also uploads)
                      const fileName = file.name.toLowerCase()
                      const isSupported = fileName.endsWith('.pdf') || fileName.endsWith('.doc') || fileName.endsWith('.docx')
                      
                      if (smartSubmission && isSupported) {
                        // Smart submission: extraction function handles upload + saves URL
                        await handleExtractPaperDetails(file)
                      } else {
                        // No smart submission: upload to Blob storage immediately for draft persistence
                        try {
                          const uploadFormData = new FormData()
                          uploadFormData.append("file", file)
                          uploadFormData.append("fileType", "manuscript")
                          const uploadResponse = await fetch("/api/submissions/upload", {
                            method: "POST",
                            body: uploadFormData,
                          })
                          if (uploadResponse.ok) {
                            const { url } = await uploadResponse.json()
                            // Update files state with URL for draft persistence
                            setFiles((prev) => ({ 
                              ...prev, 
                              manuscript: file,
                              manuscriptUrl: url,
                              manuscriptName: file.name,
                              manuscriptSize: file.size,
                            }))
                          }
                        } catch (uploadError) {
                          console.error("Failed to upload manuscript:", uploadError)
                        }
                      }
                    }
                  }}
                  className="hidden"
                  disabled={isExtracting}
                />
                <label htmlFor="manuscript" className={`cursor-pointer ${isExtracting ? "pointer-events-none" : ""}`}>
                  {isExtracting ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-10 w-10 text-primary animate-spin" />
                      <div>
                        <p className="text-sm font-medium">Extracting paper details...</p>
                        <p className="text-xs text-muted-foreground mt-1">This may take a few seconds</p>
                      </div>
                    </div>
                              ) : (files.manuscript || (files as any).manuscriptUrl) ? (
                                <div className="flex flex-col items-center gap-3">
                                  {extractionComplete ? (
                                    <CheckCircle2 className="h-10 w-10 text-green-600" />
                                  ) : (
                                    <FileText className="h-10 w-10 text-primary" />
                                  )}
                                  <div>
                                    <p className="text-sm font-medium text-primary">{files.manuscript?.name || (files as any).manuscriptName}</p>
                                    {extractionComplete && (
                                      <p className="text-xs text-green-600 mt-1">Paper details extracted successfully</p>
                                    )}
                                    <p className="text-xs text-muted-foreground mt-1">Click to replace file</p>
                                  </div>
                                </div>
                              ) : (
                    <div className="flex flex-col items-center gap-3">
                      <Upload className="h-10 w-10 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX (Max 10MB)</p>
                  <p className="text-xs text-primary mt-2">Paper details will be auto-extracted</p>
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <Button variant="outline" onClick={() => goToStep(1)} className="bg-transparent">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </Button>
                        <Button
                          onClick={() => goToStep(3)}
                          disabled={!(files.manuscript || (files as any).manuscriptUrl) || isExtracting}
                        >
                {isExtracting ? "Extracting..." : "Next"}
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Paper Details */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Paper Details</CardTitle>
            <CardDescription>
              {extractionComplete 
                ? "Review and edit the extracted information below" 
                : "Enter your paper information"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {extractionComplete && (
<div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
  <Info className="h-4 w-4" />
  <span>Paper metadata and author details are auto-extracted. Please verify and update if needed.</span>
</div>
            )}

  <div className="space-y-2">
  <Label htmlFor="title" className={!formData.title ? "text-destructive" : ""}>Paper Title *</Label>
  <Input
  id="title"
  value={formData.title}
  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
  placeholder="Enter your paper title"
  className={!formData.title ? "border-destructive focus-visible:ring-destructive" : ""}
  />
  {!formData.title && <p className="text-xs text-destructive">Paper title is required</p>}
  </div>

            <div className="space-y-2">
              <Label htmlFor="abstract">Abstract *</Label>
              <Textarea
                id="abstract"
                value={formData.abstract}
                onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                placeholder="Enter your paper abstract (max 500 words)"
                rows={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="keywords">Keywords *</Label>
              <Input
                id="keywords"
                value={formData.keywords}
                onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                placeholder="e.g., artificial intelligence, robotics, automation"
              />
                <p className="text-xs text-muted-foreground">
                  Separate keywords with commas (minimum 3 required)
                  {formData.keywords && (
                    <span className={`ml-2 ${
                      formData.keywords.split(",").map(k => k.trim()).filter(Boolean).length >= 3 
                        ? "text-green-600" 
                        : "text-orange-500"
                    }`}>
                      ({formData.keywords.split(",").map(k => k.trim()).filter(Boolean).length}/3)
                    </span>
                  )}
                </p>
            </div>

            {/* SDG Detection Section */}
            <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">UN Sustainable Development Goals (SDGs)</span>
                  <span className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded">AI</span>
                </div>
                {sdgDetectionComplete && detectedSdgs.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (formData.title && formData.abstract) {
                        detectSdgAlignment(formData.title, formData.abstract, formData.keywords)
                      }
                    }}
                    disabled={isDetectingSdg || !formData.title || !formData.abstract}
                    className="text-xs h-7"
                  >
                    Re-analyze
                  </Button>
                )}
              </div>

              {isDetectingSdg && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing SDG alignment...</span>
                </div>
              )}

              {!isDetectingSdg && !sdgDetectionComplete && formData.title && formData.abstract && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-muted-foreground">
                    AI can analyze your paper to identify relevant SDGs.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => detectSdgAlignment(formData.title, formData.abstract, formData.keywords)}
                    className="w-fit bg-transparent"
                  >
                    Detect SDGs
                  </Button>
                </div>
              )}

              {!isDetectingSdg && !sdgDetectionComplete && (!formData.title || !formData.abstract) && (
                <p className="text-sm text-muted-foreground">
                  Enter paper title and abstract to enable SDG detection.
                </p>
              )}

              {sdgDetectionComplete && detectedSdgs.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No specific SDG alignment detected for this paper.
                </p>
              )}

              {sdgDetectionComplete && detectedSdgs.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {detectedSdgs.map((sdg) => (
                      <div
                        key={sdg.id}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border"
                        style={{ 
                          backgroundColor: `${sdg.color}15`,
                          borderColor: `${sdg.color}40`
                        }}
                      >
                        <div 
                          className="w-8 h-8 rounded flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: sdg.color }}
                        >
                          {sdg.id}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{sdg.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {Math.round(sdg.confidence * 100)}% match
                          </span>
                        </div>
                        {primarySdgId === sdg.id && (
                          <span className="text-xs px-1.5 py-0.5 bg-primary text-primary-foreground rounded ml-1">
                            Primary
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  {detectedSdgs[0]?.reason && (
                    <p className="text-xs text-muted-foreground italic">
                      {detectedSdgs[0].reason}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Track Selection & AI Suggestion Section */}
            {selectedConference?.tracks && selectedConference.tracks.length > 0 && (
              <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Track Selection *</span>
                    <span className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded">AI</span>
                  </div>
                  {trackSuggestionComplete && suggestedTracks.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (formData.title && formData.abstract) {
                          suggestTrack(formData.title, formData.abstract, formData.keywords)
                        }
                      }}
                      disabled={isSuggestingTrack || !formData.title || !formData.abstract}
                      className="text-xs h-7 bg-transparent"
                    >
                      Re-analyze
                    </Button>
                  )}
                </div>

                {/* Track Dropdown */}
                <div className="space-y-2">
                  <Label htmlFor="track" className="text-sm">Select Track</Label>
                  <Select
                    value={formData.trackId}
                    onValueChange={(value) => setFormData({ ...formData, trackId: value })}
                  >
                    <SelectTrigger id="track" className="w-full sm:w-[300px]">
                      <SelectValue placeholder="Select a track" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedConference.tracks.map((track) => (
                        <SelectItem key={String(track.id)} value={String(track.id)}>
                          {String(track.name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {isSuggestingTrack && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing best track fit...</span>
                  </div>
                )}

                {!isSuggestingTrack && !trackSuggestionComplete && formData.title && formData.abstract && (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground">
                      AI can suggest the best track for your paper.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => suggestTrack(formData.title, formData.abstract, formData.keywords)}
                      className="w-fit bg-transparent"
                    >
                      Suggest Track
                    </Button>
                  </div>
                )}

                {trackSuggestionComplete && suggestedTracks.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">AI Recommendations:</p>
                    <div className="flex flex-col gap-2">
                      {suggestedTracks.map((track, index) => {
                        const isCurrentTrack = formData.trackId === track.trackId
                        const confidenceColor = track.confidence >= 0.8 ? "text-green-600" : track.confidence >= 0.6 ? "text-yellow-600" : "text-muted-foreground"
                        return (
                          <div
                            key={track.trackId}
                            className={`flex items-center justify-between p-2 rounded-md border ${isCurrentTrack ? "border-primary bg-primary/5" : "border-border"}`}
                          >
                            <div className="flex items-center gap-2">
                              {isCurrentTrack && (
                                <Check className="h-4 w-4 text-primary" />
                              )}
                              <span className="text-sm font-medium">{track.trackName}</span>
                              <span className={`text-xs ${confidenceColor}`}>
                                {Math.round(track.confidence * 100)}% match
                              </span>
                              {index === 0 && !isCurrentTrack && track.confidence >= 0.5 && (
                                <span className="text-xs px-1.5 py-0.5 bg-yellow-100 text-yellow-800 rounded">
                                  Recommended
                                </span>
                              )}
                            </div>
                            {!isCurrentTrack && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setFormData({ ...formData, trackId: track.trackId })}
                                className="text-xs h-6 bg-transparent"
                              >
                                Switch
                              </Button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    {suggestedTracks[0]?.reason && (
                      <p className="text-xs text-muted-foreground italic mt-2">
                        {suggestedTracks[0].reason}
                      </p>
                    )}
                  </div>
                )}

                {trackSuggestionComplete && suggestedTracks.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No specific track recommendation. Please select based on your paper focus.
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="paperType">Paper Type *</Label>
                <Select
                  value={formData.paperType}
                  onValueChange={(value) => setFormData({ ...formData, paperType: value as "conference" | "conference-publication" })}
                >
                  <SelectTrigger id="paperType">
                    <SelectValue placeholder="Select paper type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conference">Conference</SelectItem>
                    <SelectItem value="conference-publication">Conference & Publication</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="participantMode">Participant Mode *</Label>
                <Select
                  value={formData.participantMode}
                  onValueChange={(value) => setFormData({ ...formData, participantMode: value as "physical" | "virtual" })}
                >
                  <SelectTrigger id="participantMode">
                    <SelectValue placeholder="Select participation mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="physical">Physical (In-Person)</SelectItem>
                    <SelectItem value="virtual">Virtual (Online)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <Button variant="outline" onClick={() => goToStep(2)} className="bg-transparent">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </Button>
  <Button onClick={() => goToStep(4)} disabled={!canProceedStep3}>
  Next
  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
  </Button>
  </div>
  {/* Validation Summary for Step 3 */}
  {!canProceedStep3 && getStep3Errors().length > 0 && (
    <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
      <p className="text-sm font-medium text-destructive mb-2">Please fill in the following required fields:</p>
      <ul className="text-sm text-destructive/80 list-disc list-inside space-y-1">
        {getStep3Errors().map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </div>
  )}
  </CardContent>
  </Card>
  )}

      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Authors</CardTitle>
            <CardDescription>
              {extractionComplete 
                ? "Review the extracted authors and add any missing co-authors" 
                : "Add author details for your submission"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Vertical Tabs Layout for Authors */}
            <div className="flex flex-col md:flex-row gap-4 min-h-[500px]">
              {/* Left Sidebar - Author Tabs */}
              <div className="md:w-52 flex-shrink-0 border-r md:border-r md:border-b-0 border-b pb-4 md:pb-0 md:pr-4">
                <div className="divide-y divide-border">
                  {authors.map((author, index) => (
                    <div
                      key={author.id}
                      className={`group flex items-center pl-2 pr-3 py-2.5 cursor-pointer transition-colors ${
                        selectedAuthorIndex === index
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted"
                      }`}
                      onClick={() => setSelectedAuthorIndex(index)}
                    >
                      <span className="text-sm font-medium truncate flex-1 text-left">
                        {[author.salutation, author.firstName, author.lastName].filter(Boolean).join(" ") || (index === 0 ? "Primary Author" : `Co-Author ${index}`)}
                      </span>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full mt-3 bg-transparent"
                  onClick={() => {
                    addAuthor()
                    setSelectedAuthorIndex(authors.length)
                  }}
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add Author
                </Button>
              </div>

              {/* Right Content - Selected Author Form */}
              <div className="flex-1 md:pl-4">
                {authors[selectedAuthorIndex] && (() => {
                  const author = authors[selectedAuthorIndex]
                  const index = selectedAuthorIndex
                  return (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b">
                        <span className="font-semibold">{index === 0 ? "Primary Author" : `Co-Author ${index}`}</span>
                        {authors.length > 1 && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove Author</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to remove {[author.salutation, author.firstName, author.lastName].filter(Boolean).join(" ") || (index === 0 ? "Primary Author" : `Co-Author ${index}`)}? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => {
                                    const newIndex = Math.max(0, selectedAuthorIndex - 1)
                                    removeAuthor(author.id)
                                    setSelectedAuthorIndex(newIndex)
                                  }}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Remove
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>

                      {/* Row 1: Salutation, First Name, Last Name */}
                      <div className="grid grid-cols-[100px_1fr_1fr] gap-3">
                        <div className="space-y-2">
                          <Label htmlFor={`author-salutation-${author.id}`}>Salutation</Label>
                          <Select
                            value={author.salutation}
                            onValueChange={(value) => updateAuthor(author.id, "salutation", value)}
                          >
                            <SelectTrigger id={`author-salutation-${author.id}`}>
                              <SelectValue placeholder="Select" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">(None)</SelectItem>
                              <SelectItem value="Mr.">Mr.</SelectItem>
                              <SelectItem value="Ms.">Ms.</SelectItem>
                              <SelectItem value="Mrs.">Mrs.</SelectItem>
                              <SelectItem value="Dr.">Dr.</SelectItem>
                              <SelectItem value="Prof.">Prof.</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`author-firstName-${author.id}`}>First Name *</Label>
                          <Input
                            id={`author-firstName-${author.id}`}
                            value={author.firstName}
                            onChange={(e) => updateAuthor(author.id, "firstName", e.target.value)}
                            placeholder="John"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`author-lastName-${author.id}`}>Last Name</Label>
                          <Input
                            id={`author-lastName-${author.id}`}
                            value={author.lastName}
                            onChange={(e) => updateAuthor(author.id, "lastName", e.target.value)}
                            placeholder="Doe"
                          />
                        </div>
                      </div>

                      {/* Row 2: Email */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`author-email-${author.id}`}>Email *</Label>
                          <Input
                            id={`author-email-${author.id}`}
                            type="email"
                            value={author.email}
                            onChange={(e) => updateAuthor(author.id, "email", e.target.value)}
                            placeholder="john.doe@university.edu"
                          />
                        </div>
                      </div>

                      {/* Row 2: Mobile, WhatsApp */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`author-mobile-${author.id}`}>Mobile Number *</Label>
                          <div className="flex gap-2">
                            <Select
                              value={author.mobileCountryCode}
                              onValueChange={(value) => updateAuthor(author.id, "mobileCountryCode", value)}
                            >
                              <SelectTrigger className="w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="+91">+91</SelectItem>
                                <SelectItem value="+1">+1</SelectItem>
                                <SelectItem value="+44">+44</SelectItem>
                                <SelectItem value="+61">+61</SelectItem>
                                <SelectItem value="+81">+81</SelectItem>
                                <SelectItem value="+86">+86</SelectItem>
                                <SelectItem value="+49">+49</SelectItem>
                                <SelectItem value="+33">+33</SelectItem>
                              </SelectContent>
                            </Select>
                            <Input
                              id={`author-mobile-${author.id}`}
                              type="tel"
                              value={author.mobile}
                              onChange={(e) => updateAuthor(author.id, "mobile", e.target.value)}
                              placeholder="9876543210"
                              className="flex-1"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`author-whatsapp-${author.id}`}>WhatsApp Number</Label>
                          <div className="flex gap-2">
                            <Select
                              value={author.whatsappCountryCode}
                              onValueChange={(value) => updateAuthor(author.id, "whatsappCountryCode", value)}
                            >
                              <SelectTrigger className="w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="+91">+91</SelectItem>
                                <SelectItem value="+1">+1</SelectItem>
                                <SelectItem value="+44">+44</SelectItem>
                                <SelectItem value="+61">+61</SelectItem>
                                <SelectItem value="+81">+81</SelectItem>
                                <SelectItem value="+86">+86</SelectItem>
                                <SelectItem value="+49">+49</SelectItem>
                                <SelectItem value="+33">+33</SelectItem>
                              </SelectContent>
                            </Select>
                            <Input
                              id={`author-whatsapp-${author.id}`}
                              type="tel"
                              value={author.whatsapp}
                              onChange={(e) => updateAuthor(author.id, "whatsapp", e.target.value)}
                              placeholder="9876543210"
                              className="flex-1"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Row 3: Affiliation, Country */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`author-affiliation-${author.id}`}>Affiliation *</Label>
                          <Input
                            id={`author-affiliation-${author.id}`}
                            value={author.affiliation}
                            onChange={(e) => updateAuthor(author.id, "affiliation", e.target.value)}
                            placeholder="University of Technology"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`author-country-${author.id}`}>Country *</Label>
                          <CountrySelect
                            value={author.country}
                            onValueChange={(value) => updateAuthor(author.id, "country", value)}
                          />
                        </div>
                      </div>

                      {/* Row 4: Category, Conditional Field */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`author-category-${author.id}`}>Category *</Label>
                          <Select
                            value={author.category}
                            onValueChange={(value) => updateAuthor(author.id, "category", value as AuthorCategory)}
                          >
                            <SelectTrigger id={`author-category-${author.id}`}>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="student">Student</SelectItem>
                              <SelectItem value="professional">Professional</SelectItem>
                              <SelectItem value="researcher">Researcher</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {author.category === "student" && (
                          <div className="space-y-2">
                            <Label htmlFor={`author-department-${author.id}`}>Department *</Label>
                            <Input
                              id={`author-department-${author.id}`}
                              value={author.department}
                              onChange={(e) => updateAuthor(author.id, "department", e.target.value)}
                              placeholder="Computer Science"
                            />
                          </div>
                        )}
                        {author.category === "professional" && (
                          <div className="space-y-2">
                            <Label htmlFor={`author-designation-${author.id}`}>Designation *</Label>
                            <Input
                              id={`author-designation-${author.id}`}
                              value={author.designation}
                              onChange={(e) => updateAuthor(author.id, "designation", e.target.value)}
                              placeholder="Senior Software Engineer"
                            />
                          </div>
                        )}
                      </div>

                      {/* Row 5: ORCID, Scopus ID */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`author-orcid-${author.id}`}>ORCID ID</Label>
                          <Input
                            id={`author-orcid-${author.id}`}
                            value={author.orcid}
                            onChange={(e) => updateAuthor(author.id, "orcid", e.target.value)}
                            placeholder="0000-0000-0000-0000"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`author-scopus-${author.id}`}>Scopus ID</Label>
                          <Input
                            id={`author-scopus-${author.id}`}
                            value={author.scopusId}
                            onChange={(e) => updateAuthor(author.id, "scopusId", e.target.value)}
                            placeholder="57123456789"
                          />
                        </div>
                      </div>

                      {/* Row 6: Checkboxes */}
                      <div className="flex flex-wrap items-center gap-6">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`primary-${author.id}`}
                            checked={author.isPrimary}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setAuthors(authors.map(a => ({
                                  ...a,
                                  isPrimary: a.id === author.id
                                })))
                              }
                            }}
                          />
                          <Label htmlFor={`primary-${author.id}`} className="text-sm font-normal cursor-pointer">
                            Primary Author
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`corresponding-${author.id}`}
                            checked={author.isCorresponding}
                            onCheckedChange={(checked) => updateAuthor(author.id, "isCorresponding", checked as boolean)}
                          />
                          <Label htmlFor={`corresponding-${author.id}`} className="text-sm font-normal cursor-pointer">
                            Corresponding Author
                          </Label>
                        </div>
</div>
                  </div>
                )
              })()}
              </div>
            </div>
            
            {/* Save to profile option - only show for primary author */}
            {selectedAuthorIndex === 0 && profileLoaded && (
              <div className="mt-6 p-4 bg-muted/50 rounded-lg border">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="save-to-profile"
                    checked={saveToProfile}
                    onCheckedChange={(checked) => setSaveToProfile(checked as boolean)}
                  />
                  <div className="flex-1">
                    <Label htmlFor="save-to-profile" className="text-sm font-medium cursor-pointer">
                      Save as my default author profile
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {hasExistingProfile 
                        ? "Update your saved profile with these details for future submissions"
                        : "Save these details to auto-fill in future submissions"
                      }
                    </p>
                  </div>
                  {hasExistingProfile && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Profile loaded
                    </span>
                  )}
                </div>
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row justify-between gap-4">
              <Button variant="outline" onClick={() => goToStep(3)} className="bg-transparent">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </Button>
              <Button 
                onClick={async () => {
                  // Save profile if checkbox is checked
                  if (saveToProfile) {
                    await saveAuthorProfile()
                  }
                  goToStep(5)
                }} 
                disabled={!canProceedStep4}
              >
                Next
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
  </Button>
  </div>
  {/* Validation Summary for Step 4 */}
  {!canProceedStep4 && (
    <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
      <p className="text-sm font-medium text-destructive mb-2">Please complete all required fields for each author:</p>
      <div className="space-y-2">
        {authors.map((author, index) => {
          const errors = getAuthorErrors(author)
          if (errors.length === 0) return null
          return (
            <div key={author.id} className="text-sm">
              <span className="font-medium text-destructive">{author.firstName || `Author ${index + 1}`}:</span>
              <span className="text-destructive/80 ml-1">{errors.join(", ")}</span>
            </div>
          )
        })}
      </div>
    </div>
  )}
  </CardContent>
  </Card>
  )}
  
  {step === 5 && (
  <Card>
  <CardHeader>
  <CardTitle>Review & Submit</CardTitle>
            <CardDescription>Review your submission before submitting</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Hide review sections after successful submission */}
            {!isSubmitted && (
            <div className="space-y-4">
              {/* Submission Type & Conference */}
              <div className="p-4 bg-muted rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm uppercase text-muted-foreground">Submission Details</h3>
                  <Button variant="ghost" size="sm" onClick={() => goToStep(1)} className="text-xs h-7 bg-transparent text-primary hover:text-primary">
                    Edit
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Submission Type</p>
                    <p className="font-medium">{submissionType === "abstract" ? "Abstract Only" : "Full Paper"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Conference</p>
                    <p className="font-medium">{selectedConference?.name || selectedConference?.acronym}</p>
                  </div>
                  {selectedConference?.tracks && formData.trackId && (
                  <div>
                    <p className="text-sm text-muted-foreground">Track</p>
                    <p className="font-medium">
                      {selectedConference.tracks.find((t) => String(t.id) === formData.trackId)?.name}
                    </p>
                  </div>
                  )}
                  {formData.paperType && (
                    <div>
                      <p className="text-sm text-muted-foreground">Paper Type</p>
                      <p className="font-medium capitalize">{formData.paperType === "conference-publication" ? "Conference & Publication" : formData.paperType.replace("-", " ")}</p>
                    </div>
                  )}
                  {formData.participantMode && (
                    <div>
                      <p className="text-sm text-muted-foreground">Participant Mode</p>
                      <p className="font-medium capitalize">{formData.participantMode}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Paper Details */}
              <div className="p-4 bg-muted rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm uppercase text-muted-foreground">Paper Details</h3>
                  <Button variant="ghost" size="sm" onClick={() => goToStep(3)} className="text-xs h-7 bg-transparent text-primary hover:text-primary">
                    Edit
                  </Button>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Title</p>
                  <p className="font-medium">{formData.title}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Abstract</p>
                  <p className="text-sm line-clamp-3">{formData.abstract}</p>
                </div>
                {formData.keywords && (
                  <div>
                    <p className="text-sm text-muted-foreground">Keywords</p>
                    <p className="text-sm">{formData.keywords}</p>
                  </div>
                )}
              </div>

              {/* SDG Alignment */}
              {detectedSdgs.length > 0 && (
                <div className="p-4 bg-muted rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm uppercase text-muted-foreground">SDG Alignment</h3>
                      <span className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded">AI</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => goToStep(3)} className="text-xs h-7 bg-transparent text-primary hover:text-primary">
                      Edit
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detectedSdgs.map((sdg) => (
                      <div
                        key={sdg.id}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-full text-white text-sm"
                        style={{ backgroundColor: sdg.color }}
                      >
                        <span className="font-semibold">{sdg.id}</span>
                        <span className="hidden sm:inline">{sdg.name}</span>
                        {primarySdgId === sdg.id && (
                          <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded">Primary</span>
                        )}
                        <span className="text-xs opacity-80">{Math.round(sdg.confidence * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Authors */}
              <div className="p-4 bg-muted rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm uppercase text-muted-foreground">Authors ({authors.filter((a) => a.firstName).length})</h3>
                  <Button variant="ghost" size="sm" onClick={() => goToStep(4)} className="text-xs h-7 bg-transparent text-primary hover:text-primary">
                    Edit
                  </Button>
                </div>
                <div className="space-y-4">
                  {authors
                    .filter((a) => a.firstName)
                    .map((author, index) => (
                      <div key={author.id} className="text-sm border-b border-border/50 pb-3 last:border-0 last:pb-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{[author.salutation, author.firstName, author.lastName].filter(Boolean).join(" ")}</span>
                          {author.isPrimary && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                              Primary
                            </span>
                          )}
                          {author.isCorresponding && (
                            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                              Corresponding
                            </span>
                          )}
                          {author.category && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded capitalize">
                              {author.category}
                            </span>
                          )}
                        </div>
                        <p className="text-muted-foreground">{author.email}</p>
                        {author.mobile && (
                          <p className="text-muted-foreground">
                            Mobile: {author.mobileCountryCode} {author.mobile}
                            {author.whatsapp && ` | WhatsApp: ${author.whatsappCountryCode} ${author.whatsapp}`}
                          </p>
                        )}
                        {author.affiliation && <p className="text-muted-foreground">{author.affiliation}</p>}
                        {author.country && <p className="text-muted-foreground">{author.country}</p>}
                        {(author.department || author.designation) && (
                          <p className="text-muted-foreground">
                            {author.department && `Department: ${author.department}`}
                            {author.department && author.designation && " | "}
                            {author.designation && `Designation: ${author.designation}`}
                          </p>
                        )}
                        {(author.orcid || author.scopusId) && (
                          <p className="text-muted-foreground text-xs">
                            {author.orcid && `ORCID: ${author.orcid}`}
                            {author.orcid && author.scopusId && " | "}
                            {author.scopusId && `Scopus: ${author.scopusId}`}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
              </div>

              {/* Files */}
              <div className="p-4 bg-muted rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm uppercase text-muted-foreground">Files</h3>
                  <Button variant="ghost" size="sm" onClick={() => goToStep(2)} className="text-xs h-7 bg-transparent text-primary hover:text-primary">
                    Edit
                  </Button>
                </div>
                        {(files.manuscript || (files as any).manuscriptUrl) ? (
                          <p className="text-sm">
                            <span className="font-medium">Manuscript:</span> {files.manuscript?.name || (files as any).manuscriptName}
                          </p>
                        ) : (
                          <p className="text-sm text-muted-foreground">No manuscript uploaded</p>
                        )}
                {files.supplementary && files.supplementary.length > 0 && (
                  <div>
                    <p className="text-sm font-medium">Supplementary Files:</p>
                    <ul className="text-sm text-muted-foreground">
                      {files.supplementary.map((file, index) => (
                        <li key={index}>{file.name}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Services */}
              {selectedServices.length > 0 && (
                <div className="p-4 bg-muted rounded-lg space-y-3">
                  <h3 className="font-semibold text-sm uppercase text-muted-foreground">Selected Services</h3>
                  <ul className="space-y-1">
                    {selectedServices.map((serviceId) => {
                      const service = availableServices.find((s) => s.id === serviceId)
                      return service ? (
                        <li key={serviceId} className="text-sm flex items-center gap-2">
                          <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          {service.name}
                        </li>
                      ) : null
                    })}
                  </ul>
                  <p className="text-xs text-muted-foreground">Pricing details will be shared after submission</p>
                </div>
              )}
            </div>
            )}

            {/* Show either Terms & Submit OR Success & Services based on submission state */}
            {!isSubmitted ? (
              <>
                {/* Terms & Conditions */}
                <div className="p-4 border rounded-lg bg-background space-y-3">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="terms"
                      checked={termsAccepted}
                      onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                      className="mt-1"
                    />
                    <label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                      I confirm that this submission is my original work and has not been published elsewhere. 
                      I agree to the conference submission guidelines and understand that the submission will be 
                      subject to peer review. I accept the{" "}
                      <a href="/terms" className="text-primary hover:underline" target="_blank">
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a href="/privacy" className="text-primary hover:underline" target="_blank">
                        Privacy Policy
                      </a>.
                    </label>
                  </div>
                  {!termsAccepted && (
                    <p className="text-xs text-amber-600">Please accept the terms before submitting.</p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row justify-between gap-4">
                  <Button variant="outline" onClick={() => goToStep(4)} className="bg-transparent">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </Button>
                  <Button 
                    onClick={handleSubmit} 
                    disabled={!termsAccepted || isSubmitting || !hasEnoughKeywords || !(files.manuscript || files.manuscriptUrl)}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : "Submit Paper"}
                  </Button>
                  {!hasEnoughKeywords && (
                    <p className="text-sm text-destructive">Please add at least 3 keywords in Paper Details</p>
                  )}
                  {!(files.manuscript || files.manuscriptUrl) && (
                    <p className="text-sm text-destructive">Please upload a manuscript file</p>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Success Message */}
                <div className="p-6 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-green-100 rounded-full">
                      <CheckCircle2 className="h-8 w-8 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-green-800">Paper Submitted Successfully!</h3>
                      <p className="text-green-700 mt-1">Your submission is now under review. You will be notified of any updates.</p>
                    </div>
                  </div>
                </div>

                {/* Inline Additional Services */}
                <div className="border rounded-lg p-6 space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg">Additional Services (Optional)</h3>
                    <p className="text-sm text-muted-foreground">Would you like to enhance your submission with any optional services?</p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {availableServices.map((service) => (
                      <div
                        key={service.id}
                        onClick={() => toggleService(service.id)}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                          selectedServices.includes(service.id)
                            ? "border-primary bg-primary/5"
                            : "border-muted hover:border-muted-foreground/50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                              selectedServices.includes(service.id) ? "border-primary bg-primary" : "border-muted-foreground"
                            }`}
                          >
                            {selectedServices.includes(service.id) && (
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{service.name}</p>
                            <p className="text-sm text-muted-foreground mt-0.5">{service.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {selectedServices.length > 0 && (
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm font-medium">Selected Services: {selectedServices.length}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Our team will contact you with pricing details
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row justify-between gap-4">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      toast.info("You can add services later from your submissions page.")
                      router.push("/submissions")
                    }} 
                    className="bg-transparent"
                  >
                    Skip & View Submissions
                  </Button>
                  <Button 
                    onClick={async () => {
                      if (submissionId && selectedServices.length > 0) {
                        try {
                          await fetch(`/api/submissions/${submissionId}/services`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ services: selectedServices }),
                          })
                          toast.success("Services added successfully!")
                        } catch (error) {
                          console.error("Failed to save services:", error)
                        }
                      }
                      router.push("/submissions")
                    }}
                  >
                    {selectedServices.length > 0 ? "Save Services & Continue" : "Go to My Submissions"}
                    <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default function NewSubmissionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      }
    >
      <NewSubmissionContent />
    </Suspense>
  )
}

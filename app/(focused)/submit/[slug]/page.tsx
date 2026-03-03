"use client"

import { useState, useEffect, useRef, useCallback, Suspense } from "react"
import { useRouter, useParams, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle2,
  Calendar,
  MapPin,
  ArrowLeft,
  ArrowRight,
  User,
  Globe,
  AlertCircle,
  Plus,
  Trash2,
  Check,
  Info,
  ExternalLink,
} from "lucide-react"
import { toast } from "sonner"
import { CountrySelect } from "@/components/ui/country-select"
import { Logo } from "@/components/ui/logo"
import useSWR from "swr"
import { RegistrationWizard } from "@/components/registration"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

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
  department: string
  designation: string
  isPrimary: boolean
  isCorresponding: boolean
}

type DetectedSdg = {
  id: number
  name: string
  matchPercentage: number
  isPrimary?: boolean
}

type SuggestedTrack = {
  trackId: string
  trackName: string
  confidence: number
  reason?: string
}

const ADDITIONAL_SERVICES = [
  { id: "manuscript-editing", name: "Manuscript Editing", description: "Professional editing to improve clarity and language" },
  { id: "plagiarism-check", name: "Plagiarism Check + Detailed Report", description: "Comprehensive plagiarism analysis with detailed report" },
  { id: "journal-scope", name: "Journal Scope Matching", description: "Find the best journals for your research" },
  { id: "proofreading", name: "Proofreading + Formatting", description: "Final proofreading and formatting as per guidelines" },
  { id: "peer-review", name: "Pre-submission Peer Review Feedback", description: "Expert feedback before submission" },
  { id: "submission-assistance", name: "Journal Submission Assistance", description: "Help with the submission process" },
  { id: "publication-pathway", name: "Publication Pathway - Scopus/WoS", description: "Guidance for Scopus/Web of Science indexing" },
]

const STEP_LABELS = ["Upload", "Paper Details", "Authors", "Review", "Services", "Submissions"]

function createEmptyAuthor(id: string, isPrimary: boolean = false): Author {
  return {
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
  }
}

function FocusedSubmitContent() {
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = params.slug as string
  const typeParam = searchParams.get("type") || "abstract"

  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submittedPaperId, setSubmittedPaperId] = useState<string | null>(null)
  const [submissionType, setSubmissionType] = useState<"abstract" | "full-paper">(
    typeParam === "full-paper" ? "full-paper" : "abstract"
  )
  const [authors, setAuthors] = useState<Author[]>([createEmptyAuthor("1", true)])
  const [selectedAuthorIndex, setSelectedAuthorIndex] = useState(0)
  const [files, setFiles] = useState<{
    manuscript?: File
    manuscriptUrl?: string
    manuscriptName?: string
    manuscriptSize?: number
  }>({})
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [formData, setFormData] = useState({
    trackId: "",
    title: "",
    abstract: "",
    keywords: "",
    paperType: "" as "conference" | "conference-publication" | "",
    participantMode: "" as "physical" | "virtual" | "",
  })

  // Extraction state
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionComplete, setExtractionComplete] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  // SDG Detection state
  const [isDetectingSdg, setIsDetectingSdg] = useState(false)
  const [detectedSdgs, setDetectedSdgs] = useState<DetectedSdg[]>([])
  const [primarySdgId, setPrimarySdgId] = useState<number | null>(null)
  const [sdgDetectionComplete, setSdgDetectionComplete] = useState(false)
  const [sdgExplanation, setSdgExplanation] = useState("")

  // Track suggestion state
  const [isSuggestingTrack, setIsSuggestingTrack] = useState(false)
  const [suggestedTracks, setSuggestedTracks] = useState<SuggestedTrack[]>([])
  const [trackSuggestionComplete, setTrackSuggestionComplete] = useState(false)

  // Additional services state
  const [selectedServices, setSelectedServices] = useState<string[]>([])

  // Submissions dashboard state
  const [submissions, setSubmissions] = useState<Array<{
    id: string
    paperId: string
    title: string
    track: string
    status: string
    submittedAt: string
  }>>([])

  // Fetch conference by slug (skip for registration - wizard handles its own fetch)
  const { data: confData, isLoading: isLoadingConf } = useSWR(
    typeParam !== "registration" ? `/api/conferences/by-slug/${slug}` : null,
    fetcher
  )
  const conference = confData?.conference

  // Load author profile
  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/author/profile")
        if (res.ok) {
          const data = await res.json()
          if (data.profile) {
            const p = data.profile
            setAuthors((prev) => {
              const updated = [...prev]
              updated[0] = {
                ...updated[0],
                salutation: p.salutation || "",
                firstName: p.firstName || "",
                lastName: p.lastName || "",
                email: p.email || "",
                affiliation: p.affiliation || "",
                country: p.country || "",
                mobile: p.mobile || "",
                mobileCountryCode: p.mobileCountryCode || "+91",
                whatsapp: p.whatsapp || "",
                whatsappCountryCode: p.whatsappCountryCode || "+91",
                orcid: p.orcid || "",
                scopusId: p.scopusId || "",
                category: p.category || "researcher",
                department: p.department || "",
                designation: p.designation || "",
              }
              return updated
            })
          }
        }
      } catch {
        // Silent fail
      }
    }
    loadProfile()
  }, [])

  const fileInputRef = useRef<HTMLInputElement>(null)

  // SDG Detection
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
      if (!response.ok) throw new Error("SDG detection failed")
      const data = await response.json()
      if (data.success && data.data) {
        setDetectedSdgs(data.data.matchedSdgs || [])
        setPrimarySdgId(data.data.primarySdgId)
        setSdgExplanation(data.data.explanation || "")
        setSdgDetectionComplete(true)
      }
    } catch (error) {
      console.error("SDG detection error:", error)
    } finally {
      setIsDetectingSdg(false)
    }
  }, [])

  // Track Suggestion
  const suggestTrack = useCallback(async (title: string, abstract: string, keywords: string) => {
    if (!conference?.tracks || conference.tracks.length === 0) return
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
          tracks: conference.tracks.map((t: { id: string; name: string }) => ({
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
      console.error("Track suggestion error:", error)
    } finally {
      setIsSuggestingTrack(false)
    }
  }, [conference])

  // File upload + GROBID extraction
  const handleFileUploadAndExtract = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB")
      return
    }

    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]
    const allowedExtensions = [".pdf", ".doc", ".docx"]
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf("."))

    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
      toast.error("Only PDF, DOC, DOCX files are accepted")
      return
    }

    setIsUploading(true)
    setIsExtracting(false)
    setExtractionComplete(false)

    try {
      // Step 1: Upload to blob storage
      const uploadFormData = new FormData()
      uploadFormData.append("file", file)
      const uploadRes = await fetch("/api/submissions/upload", {
        method: "POST",
        body: uploadFormData,
        credentials: "include",
      })

      if (!uploadRes.ok) {
        const errorData = await uploadRes.json().catch(() => ({ error: "Upload failed" }))
        if (uploadRes.status === 401) {
          throw new Error("Please log in. Your session may have expired.")
        }
        throw new Error(errorData.error || "Failed to upload file")
      }

      const uploadData = await uploadRes.json()
      const { url: fileUrl } = uploadData

      setFiles({
        manuscript: file,
        manuscriptUrl: fileUrl,
        manuscriptName: file.name,
        manuscriptSize: file.size,
      })
      setIsUploading(false)
      toast.success("File uploaded successfully")

      // Step 2: GROBID extraction
      setIsExtracting(true)
      const extractRes = await fetch("/api/submissions/extract-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileUrl, filename: file.name }),
        credentials: "include",
      })

      if (!extractRes.ok) {
        const error = await extractRes.json().catch(() => ({ error: "Extraction failed" }))
        if (extractRes.status === 401) {
          throw new Error("Please log in. Your session may have expired.")
        }
        throw new Error(error.error || "Failed to extract paper details")
      }

      const response = await extractRes.json()
      const extracted = response.data

      if (!extracted) {
        throw new Error("No data returned from extraction")
      }

      // Update form with extracted data
      const extractedTitle = extracted.title || ""
      const extractedAbstract = extracted.abstract || ""
      const extractedKeywords = extracted.keywords?.join(", ") || ""

      setFormData((prev) => ({
        ...prev,
        title: extractedTitle || prev.title,
        abstract: extractedAbstract || prev.abstract,
        keywords: extractedKeywords || prev.keywords,
      }))

      // Trigger SDG detection and track suggestion in parallel
      if (extractedTitle || extractedAbstract) {
        detectSdgAlignment(extractedTitle, extractedAbstract, extractedKeywords)
        suggestTrack(extractedTitle, extractedAbstract, extractedKeywords)
      }

      // Update authors if extracted
      if (extracted.authors && extracted.authors.length > 0) {
        const extractedAuthors = extracted.authors.map(
          (a: { firstName?: string; lastName?: string; email?: string; affiliation?: string; country?: string }, idx: number): Author => ({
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
          })
        )
        if (extractedAuthors.length > 0) {
          setAuthors(extractedAuthors)
        }
      }

      setExtractionComplete(true)
      toast.success("Paper details extracted successfully!", {
        description: "Please review the extracted information.",
      })
      // Auto-advance to Step 2 (Paper Details)
      setStep(2)
    } catch (error) {
      console.error("Extraction error:", error)
      toast.error(error instanceof Error ? error.message : "Could not extract paper details", {
        description: "You can still enter the details manually.",
      })
      // Even on extraction failure, allow manual entry by going to step 2
      if (files.manuscriptUrl || isUploading === false) {
        setStep(2)
      }
    } finally {
      setIsUploading(false)
      setIsExtracting(false)
    }
  }

  const addAuthor = () => {
    setAuthors([...authors, createEmptyAuthor(Date.now().toString(), false)])
    setSelectedAuthorIndex(authors.length)
  }

  const removeAuthor = (id: string) => {
    if (authors.length > 1) {
      const newAuthors = authors.filter((a) => a.id !== id)
      setAuthors(newAuthors)
      setSelectedAuthorIndex(Math.min(selectedAuthorIndex, newAuthors.length - 1))
    }
  }

  const updateAuthor = (id: string, field: keyof Author, value: string | boolean) => {
    setAuthors(
      authors.map((a) => {
        if (a.id === id) {
          if (field === "isCorresponding" && value === true) {
            return { ...a, isCorresponding: true }
          }
          return { ...a, [field]: value }
        }
        if (field === "isCorresponding" && value === true) {
          return { ...a, isCorresponding: false }
        }
        return a
      })
    )
  }

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (!files.manuscriptUrl) {
        toast.error("Please upload your manuscript")
        return false
      }
      return true
    }
    if (currentStep === 2) {
      const missing: string[] = []
      if (!formData.title.trim()) missing.push("Paper Title")
      if (!formData.abstract.trim()) missing.push("Abstract")
      if (!formData.trackId) missing.push("Conference Track")
      if (!formData.paperType) missing.push("Paper Type")
      if (!formData.participantMode) missing.push("Participant Mode")
      if (missing.length > 0) {
        toast.error(`Please fill in the following required fields: ${missing.join(", ")}`)
        return false
      }
      const keywordCount = formData.keywords.split(",").map((k) => k.trim()).filter(Boolean).length
      if (keywordCount < 3) {
        toast.error("Please enter at least 3 keywords separated by commas")
        return false
      }
      return true
    }
    if (currentStep === 3) {
      const primary = authors[0]
      const missing: string[] = []
      if (!primary.firstName) missing.push("First Name")
      if (!primary.email) missing.push("Email")
      if (!primary.mobile) missing.push("Mobile Number")
      if (!primary.affiliation) missing.push("Affiliation")
      if (!primary.country) missing.push("Country")
      if (missing.length > 0) {
        toast.error(`Please complete all required fields for the primary author: ${missing.join(", ")}`)
        return false
      }
      return true
    }
    return true
  }

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(step + 1)
    }
  }

  const handleBack = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleSubmit = async () => {
    if (!termsAccepted) {
      toast.error("Please accept the terms and conditions")
      return
    }
    if (!conference) return

    setIsSubmitting(true)
    try {
      const keywordsArray = formData.keywords.split(",").map((k) => k.trim()).filter(Boolean)
      const primaryAuthor = authors.find((a) => a.isPrimary) || authors[0]
      const coAuthorsList = authors.filter((a) => !a.isPrimary)
      const mapAuthor = (a: Author) => ({
        salutation: a.salutation,
        firstName: a.firstName,
        lastName: a.lastName,
        email: a.email,
        affiliation: a.affiliation,
        country: a.country,
        mobile: a.mobile,
        mobileCountryCode: a.mobileCountryCode,
        whatsapp: a.whatsapp,
        whatsappCountryCode: a.whatsappCountryCode,
        orcid: a.orcid,
        scopusId: a.scopusId,
        category: a.category,
        department: a.department,
        designation: a.designation,
        isPrimary: a.isPrimary,
        isCorresponding: a.isCorresponding,
      })

      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conferenceId: conference.id,
          trackId: formData.trackId,
          type: formData.paperType || "conference",
          title: formData.title,
          abstract: formData.abstract,
          keywords: keywordsArray,
          submissionType,
          participantMode: formData.participantMode || "physical",
          primaryAuthor: mapAuthor(primaryAuthor),
          coAuthors: coAuthorsList.map(mapAuthor),
          allAuthors: authors.map(mapAuthor),
          files: [
            {
              fileType: "manuscript",
              fileUrl: files.manuscriptUrl,
              fileName: files.manuscriptName || files.manuscript?.name,
            },
          ],
          sdgs: detectedSdgs.length > 0
            ? detectedSdgs.map((s) => ({ id: s.id, name: s.name, matchPercentage: s.matchPercentage, isPrimary: s.id === primarySdgId }))
            : undefined,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Submission failed")
      }

      const result = await res.json()
      setIsSubmitted(true)
      setSubmittedPaperId(result.paperId || result.id || null)

      // Add to local submissions list
      const trackName = (conference.tracks || []).find((t: { id: string; name: string }) => t.id === formData.trackId)?.name || "-"
      setSubmissions((prev) => [
        ...prev,
        {
          id: result.id || Date.now().toString(),
          paperId: result.paperId || `PAPER-${Date.now()}`,
          title: formData.title,
          track: trackName,
          status: "Under Review",
          submittedAt: new Date().toISOString(),
        },
      ])

      // Move to step 5 (Services)
      setStep(5)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Submission failed")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSaveServices = async () => {
    if (selectedServices.length > 0) {
      try {
        await fetch("/api/submissions/services", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionId: submittedPaperId,
            services: selectedServices,
          }),
        })
        toast.success("Services saved! Our team will contact you with pricing details.")
      } catch {
        // Non-blocking
      }
    }
    setStep(6)
  }

  const handleSubmitAnother = () => {
    // Reset all form state
    setStep(1)
    setIsSubmitted(false)
    setSubmittedPaperId(null)
    setSubmissionType("abstract")
    setFiles({})
    setFormData({ trackId: "", title: "", abstract: "", keywords: "", paperType: "", participantMode: "" })
    setAuthors([createEmptyAuthor("1", true)])
    setSelectedAuthorIndex(0)
    setTermsAccepted(false)
    setExtractionComplete(false)
    setDetectedSdgs([])
    setPrimarySdgId(null)
    setSdgDetectionComplete(false)
    setSdgExplanation("")
    setSuggestedTracks([])
    setTrackSuggestionComplete(false)
    setSelectedServices([])
  }

  // Render registration wizard for type=registration
  // Wizard handles its own loading/error states
  if (typeParam === "registration") {
    return <RegistrationWizard slug={slug as string} />
  }

  // Loading state
  if (isLoadingConf) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Conference not found
  if (!conference) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center space-y-4">
            <h2 className="text-xl font-semibold">Conference Not Found</h2>
            <p className="text-muted-foreground">
              The conference &quot;{slug}&quot; could not be found or submissions are not currently open.
            </p>
            <Button onClick={() => router.push("/dashboard")}>Go to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const tracks = conference.tracks || []

  // SDG color helper
  const getSdgColor = (id: number) => {
    const colors: Record<number, string> = {
      1: "bg-red-600", 2: "bg-amber-600", 3: "bg-green-600", 4: "bg-red-700",
      5: "bg-orange-500", 6: "bg-sky-500", 7: "bg-yellow-500", 8: "bg-rose-700",
      9: "bg-orange-600", 10: "bg-pink-600", 11: "bg-amber-500", 12: "bg-yellow-700",
      13: "bg-green-700", 14: "bg-blue-600", 15: "bg-lime-600", 16: "bg-blue-800",
      17: "bg-blue-900",
    }
    return colors[id] || "bg-gray-600"
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Minimal header */}
      <header className="bg-background border-b sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-xs">
              {conference.shortName || conference.conferenceCode || conference.slug}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/dashboard")}
              className="text-xs text-muted-foreground"
            >
              Exit
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Conference banner */}
        <Card className="mb-8 overflow-hidden">
          <CardContent className="p-6">
            <div className="flex flex-col gap-3">
              <div>
                <h1 className="text-xl font-bold text-foreground text-balance">{conference.name}</h1>
                {conference.shortDescription && (
                  <p className="text-sm text-muted-foreground mt-1">{conference.shortDescription}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                {conference.startDate && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {new Date(conference.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    {conference.endDate && ` - ${new Date(conference.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`}
                  </span>
                )}
                {(conference.city || conference.country) && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {[conference.city, conference.country].filter(Boolean).join(", ")}
                  </span>
                )}
                {conference.websiteUrl && (
                  <a href={conference.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
                    <Globe className="h-4 w-4" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </CardContent>
        </Card>



        {/* ========== STEP 1: Select Type + Upload ========== */}
        {step === 1 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Select Conference & Upload</CardTitle>
                <CardDescription>Choose your submission type and upload your paper</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Submission Type */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Submission Type</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setSubmissionType("abstract")}
                      className={`p-4 rounded-lg border-2 text-left transition-colors ${
                        submissionType === "abstract"
                          ? "border-foreground bg-muted"
                          : "border-border hover:border-muted-foreground/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${submissionType === "abstract" ? "border-foreground" : "border-muted-foreground"}`}>
                          {submissionType === "abstract" && <div className="w-2 h-2 rounded-full bg-foreground" />}
                        </div>
                        <span className="font-semibold text-sm">Abstract Only</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 ml-6">Submit abstract for initial review</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubmissionType("full-paper")}
                      className={`p-4 rounded-lg border-2 text-left transition-colors ${
                        submissionType === "full-paper"
                          ? "border-foreground bg-muted"
                          : "border-border hover:border-muted-foreground/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${submissionType === "full-paper" ? "border-foreground" : "border-muted-foreground"}`}>
                          {submissionType === "full-paper" && <div className="w-2 h-2 rounded-full bg-foreground" />}
                        </div>
                        <span className="font-semibold text-sm">Full Paper</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 ml-6">Submit complete manuscript</p>
                    </button>
                  </div>
                </div>

                <hr />

                {/* Upload Manuscript */}
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm font-medium">Upload Manuscript</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Upload your paper to auto-extract details</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Abstract Document *</Label>
                    <div
                      className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors ${
                        isUploading || isExtracting ? "pointer-events-none opacity-70" : ""
                      }`}
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
                      onDrop={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        const file = e.dataTransfer.files?.[0]
                        if (file) handleFileUploadAndExtract(file)
                      }}
                    >
                      {isUploading ? (
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-10 w-10 animate-spin text-primary" />
                          <p className="font-medium text-sm">Uploading file...</p>
                        </div>
                      ) : isExtracting ? (
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-10 w-10 animate-spin text-primary" />
                          <p className="font-medium text-sm">Extracting paper details...</p>
                          <p className="text-xs text-muted-foreground">This may take a moment</p>
                        </div>
                      ) : files.manuscriptUrl ? (
                        <div className="flex flex-col items-center gap-3">
                          <FileText className="h-10 w-10 text-primary" />
                          <div>
                            <p className="font-medium text-sm">{files.manuscriptName}</p>
                            <p className="text-xs text-muted-foreground">
                              {((files.manuscriptSize || 0) / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                          {extractionComplete && (
                            <Badge variant="default" className="bg-green-600 text-white">
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Extracted
                            </Badge>
                          )}
                          <Button type="button" variant="outline" size="sm">
                            Replace File
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3">
                          <Upload className="h-10 w-10 text-muted-foreground" />
                          <div>
                            <p className="font-medium text-sm">Click to upload or drag and drop</p>
                            <p className="text-xs text-muted-foreground">PDF, DOC, DOCX (Max 10MB)</p>
                          </div>
                          <p className="text-xs text-amber-600 font-medium">Paper details will be auto-extracted</p>
                        </div>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleFileUploadAndExtract(file)
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ========== STEP 2: Paper Details (auto-extracted) ========== */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Paper Details</CardTitle>
              <CardDescription>Review and edit the extracted information below</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {extractionComplete && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm">
                  <Info className="h-4 w-4 text-amber-600 shrink-0" />
                  <span className="text-amber-800">Paper metadata and author details are auto-extracted. Please verify and update if needed.</span>
                </div>
              )}

              <div className="space-y-2">
                <Label>Paper Title *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter the title of your paper"
                />
              </div>

              <div className="space-y-2">
                <Label>Abstract *</Label>
                <Textarea
                  value={formData.abstract}
                  onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                  placeholder="Enter your paper abstract (max 300 words)"
                  rows={8}
                />
                <p className="text-xs text-muted-foreground">
                  {formData.abstract.split(/\s+/).filter(Boolean).length} / 300 words
                </p>
              </div>

              <div className="space-y-2">
                <Label>Keywords *</Label>
                <Input
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="e.g., machine learning, NLP, deep learning"
                />
                <p className="text-xs text-muted-foreground">
                  Separate keywords with commas (minimum 3 required){" "}
                  <span className="text-green-600">
                    ({formData.keywords.split(",").map((k) => k.trim()).filter(Boolean).length}/3)
                  </span>
                </p>
              </div>

              {/* SDG Detection Section */}
              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">UN Sustainable Development Goals (SDGs)</span>
                    <Badge variant="outline" className="text-[10px] px-1.5">AI</Badge>
                  </div>
                  {sdgDetectionComplete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => detectSdgAlignment(formData.title, formData.abstract, formData.keywords)}
                      disabled={isDetectingSdg}
                      className="text-xs h-7"
                    >
                      Re-analyze
                    </Button>
                  )}
                </div>

                {sdgDetectionComplete && detectedSdgs.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {detectedSdgs.map((sdg) => (
                      <div
                        key={sdg.id}
                        className={`${getSdgColor(sdg.id)} text-white px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5`}
                      >
                        <span className="font-bold">{sdg.id}</span>
                        <span>{sdg.name}</span>
                        {sdg.id === primarySdgId && <Badge className="bg-white/20 text-white text-[9px] px-1">Primary</Badge>}
                        <span className="opacity-80">{sdg.matchPercentage}%</span>
                      </div>
                    ))}
                  </div>
                )}

                {isDetectingSdg && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing SDG alignment...</span>
                  </div>
                )}

                {sdgExplanation && sdgDetectionComplete && (
                  <p className="text-xs text-muted-foreground italic">{sdgExplanation}</p>
                )}

                {!isDetectingSdg && !sdgDetectionComplete && formData.title && formData.abstract && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => detectSdgAlignment(formData.title, formData.abstract, formData.keywords)}
                    className="text-xs"
                  >
                    Detect SDGs
                  </Button>
                )}

                {!formData.title && !formData.abstract && (
                  <p className="text-xs text-muted-foreground">Enter a title and abstract to detect SDG alignment.</p>
                )}
              </div>

              {/* Track Selection Section */}
              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Track Selection *</span>
                    <Badge variant="outline" className="text-[10px] px-1.5">AI</Badge>
                  </div>
                  {trackSuggestionComplete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => suggestTrack(formData.title, formData.abstract, formData.keywords)}
                      disabled={isSuggestingTrack}
                      className="text-xs h-7"
                    >
                      Re-analyze
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Select Track</Label>
                  <Select value={formData.trackId} onValueChange={(v) => setFormData({ ...formData, trackId: v })}>
                    <SelectTrigger className="w-full sm:w-[300px]">
                      <SelectValue placeholder="Select a track" />
                    </SelectTrigger>
                    <SelectContent>
                      {tracks.map((t: { id: string; name: string }) => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {isSuggestingTrack && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing best track...</span>
                  </div>
                )}

                {trackSuggestionComplete && suggestedTracks.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">AI Recommendations:</p>
                    <div className="flex flex-col gap-2">
                      {suggestedTracks.map((track) => {
                        const isCurrentTrack = formData.trackId === track.trackId
                        const confidenceColor = track.confidence >= 0.8 ? "text-green-600" : track.confidence >= 0.6 ? "text-yellow-600" : "text-muted-foreground"
                        return (
                          <button
                            key={track.trackId}
                            type="button"
                            className={`flex items-center justify-between p-2 rounded-md border text-left ${isCurrentTrack ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}
                            onClick={() => setFormData({ ...formData, trackId: track.trackId })}
                          >
                            <div className="flex items-center gap-2">
                              {isCurrentTrack && <Check className="h-4 w-4 text-primary" />}
                              <span className="text-sm font-medium">{track.trackName}</span>
                              <span className={`text-xs ${confidenceColor}`}>{Math.round(track.confidence * 100)}% match</span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {!isSuggestingTrack && !trackSuggestionComplete && formData.title && formData.abstract && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => suggestTrack(formData.title, formData.abstract, formData.keywords)}
                    className="text-xs"
                  >
                    Suggest Track
                  </Button>
                )}

                {!isSuggestingTrack && !trackSuggestionComplete && (!formData.title || !formData.abstract) && (
                  <p className="text-xs text-muted-foreground">No specific track recommendation. Please select based on your paper focus.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Paper Type *</Label>
                  <Select value={formData.paperType} onValueChange={(v) => setFormData({ ...formData, paperType: v as "conference" | "conference-publication" })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select paper type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="conference">Conference</SelectItem>
                      <SelectItem value="conference-publication">Conference & Publication</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Participant Mode *</Label>
                  <Select value={formData.participantMode} onValueChange={(v) => setFormData({ ...formData, participantMode: v as "physical" | "virtual" })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select participation mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="physical">Physical</SelectItem>
                      <SelectItem value="virtual">Virtual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ========== STEP 3: Authors ========== */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Authors</CardTitle>
              <CardDescription>Review the extracted authors and add any missing co-authors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Author tabs */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex flex-row sm:flex-col gap-2 sm:min-w-[160px]">
                  {authors.map((a, i) => (
                    <Button
                      key={a.id}
                      type="button"
                      variant={selectedAuthorIndex === i ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedAuthorIndex(i)}
                      className="justify-start text-left"
                    >
                      {a.firstName || `Author ${i + 1}`}
                      {a.lastName ? ` ${a.lastName}` : ""}
                    </Button>
                  ))}
                  <Button type="button" variant="ghost" size="sm" onClick={addAuthor} className="justify-start">
                    <Plus className="h-3 w-3 mr-1" /> Add Author
                  </Button>
                </div>

                {/* Author form */}
                {authors[selectedAuthorIndex] && (
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm">
                        {authors[selectedAuthorIndex].isPrimary ? "Primary Author" : `Co-Author ${selectedAuthorIndex + 1}`}
                      </h3>
                      {!authors[selectedAuthorIndex].isPrimary && authors.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => removeAuthor(authors[selectedAuthorIndex].id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Remove Author</span>
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Salutation</Label>
                        <Select
                          value={authors[selectedAuthorIndex].salutation}
                          onValueChange={(v) => updateAuthor(authors[selectedAuthorIndex].id, "salutation", v)}
                        >
                          <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Mr.">Mr.</SelectItem>
                            <SelectItem value="Ms.">Ms.</SelectItem>
                            <SelectItem value="Mrs.">Mrs.</SelectItem>
                            <SelectItem value="Dr.">Dr.</SelectItem>
                            <SelectItem value="Prof.">Prof.</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>First Name *</Label>
                        <Input value={authors[selectedAuthorIndex].firstName} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "firstName", e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label>Last Name</Label>
                        <Input value={authors[selectedAuthorIndex].lastName} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "lastName", e.target.value)} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Email *</Label>
                      <Input type="email" value={authors[selectedAuthorIndex].email} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "email", e.target.value)} placeholder="john.doe@university.edu" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Mobile Number *</Label>
                        <div className="flex gap-2">
                          <Select value={authors[selectedAuthorIndex].mobileCountryCode} onValueChange={(v) => updateAuthor(authors[selectedAuthorIndex].id, "mobileCountryCode", v)}>
                            <SelectTrigger className="w-[90px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="+91">+91</SelectItem>
                              <SelectItem value="+1">+1</SelectItem>
                              <SelectItem value="+44">+44</SelectItem>
                              <SelectItem value="+61">+61</SelectItem>
                              <SelectItem value="+65">+65</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input value={authors[selectedAuthorIndex].mobile} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "mobile", e.target.value)} placeholder="9876543210" className="flex-1" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>WhatsApp Number</Label>
                        <div className="flex gap-2">
                          <Select value={authors[selectedAuthorIndex].whatsappCountryCode} onValueChange={(v) => updateAuthor(authors[selectedAuthorIndex].id, "whatsappCountryCode", v)}>
                            <SelectTrigger className="w-[90px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="+91">+91</SelectItem>
                              <SelectItem value="+1">+1</SelectItem>
                              <SelectItem value="+44">+44</SelectItem>
                              <SelectItem value="+61">+61</SelectItem>
                              <SelectItem value="+65">+65</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input value={authors[selectedAuthorIndex].whatsapp} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "whatsapp", e.target.value)} placeholder="9876543210" className="flex-1" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Affiliation *</Label>
                        <Input value={authors[selectedAuthorIndex].affiliation} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "affiliation", e.target.value)} placeholder="Department, University" />
                      </div>
                      <div className="space-y-2">
                        <Label>Country *</Label>
                        <CountrySelect value={authors[selectedAuthorIndex].country} onValueChange={(v) => updateAuthor(authors[selectedAuthorIndex].id, "country", v)} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Category *</Label>
                      <Select value={authors[selectedAuthorIndex].category} onValueChange={(v) => updateAuthor(authors[selectedAuthorIndex].id, "category", v)}>
                        <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="student">Student</SelectItem>
                          <SelectItem value="professional">Professional</SelectItem>
                          <SelectItem value="researcher">Researcher</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>ORCID ID</Label>
                        <Input value={authors[selectedAuthorIndex].orcid} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "orcid", e.target.value)} placeholder="0000-0000-0000-0000" />
                      </div>
                      <div className="space-y-2">
                        <Label>Scopus ID</Label>
                        <Input value={authors[selectedAuthorIndex].scopusId} onChange={(e) => updateAuthor(authors[selectedAuthorIndex].id, "scopusId", e.target.value)} placeholder="57123456789" />
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`primary-${authors[selectedAuthorIndex].id}`}
                          checked={authors[selectedAuthorIndex].isPrimary}
                          disabled={authors[selectedAuthorIndex].isPrimary}
                        />
                        <label htmlFor={`primary-${authors[selectedAuthorIndex].id}`} className="text-sm">Primary Author</label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`corresponding-${authors[selectedAuthorIndex].id}`}
                          checked={authors[selectedAuthorIndex].isCorresponding}
                          onCheckedChange={(checked) => updateAuthor(authors[selectedAuthorIndex].id, "isCorresponding", checked === true)}
                        />
                        <label htmlFor={`corresponding-${authors[selectedAuthorIndex].id}`} className="text-sm">Corresponding Author</label>
                      </div>
                    </div>


                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ========== STEP 4: Review & Submit ========== */}
        {step === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Review & Submit</CardTitle>
              <CardDescription>Review your submission before submitting</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Submission Details */}
              <div className="bg-muted/40 border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Submission Details</h3>
                  <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => setStep(2)}>Edit</Button>
                </div>
                <div className="grid grid-cols-2 gap-y-2 text-sm">
                  <div><span className="text-muted-foreground">Submission Type</span></div>
                  <div className="font-medium capitalize">{submissionType.replace("-", " ")}</div>
                  <div><span className="text-muted-foreground">Conference</span></div>
                  <div className="font-medium">{conference.name}</div>
                  <div><span className="text-muted-foreground">Track</span></div>
                  <div className="font-medium">{tracks.find((t: { id: string; name: string }) => t.id === formData.trackId)?.name || "-"}</div>
                  <div><span className="text-muted-foreground">Paper Type</span></div>
                  <div className="font-medium capitalize">{formData.paperType === "conference-publication" ? "Conference & Publication" : formData.paperType || "-"}</div>
                  <div><span className="text-muted-foreground">Participant Mode</span></div>
                  <div className="font-medium capitalize">{formData.participantMode || "-"}</div>
                </div>
              </div>

              {/* Paper Details */}
              <div className="bg-muted/40 border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Paper Details</h3>
                  <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => setStep(2)}>Edit</Button>
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs">Title</span>
                    <p className="font-medium">{formData.title}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Abstract</span>
                    <p className="font-medium line-clamp-4">{formData.abstract}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Keywords</span>
                    <p className="font-medium">{formData.keywords || "-"}</p>
                  </div>
                </div>
              </div>

              {/* SDG Alignment */}
              {sdgDetectionComplete && detectedSdgs.length > 0 && (
                <div className="bg-muted/40 border rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">SDG Alignment</h3>
                      <Badge variant="outline" className="text-[10px] px-1.5">AI</Badge>
                    </div>
                    <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => setStep(2)}>Edit</Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detectedSdgs.map((sdg) => (
                      <div key={sdg.id} className={`${getSdgColor(sdg.id)} text-white px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5`}>
                        <span className="font-bold">{sdg.id}</span> {sdg.name}
                        {sdg.id === primarySdgId && <Badge className="bg-white/20 text-white text-[9px] px-1">Primary</Badge>}
                        <span className="opacity-80">{sdg.matchPercentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Authors */}
              <div className="bg-muted/40 border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Authors ({authors.length})</h3>
                  <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => setStep(3)}>Edit</Button>
                </div>
                <div className="space-y-2">
                  {authors.map((a) => (
                    <div key={a.id} className="text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{a.salutation} {a.firstName} {a.lastName}</span>
                        {a.isPrimary && <Badge variant="secondary" className="text-[10px] px-1">Primary</Badge>}
                        <span className="text-muted-foreground capitalize">{a.category}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">{a.email}</div>
                      {a.mobile && <div className="text-xs text-muted-foreground">Mobile: {a.mobileCountryCode} {a.mobile}</div>}
                      {a.affiliation && <div className="text-xs text-muted-foreground">{a.affiliation}</div>}
                      {a.country && <div className="text-xs text-muted-foreground">{a.country}</div>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Files */}
              <div className="bg-muted/40 border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Files</h3>
                  <Button type="button" variant="ghost" size="sm" className="text-xs h-7" onClick={() => setStep(1)}>Edit</Button>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Manuscript: {files.manuscriptName || "No file"}</span>
                </div>
              </div>

              {/* Terms */}
              <div className="flex items-start gap-2 p-4 border rounded-lg bg-muted/30">
                <Checkbox id="terms" checked={termsAccepted} onCheckedChange={(checked) => setTermsAccepted(checked === true)} />
                <label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                  I confirm that this submission is my original work and has not been published elsewhere. I agree to the
                  conference submission guidelines and understand that the submission will be subject to peer review. I accept
                  the Terms of Service and Privacy Policy.
                </label>
              </div>
              {!termsAccepted && (
                <p className="text-xs text-destructive">Please accept the terms before submitting.</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* ========== STEP 5: Success + Additional Services ========== */}
        {step === 5 && (
          <Card>
            <CardHeader>
              <CardTitle>Review & Submit</CardTitle>
              <CardDescription>Review your submission before submitting</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Success banner */}
              <div className="flex items-center gap-3 p-4 rounded-lg bg-green-50 border border-green-200">
                <CheckCircle2 className="h-6 w-6 text-green-600 shrink-0" />
                <div>
                  <h3 className="font-semibold text-green-800">Paper Submitted Successfully!</h3>
                  <p className="text-sm text-green-700">Your submission is now under review. You will be notified of any updates.</p>
                </div>
              </div>

              {/* Additional Services */}
              <div className="border rounded-lg p-6 space-y-4">
                <div>
                  <h3 className="font-semibold">Additional Services (Optional)</h3>
                  <p className="text-sm text-muted-foreground">Would you like to enhance your submission with any optional services?</p>
                </div>
                <div className="space-y-3">
                  {ADDITIONAL_SERVICES.map((service) => {
                    const isSelected = selectedServices.includes(service.id)
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => {
                          setSelectedServices((prev) =>
                            isSelected ? prev.filter((s) => s !== service.id) : [...prev, service.id]
                          )
                        }}
                        className={`w-full text-left p-4 rounded-lg border transition-colors ${
                          isSelected ? "border-foreground bg-muted" : "border-border hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox checked={isSelected} className="mt-0.5 pointer-events-none" />
                          <div>
                            <div className="font-medium text-sm">{service.name}</div>
                            <div className="text-xs text-muted-foreground">{service.description}</div>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {selectedServices.length > 0 && (
                  <div className="bg-muted/50 p-3 rounded-lg">
                    <p className="text-sm font-medium">Selected Services: {selectedServices.length}</p>
                    <p className="text-xs text-muted-foreground">Our team will contact you with pricing details</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ========== STEP 6: Temporary Submissions Dashboard ========== */}
        {step === 6 && (
          <Card>
            <CardHeader>
              <CardTitle>My Submissions</CardTitle>
              <CardDescription>Your submitted papers for this conference</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {submissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">No submissions yet</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 border-b">
                        <th className="text-left p-3 font-medium text-muted-foreground">#</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Title</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Track</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Submitted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((sub, i) => (
                        <tr key={sub.id} className="border-b last:border-0">
                          <td className="p-3 text-muted-foreground">{i + 1}</td>
                          <td className="p-3">
                            <div className="font-medium max-w-[300px] truncate">{sub.title}</div>
                            {sub.paperId && <div className="text-xs text-muted-foreground">{sub.paperId}</div>}
                          </td>
                          <td className="p-3 text-muted-foreground">{sub.track}</td>
                          <td className="p-3">
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs">
                              {sub.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-muted-foreground text-xs">
                            {new Date(sub.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <Button type="button" onClick={handleSubmitAnother} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" /> Submit Another Paper
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        {step <= 4 && (
          <div className="flex items-center justify-between mt-6">
            <Button type="button" variant="outline" onClick={handleBack} disabled={step === 1}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            {step < 4 ? (
              <Button type="button" onClick={handleNext}>
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSubmit} disabled={isSubmitting || !termsAccepted}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Paper"
                )}
              </Button>
            )}
          </div>
        )}

        {/* Step 5 navigation */}
        {step === 5 && (
          <div className="flex items-center justify-between mt-6">
            <Button type="button" variant="outline" onClick={() => setStep(6)}>
              Skip & View Submissions
            </Button>
            <Button type="button" onClick={handleSaveServices}>
              Save Services & Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}

export default function FocusedSubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <FocusedSubmitContent />
    </Suspense>
  )
}

"use client"

import { SelectItem } from "@/components/ui/select"
import { SelectContent } from "@/components/ui/select"
import { SelectValue } from "@/components/ui/select"
import { SelectTrigger } from "@/components/ui/select"
import { Select } from "@/components/ui/select"
import { useState, useEffect } from "react"
import useSWR from "swr"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Save, Check, User, Mail, Bell, Loader2 } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { getPhoneCode, getCountryFromPhoneCode } from "@/lib/constants/countries"
import { SearchableCountrySelect } from "@/components/ui/searchable-country-select"
import { SalutationSelect } from "./salutation-select"
import { PhoneInputWithCountry } from "./phone-input-with-country"
import { UserTypeSelector } from "./user-type-selector"
import { DegreeForm } from "./degree-form"
import { ExperienceForm } from "./experience-form"
import { ResearchAreaSelector } from "./research-area-selector"
import type { Salutation } from "@/lib/constants/salutations"
import type {
  UserType,
  EducationEntry,
  WorkExperience,
  ResearchArea,
  AuthorProfileData,
} from "@/lib/types/author-profile"
import { 
  validateAuthorProfileConditional, 
  validatePhone, 
  validateOrcid, 
  validateGoogleScholarUrl,
  type ValidationError 
} from "@/lib/validations/author-profile"

// Fetcher for SWR
const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function AuthorProfileSection() {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([])
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Fetch profile data
  const { data: profileData, error, mutate } = useSWR<AuthorProfileData>("/api/author/profile", fetcher)
  
  // Fetch session email as fallback
  const { data: sessionData } = useSWR("/api/auth/session", fetcher)

  // Personal Info state
  const [salutation, setSalutation] = useState<Salutation | "">("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [country, setCountry] = useState("")
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91")
  const [phone, setPhone] = useState("")
  const [sameWhatsappAsPhone, setSameWhatsappAsPhone] = useState(true)
  const [whatsappCountryCode, setWhatsappCountryCode] = useState("+91")
  const [whatsappNumber, setWhatsappNumber] = useState("")

  // User Type state
  const [userType, setUserType] = useState<UserType | "">("")

  // Education state (for students)
  const [educationEntries, setEducationEntries] = useState<EducationEntry[]>([
    {
      id: crypto.randomUUID(),
      course: "",
      department: "",
      university: "",
      institution: "",
      status: "PURSUING",
      isPrimary: true,
    },
  ])

  // Professional state
  const [totalYearsExperience, setTotalYearsExperience] = useState<number | undefined>(undefined)
  const [currentOrganization, setCurrentOrganization] = useState("")
  const [currentDepartment, setCurrentDepartment] = useState("")
  const [designation, setDesignation] = useState("")
  const [workCountry, setWorkCountry] = useState("")
  const [workState, setWorkState] = useState("")
  const [currentJobExperience, setCurrentJobExperience] = useState<number | undefined>(undefined)
  const [workHistory, setWorkHistory] = useState<WorkExperience[]>([])

  // Research Areas
  const [researchAreas, setResearchAreas] = useState<ResearchArea[]>([])

  // Academic Profiles
  const [orcid, setOrcid] = useState("")
  const [googleScholarUrl, setGoogleScholarUrl] = useState("")

  // Initialize state from fetched data
  useEffect(() => {
    if (profileData && !isInitialized) {
      setSalutation((profileData.salutation as Salutation) || "")
      setFirstName(profileData.firstName || "")
      setLastName(profileData.lastName || "")
      setEmail(profileData.email || sessionData?.user?.email || "")
      setCountry(profileData.country || "")
      setPhoneCountryCode(profileData.phoneCountryCode || "+91")
      setPhone(profileData.phone || "")
      setSameWhatsappAsPhone(profileData.sameWhatsappAsPhone ?? true)
      setWhatsappCountryCode(profileData.whatsappCountryCode || "+91")
      setWhatsappNumber(profileData.whatsappNumber || "")
      setUserType((profileData.userType as UserType) || "")
      setTotalYearsExperience(profileData.totalYearsExperience ?? undefined)
      setCurrentOrganization(profileData.currentOrganization || "")
      setCurrentDepartment(profileData.currentDepartment || "")
      setDesignation(profileData.designation || "")
      setWorkCountry(profileData.workCountry || "")
      setWorkState(profileData.workState || "")
      setCurrentJobExperience(profileData.currentJobExperience ?? undefined)
      setWorkHistory(profileData.workHistory || [])
      setResearchAreas(profileData.researchAreas || [])
      setOrcid(profileData.orcid || "")
      setGoogleScholarUrl(profileData.googleScholarUrl || "")

      // Initialize education entries from profile data if available
      if (profileData.course || profileData.university) {
        setEducationEntries([{
          id: crypto.randomUUID(),
          course: profileData.course || "",
          department: profileData.department || "",
          university: profileData.university || "",
          institution: profileData.institution || "",
          status: (profileData.courseStatus as "PURSUING" | "COMPLETED") || "PURSUING",
          expectedCompletionYear: profileData.expectedCompletionYear || undefined,
          completionYear: profileData.completionYear || undefined,
          isPrimary: true,
        }])
      }
      
      setIsInitialized(true)
    }
  }, [profileData, sessionData, isInitialized])

  // Auto-update phone country code when country changes
  const handleCountryChange = (countryCode: string) => {
    setCountry(countryCode)
    const phoneCode = getPhoneCode(countryCode)
    if (phoneCode) {
      setPhoneCountryCode(phoneCode)
      if (sameWhatsappAsPhone) {
        setWhatsappCountryCode(phoneCode)
      }
    }
  }

  // Calculate profile completion
  const calculateCompletion = (): number => {
    let completed = 0
    let total = 100

    // Personal Info (40%)
    if (salutation) completed += 5
    if (firstName) completed += 10
    if (lastName) completed += 10
    if (country) completed += 10
    if (phone) completed += 5

    // User Type (5%)
    if (userType) completed += 5

    // Conditional fields based on user type (45%)
    if (userType === "STUDENT") {
      const primaryEducation = educationEntries.find((e) => e.isPrimary)
      if (primaryEducation) {
        if (primaryEducation.course) completed += 8
        if (primaryEducation.university) completed += 8
        if (primaryEducation.institution) completed += 7
        if (primaryEducation.status === "PURSUING" ? primaryEducation.expectedCompletionYear : primaryEducation.completionYear) completed += 7
      }
    } else if (userType === "PROFESSIONAL") {
      if (totalYearsExperience !== undefined) completed += 5
      if (currentOrganization) completed += 10
      if (designation) completed += 8
      if (workCountry && workState) completed += 7
      if (currentJobExperience !== undefined) completed += 5
    }

    // Research Areas (10%)
    if (researchAreas.length > 0) completed += 10

    return Math.min(completed, 100)
  }

  const completionPercentage = calculateCompletion()

  // Get missing required fields for warning
  const getMissingRequired = (): string[] => {
    const missing: string[] = []
    if (!firstName) missing.push("First Name")
    if (!lastName) missing.push("Last Name")
    if (!country) missing.push("Country")
    if (!userType) missing.push("Profile Type")
    
    if (userType === "STUDENT") {
      const primaryEducation = educationEntries.find((e) => e.isPrimary)
      if (!primaryEducation?.course) missing.push("Course")
      if (!primaryEducation?.university) missing.push("University")
    } else if (userType === "PROFESSIONAL") {
      if (!currentOrganization) missing.push("Organization")
      if (!designation) missing.push("Designation")
    }
    
    return missing
  }

  const missingRequired = getMissingRequired()

  // Get completion status color
  const getCompletionColor = () => {
    if (completionPercentage >= 80) return "text-green-600"
    if (completionPercentage >= 50) return "text-yellow-600"
    return "text-red-600"
  }

  const getProgressColor = () => {
    if (completionPercentage >= 80) return "bg-green-500"
    if (completionPercentage >= 50) return "bg-yellow-500"
    return "bg-red-500"
  }

  // Real-time field validation
  const validateField = (field: string, value: string): string | null => {
    switch (field) {
      case "phone":
        if (value && !validatePhone(value)) {
          return "Phone number must be 10 digits"
        }
        break
      case "orcid":
        if (value && !validateOrcid(value)) {
          return "ORCID must be in format 0000-0000-0000-0000"
        }
        break
      case "googleScholarUrl":
        if (value && !validateGoogleScholarUrl(value)) {
          return "Must be a valid Google Scholar URL"
        }
        break
    }
    return null
  }

  const handleFieldBlur = (field: string, value: string) => {
    const error = validateField(field, value)
    setFieldErrors(prev => ({
      ...prev,
      [field]: error || ""
    }))
  }

  const handleSave = async () => {
    // Clear previous errors
    setValidationErrors([])
    setFieldErrors({})

    // Check mandatory fields BEFORE making API call
    const missingFields: string[] = []
    if (!firstName?.trim()) missingFields.push("First Name")
    if (!lastName?.trim()) missingFields.push("Last Name")
    if (!country?.trim()) missingFields.push("Country")
    if (!phone?.trim()) missingFields.push("Phone Number")
    if (!userType || (userType !== "STUDENT" && userType !== "PROFESSIONAL")) {
      missingFields.push("Profile Type")
    }

    if (missingFields.length > 0) {
      toast({
        title: "Incomplete Profile",
        description: `Please complete all mandatory fields: ${missingFields.join(", ")}`,
        variant: "destructive",
      })
      return // Block submission
    }

    const data: AuthorProfileData = {
      salutation: salutation as Salutation,
      firstName,
      lastName,
      email,
      country,
      phoneCountryCode,
      phone,
      sameWhatsappAsPhone,
      whatsappCountryCode: sameWhatsappAsPhone ? phoneCountryCode : whatsappCountryCode,
      whatsappNumber: sameWhatsappAsPhone ? phone : whatsappNumber,
      userType: userType as UserType,
      educationEntries: userType === "STUDENT" ? educationEntries : [],
      totalYearsExperience: userType === "PROFESSIONAL" ? totalYearsExperience : undefined,
      currentOrganization: userType === "PROFESSIONAL" ? currentOrganization : undefined,
      currentDepartment: userType === "PROFESSIONAL" ? currentDepartment : undefined,
      designation: userType === "PROFESSIONAL" ? designation : undefined,
      workCountry: userType === "PROFESSIONAL" ? workCountry : undefined,
      workState: userType === "PROFESSIONAL" ? workState : undefined,
      currentJobExperience: userType === "PROFESSIONAL" ? currentJobExperience : undefined,
      workHistory: userType === "PROFESSIONAL" ? workHistory : [],
      researchAreas,
      orcid,
      googleScholarUrl,
    }

    // Client-side validation
    const validation = validateAuthorProfileConditional(data)
    if (!validation.success) {
      setValidationErrors(validation.errors || [])
      
      // Convert to field errors for inline display
      const newFieldErrors: Record<string, string> = {}
      validation.errors?.forEach(err => {
        if (err.path) {
          newFieldErrors[err.path] = err.message
        }
      })
      setFieldErrors(newFieldErrors)
      
      toast({
        title: "Validation Error",
        description: `Please fix the following: ${validation.errors?.map(e => e.message).join(", ")}`,
        variant: "destructive",
      })
      return // Block submission
    }

    setIsLoading(true)
    setSaveSuccess(false)

    try {
      const response = await fetch("/api/author/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        if (errorData.details) {
          setValidationErrors(errorData.details)
          toast({
            title: "Validation Error",
            description: errorData.details.map((e: ValidationError) => e.message).join(", "),
            variant: "destructive",
          })
          return
        }
        throw new Error("Failed to save profile")
      }

      // Refresh data
      mutate()

      setSaveSuccess(true)
      toast({
        title: "Profile updated",
        description: "Your changes have been saved successfully.",
      })

      setTimeout(() => setSaveSuccess(false), 2000)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleProfessionalFieldChange = (field: string, value: string | number) => {
    switch (field) {
      case "totalYearsExperience":
        setTotalYearsExperience(value as number)
        break
      case "currentOrganization":
        setCurrentOrganization(value as string)
        break
      case "currentDepartment":
        setCurrentDepartment(value as string)
        break
      case "designation":
        setDesignation(value as string)
        break
      case "workCountry":
        setWorkCountry(value as string)
        break
      case "workState":
        setWorkState(value as string)
        break
      case "currentJobExperience":
        setCurrentJobExperience(value as number)
        break
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Completion Progress */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Profile completion</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold ${getCompletionColor()}`}>{completionPercentage}%</span>
            <span className="text-sm text-muted-foreground">Complete</span>
          </div>
        </div>
        <Progress value={completionPercentage} indicatorClassName={getProgressColor()} />
        
        {missingRequired.length > 0 && (
          <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <Bell className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-medium text-yellow-800">Complete required fields: </span>
              <span className="text-yellow-700">{missingRequired.join(", ")}</span>
            </div>
          </div>
        )}

        {saveSuccess && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
            <Check className="h-5 w-5 text-green-600" />
            <span className="text-sm text-green-800 font-medium">Profile saved successfully!</span>
          </div>
        )}
      </div>

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Personal Information
          </CardTitle>
          <CardDescription>
            Basic information about you. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Row 1: Salutation + First Name + Last Name - using flex for tight layout */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="shrink-0">
              <SalutationSelect
                value={salutation}
                onChange={setSalutation}
              />
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="firstName">
                First Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="John"
                maxLength={50}
                className={fieldErrors.firstName ? "border-destructive" : ""}
              />
              {fieldErrors.firstName && (
                <p className="text-xs text-destructive">{fieldErrors.firstName}</p>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="lastName">
                Last Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Doe"
                maxLength={50}
                className={fieldErrors.lastName ? "border-destructive" : ""}
              />
              {fieldErrors.lastName && (
                <p className="text-xs text-destructive">{fieldErrors.lastName}</p>
              )}
            </div>
          </div>

          {/* Row 2: Email + Country - side by side */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  disabled
                  className="pl-10 bg-muted"
                />
              </div>
            </div>
            <div className="sm:w-52 shrink-0 space-y-2">
              <Label htmlFor="country">
                Country <span className="text-destructive">*</span>
              </Label>
              <SearchableCountrySelect
                value={country}
                onValueChange={handleCountryChange}
                placeholder="Select country"
                className="w-full"
                mode="country"
              />
            </div>
          </div>

          {/* Row 3: Phone + WhatsApp - side by side */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <PhoneInputWithCountry
                value={phone}
                countryCode={phoneCountryCode}
                onValueChange={(val) => {
                  setPhone(val)
                  if (fieldErrors.phone) {
                    const error = validateField("phone", val)
                    setFieldErrors(prev => ({ ...prev, phone: error || "" }))
                  }
                }}
                onCountryCodeChange={setPhoneCountryCode}
                onBlur={() => handleFieldBlur("phone", phone)}
                label="Phone Number"
                required
                placeholder="9876543210"
                error={fieldErrors.phone}
              />
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="whatsapp">WhatsApp Number</Label>
                <div className="flex items-center space-x-1.5">
                  <Checkbox
                    id="sameWhatsapp"
                    checked={sameWhatsappAsPhone}
                    onCheckedChange={(checked) => {
                      setSameWhatsappAsPhone(!!checked)
                      if (checked) {
                        setWhatsappCountryCode(phoneCountryCode)
                        setWhatsappNumber(phone)
                      }
                    }}
                  />
                  <Label htmlFor="sameWhatsapp" className="text-xs font-normal cursor-pointer text-muted-foreground">
                    Same as phone
                  </Label>
                </div>
              </div>
              {sameWhatsappAsPhone ? (
                <div className="flex gap-2">
                  <div className="w-[120px] px-3 py-2 text-sm bg-muted rounded-md border text-muted-foreground">
                    {phoneCountryCode} ({getCountryFromPhoneCode(phoneCountryCode)?.code || ""})
                  </div>
                  <div className="flex-1 px-3 py-2 text-sm bg-muted rounded-md border text-muted-foreground truncate">
                    {phone || "Same as phone"}
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <SearchableCountrySelect
                    value={whatsappCountryCode}
                    onValueChange={setWhatsappCountryCode}
                    mode="phoneCode"
                    placeholder="+1"
                    className="w-[120px]"
                  />
                  <Input
                    id="whatsapp"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1"
                  />
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User Type Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Type</CardTitle>
          <CardDescription>
            Select your current status to show relevant profile fields.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserTypeSelector
            value={userType}
            onChange={setUserType}
            required
          />
        </CardContent>
      </Card>

      {/* Student Education Section */}
      {userType === "STUDENT" && (
        <Card>
          <CardHeader>
            <CardTitle>Education Details</CardTitle>
            <CardDescription>
              Add your educational qualifications. You can add multiple degrees.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DegreeForm
              entries={educationEntries}
              onChange={setEducationEntries}
            />
          </CardContent>
        </Card>
      )}

      {/* Professional Experience Section */}
      {userType === "PROFESSIONAL" && (
        <Card>
          <CardHeader>
            <CardTitle>Professional Experience</CardTitle>
            <CardDescription>
              Add your current position and work history.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ExperienceForm
              totalYearsExperience={totalYearsExperience}
              currentOrganization={currentOrganization}
              currentDepartment={currentDepartment}
              designation={designation}
              workCountry={workCountry}
              workState={workState}
              currentJobExperience={currentJobExperience}
              workHistory={workHistory}
              onFieldChange={handleProfessionalFieldChange}
              onWorkHistoryChange={setWorkHistory}
            />
          </CardContent>
        </Card>
      )}

      {/* Research Areas - Always shown after user type is selected */}
      {userType && (
        <Card>
          <CardHeader>
            <CardTitle>Research Interests</CardTitle>
            <CardDescription>
              Add your research areas and interests. This helps match you with relevant conferences.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResearchAreaSelector
              value={researchAreas}
              onChange={setResearchAreas}
              required
              maxAreas={10}
            />
          </CardContent>
        </Card>
      )}

      {/* Academic Profiles - Always shown after user type is selected */}
      {userType && (
        <Card>
          <CardHeader>
            <CardTitle>Academic Profiles</CardTitle>
            <CardDescription>
              Link your academic profiles to enhance your author credibility.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="orcid">ORCID iD</Label>
              <Input
                id="orcid"
                value={orcid}
                onChange={(e) => {
                  setOrcid(e.target.value)
                  if (fieldErrors.orcid) {
                    const error = validateField("orcid", e.target.value)
                    setFieldErrors(prev => ({ ...prev, orcid: error || "" }))
                  }
                }}
                onBlur={() => handleFieldBlur("orcid", orcid)}
                placeholder="0000-0000-0000-0000"
                className={fieldErrors.orcid ? "border-destructive" : ""}
                maxLength={19}
              />
              {fieldErrors.orcid ? (
                <p className="text-xs text-destructive">{fieldErrors.orcid}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Your unique researcher identifier. Get one at{" "}
                  <a
                    href="https://orcid.org/register"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    orcid.org
                  </a>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="googleScholar">Google Scholar Profile URL</Label>
              <Input
                id="googleScholar"
                value={googleScholarUrl}
                onChange={(e) => {
                  setGoogleScholarUrl(e.target.value)
                  if (fieldErrors.googleScholarUrl) {
                    const error = validateField("googleScholarUrl", e.target.value)
                    setFieldErrors(prev => ({ ...prev, googleScholarUrl: error || "" }))
                  }
                }}
                onBlur={() => handleFieldBlur("googleScholarUrl", googleScholarUrl)}
                placeholder="https://scholar.google.com/citations?user=..."
                className={fieldErrors.googleScholarUrl ? "border-destructive" : ""}
                maxLength={200}
              />
              {fieldErrors.googleScholarUrl ? (
                <p className="text-xs text-destructive">{fieldErrors.googleScholarUrl}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Link to your Google Scholar profile page
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isLoading} size="lg">
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : saveSuccess ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Saved
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

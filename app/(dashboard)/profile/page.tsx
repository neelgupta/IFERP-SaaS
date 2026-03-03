"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import useSWR from "swr"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  User,
  Mail,
  Phone,
  Building,
  GlobeIcon,
  Award,
  BookOpen,
  KeyRound,
  Bell,
  Shield,
  Save,
  Check,
  X,
  ClipboardList,
  CalendarDays,
  TrendingUp,
  FileText,
  Lock,
  Monitor,
  Loader2,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { COUNTRIES } from "@/lib/constants/countries"
import { getProfileSectionsForRole, getRoleDisplayLabel, hasAcademicProfile, hasWorkProfile } from "@/lib/role-utils"
import { ReviewerProfileSection } from "@/components/profile/reviewer-profile-section"
import { EventOpsProfileSection } from "@/components/profile/event-ops-profile-section"
import { SalesProfileSection } from "@/components/profile/sales-profile-section"
import { AdminProfileSection } from "@/components/profile/admin-profile-section"
import { EditorialProfileSection } from "@/components/profile/editorial-profile-section"
import { AuthorProfileSection } from "@/components/profile/author-profile-section"
import { SecurityTab } from "@/components/profile/security-tab"

// Academic titles
const academicTitles = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
  "Senior Lecturer",
  "Research Fellow",
  "Postdoctoral Researcher",
  "PhD Student",
  "Research Associate",
  "Visiting Scholar",
  "Emeritus Professor",
  "Industry Professional",
  "Independent Researcher",
  "Other",
]

// Research areas
const researchAreas = [
  "Artificial Intelligence",
  "Machine Learning",
  "Computer Vision",
  "Natural Language Processing",
  "Data Science",
  "Cybersecurity",
  "Software Engineering",
  "Human-Computer Interaction",
  "Robotics",
  "Internet of Things",
  "Cloud Computing",
  "Blockchain",
  "Quantum Computing",
  "Bioinformatics",
  "Medical Imaging",
  "Signal Processing",
  "Wireless Networks",
  "Database Systems",
  "Distributed Systems",
  "Other",
]

export default function ProfilePage() {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [activeSection, setActiveSection] = useState<string>("personal")

  const [userRole, setUserRole] = useState<string>("AUTHOR")

  // User profile data
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    phone: "",
    affiliation: "",
    department: "",
    country: "",
    academicTitle: "",
    orcid: "",
    googleScholar: "",
    researchInterests: [] as string[],
    bio: "",
    password: "",
    newPassword: "",
    confirmPassword: "",
  })

  const [newInterest, setNewInterest] = useState("")

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const res = await fetch("/api/auth/session")
        if (res.ok) {
          const session = await res.json()
          // Session API returns { user: { role: ..., email: ... } }
          if (session?.user?.role) {
            setUserRole(session.user.role)
          }
          if (session?.user?.email) {
            setFormData((prev) => ({ ...prev, email: session.user.email }))
          }
        }
      } catch (error) {
        console.error("Failed to fetch user role:", error)
      }
    }
    fetchUserRole()
  }, [])

  const profileSections = getProfileSectionsForRole(userRole)
  const showAcademicSections = hasAcademicProfile(userRole)
  const showWorkSections = hasWorkProfile(userRole)

  // Profile fields with weights for completion calculation (role-aware)
  const getProfileFields = () => {
    const commonFields = [
      { key: "firstName", label: "First Name", weight: 20, required: true },
      { key: "lastName", label: "Last Name", weight: 20, required: true },
      { key: "phone", label: "Phone Number", weight: 10, required: false },
      { key: "country", label: "Country", weight: 10, required: true },
    ]

    if (showAcademicSections) {
      return [
        ...commonFields,
        { key: "affiliation", label: "Affiliation", weight: 15, required: true },
        { key: "department", label: "Department", weight: 5, required: false },
        { key: "academicTitle", label: "Academic Title", weight: 10, required: false },
        { key: "orcid", label: "ORCID", weight: 5, required: false },
        { key: "researchInterests", label: "Research Interests", weight: 5, required: false },
      ]
    }

    return commonFields
  }

  const profileFields = getProfileFields()

  // Calculate profile completion percentage
  const calculateCompletion = () => {
    let completed = 0
    let total = 0

    profileFields.forEach((field) => {
      total += field.weight
      const value = formData[field.key as keyof typeof formData]
      if (field.key === "researchInterests") {
        if (Array.isArray(value) && value.length > 0) {
          completed += field.weight
        }
      } else if (value && String(value).trim() !== "") {
        completed += field.weight
      }
    })

    return Math.round((completed / total) * 100)
  }

  const completionPercentage = calculateCompletion()

  // Get missing required fields
  const getMissingRequired = () => {
    return profileFields
      .filter((field) => field.required)
      .filter((field) => {
        const value = formData[field.key as keyof typeof formData]
        return !value || String(value).trim() === ""
      })
      .map((field) => field.label)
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

  const handleAddInterest = (interest: string) => {
    if (interest && !formData.researchInterests.includes(interest)) {
      setFormData({
        ...formData,
        researchInterests: [...formData.researchInterests, interest],
      })
    }
    setNewInterest("")
  }

  const handleRemoveInterest = (interest: string) => {
    setFormData({
      ...formData,
      researchInterests: formData.researchInterests.filter((i) => i !== interest),
    })
  }

  const handleSave = async () => {
    setIsLoading(true)
    setSaveSuccess(false)

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))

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

  const getSections = () => {
    const sections: { id: string; label: string; icon: React.ElementType }[] = [
      { id: "personal", label: "Personal Info", icon: User },
    ]

    if (profileSections.includes("professional")) {
      sections.push({ id: "professional", label: "Professional", icon: KeyRound })
    }
    if (profileSections.includes("work")) {
      sections.push({ id: "work", label: "Work Info", icon: Building })
    }
    if (profileSections.includes("academic")) {
      sections.push({ id: "academic", label: "Academic", icon: Award })
    }
    if (profileSections.includes("research")) {
      sections.push({ id: "research", label: "Research", icon: BookOpen })
    }
    if (profileSections.includes("reviewer")) {
      sections.push({ id: "reviewer", label: "Reviewer", icon: ClipboardList })
    }
    if (profileSections.includes("event-ops")) {
      sections.push({ id: "event-ops", label: "Event Ops", icon: CalendarDays })
    }
    if (profileSections.includes("editorial")) {
      sections.push({ id: "editorial", label: "Editorial", icon: FileText })
    }
    if (profileSections.includes("sales")) {
      sections.push({ id: "sales", label: "Sales", icon: TrendingUp })
    }
    if (profileSections.includes("admin-access")) {
      sections.push({ id: "admin-access", label: "Admin", icon: Shield })
    }
    if (profileSections.includes("security")) {
      sections.push({ id: "security", label: "Security", icon: Lock })
    }

    return sections
  }

  const sections = getSections()

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Profile</h1>
              <Badge variant="secondary">{getRoleDisplayLabel(userRole)}</Badge>
            </div>
            <p className="text-sm sm:text-base text-muted-foreground">Complete your profile to unlock all features</p>
          </div>
          {userRole !== "AUTHOR" && (
            <div className="flex items-center gap-3">
              <div className={`text-2xl sm:text-3xl font-bold ${getCompletionColor()}`}>{completionPercentage}%</div>
              <div className="text-sm text-muted-foreground">Complete</div>
            </div>
          )}
        </div>

        {/* Progress bar - hidden for Author role since AuthorProfileSection has its own */}
        {userRole !== "AUTHOR" && (
          <div className="space-y-2">
            <Progress value={completionPercentage} className={getProgressColor()} />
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
        )}
      </div>

      <Tabs value={activeSection} onValueChange={setActiveSection} className="space-y-6 mt-6">
        <TabsList className="flex flex-wrap gap-2 h-auto p-1">
          {sections.map((section) => {
            const IconComponent = section.icon
            return (
              <TabsTrigger key={section.id} value={section.id} className="flex items-center gap-2">
                <IconComponent className="h-4 w-4" />
                <span className="hidden sm:inline">{section.label}</span>
              </TabsTrigger>
            )
          })}
        </TabsList>

        {/* Personal Info Tab - Author-specific or common for other roles */}
        <TabsContent value="personal" className="space-y-6">
          {userRole === "AUTHOR" ? (
            <AuthorProfileSection />
          ) : (
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Personal Information</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName" className="flex items-center gap-1">
                    First Name
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="pl-10"
                      placeholder="John"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="flex items-center gap-1">
                    Last Name
                    <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Doe"
                  />
                </div>

                <div className="md:col-span-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="email" type="email" value={formData.email} disabled className="pl-10 bg-muted" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="pl-10"
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country" className="flex items-center gap-1">
                    Country
                    <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.country}
                    onValueChange={(value) => setFormData({ ...formData, country: value })}
                  >
                    <SelectTrigger id="country">
                      <GlobeIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((country) => (
                        <SelectItem key={country.code} value={country.name}>
                          {country.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <Button onClick={handleSave} disabled={isLoading}>
                  {isLoading ? (
                    <span>Saving...</span>
                  ) : saveSuccess ? (
                    <span>Saved</span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Professional Tab - For academic roles */}
        {profileSections.includes("professional") && (
          <TabsContent value="professional" className="space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Professional Information</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="affiliation" className="flex items-center gap-1">
                    Affiliation / Organization
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="affiliation"
                      value={formData.affiliation}
                      onChange={(e) => setFormData({ ...formData, affiliation: e.target.value })}
                      className="pl-10"
                      placeholder="University or Organization name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="department">Department / School</Label>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="e.g., Department of Computer Science"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="academicTitle">Academic Title / Position</Label>
                  <Select
                    value={formData.academicTitle}
                    onValueChange={(value) => setFormData({ ...formData, academicTitle: value })}
                  >
                    <SelectTrigger id="academicTitle">
                      <Award className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Select your title" />
                    </SelectTrigger>
                    <SelectContent>
                      {academicTitles.map((title) => (
                        <SelectItem key={title} value={title}>
                          {title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="bio">Professional Bio</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    placeholder="A brief description of your professional background and expertise..."
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">{formData.bio.length}/500 characters</p>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <Button onClick={handleSave} disabled={isLoading}>
                  {isLoading ? (
                    <span>Saving...</span>
                  ) : saveSuccess ? (
                    <span>Saved</span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </div>
            </Card>
          </TabsContent>
        )}

        {/* Work Info Tab - For non-academic roles */}
        {profileSections.includes("work") && (
          <TabsContent value="work" className="space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Work Information</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jobTitle">Job Title</Label>
                  <Input id="jobTitle" placeholder="e.g., Event Coordinator" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="workDepartment">Department</Label>
                  <Input id="workDepartment" placeholder="e.g., Operations" />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="workBio">Professional Summary</Label>
                  <Textarea
                    id="workBio"
                    placeholder="Brief description of your role and responsibilities..."
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <Button onClick={handleSave} disabled={isLoading}>
                  {isLoading ? (
                    <span>Saving...</span>
                  ) : saveSuccess ? (
                    <span>Saved</span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </div>
            </Card>
          </TabsContent>
        )}

        {/* Academic Tab - For academic roles */}
        {profileSections.includes("academic") && (
          <TabsContent value="academic" className="space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Academic Profiles</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="orcid">ORCID iD</Label>
                  <div className="relative">
                    <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="orcid"
                      value={formData.orcid}
                      onChange={(e) => setFormData({ ...formData, orcid: e.target.value })}
                      className="pl-10"
                      placeholder="0000-0000-0000-0000"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your 16-digit ORCID identifier.{" "}
                    <a
                      href="https://orcid.org/register"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Register for ORCID
                    </a>
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="googleScholar">Google Scholar Profile URL</Label>
                  <Input
                    id="googleScholar"
                    type="url"
                    value={formData.googleScholar}
                    onChange={(e) => setFormData({ ...formData, googleScholar: e.target.value })}
                    placeholder="https://scholar.google.com/citations?user=..."
                  />
                </div>
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mt-4">
                <h4 className="font-medium text-blue-800 mb-2">Why add academic profiles?</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Helps reviewers verify your credentials</li>
                  <li>• Links your publications for easy reference</li>
                  <li>• Improves your visibility in the academic community</li>
                </ul>
              </div>

              <div className="flex justify-end mt-6">
                <Button onClick={handleSave} disabled={isLoading}>
                  {isLoading ? (
                    <span>Saving...</span>
                  ) : saveSuccess ? (
                    <span>Saved</span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </div>
            </Card>
          </TabsContent>
        )}

        {/* Research Tab - For authors/researchers */}
        {profileSections.includes("research") && (
          <TabsContent value="research" className="space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Research Interests</h3>

              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {formData.researchInterests.map((interest) => (
                    <Badge key={interest} variant="secondary" className="px-3 py-1">
                      {interest}
                      <button onClick={() => handleRemoveInterest(interest)} className="ml-2 hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Select value={newInterest} onValueChange={handleAddInterest}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Add research interest..." />
                    </SelectTrigger>
                    <SelectContent>
                      {researchAreas
                        .filter((area) => !formData.researchInterests.includes(area))
                        .map((area) => (
                          <SelectItem key={area} value={area}>
                            {area}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <p className="text-sm text-muted-foreground">
                  Add your research interests to help match you with relevant conferences and reviewers.
                </p>
              </div>

              <div className="flex justify-end mt-6">
                <Button onClick={handleSave} disabled={isLoading}>
                  {isLoading ? (
                    <span>Saving...</span>
                  ) : saveSuccess ? (
                    <span>Saved</span>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </div>
            </Card>
          </TabsContent>
        )}

        {/* Role-specific sections */}
        {profileSections.includes("reviewer") && (
          <TabsContent value="reviewer">
            <ReviewerProfileSection onSave={handleSave} isLoading={isLoading} saveSuccess={saveSuccess} />
          </TabsContent>
        )}

        {profileSections.includes("event-ops") && (
          <TabsContent value="event-ops">
            <EventOpsProfileSection onSave={handleSave} isLoading={isLoading} saveSuccess={saveSuccess} />
          </TabsContent>
        )}

        {profileSections.includes("editorial") && (
          <TabsContent value="editorial">
            <EditorialProfileSection onSave={handleSave} isLoading={isLoading} saveSuccess={saveSuccess} />
          </TabsContent>
        )}

        {profileSections.includes("sales") && (
          <TabsContent value="sales">
            <SalesProfileSection onSave={handleSave} isLoading={isLoading} saveSuccess={saveSuccess} />
          </TabsContent>
        )}

        {profileSections.includes("admin-access") && (
          <TabsContent value="admin-access">
            <AdminProfileSection
              onSave={handleSave}
              isLoading={isLoading}
              saveSuccess={saveSuccess}
              isSuperAdmin={userRole === "SUPER_ADMIN" || userRole === "SUPERADMIN"}
            />
          </TabsContent>
        )}

        {/* Security Tab - Common for all roles */}
        {profileSections.includes("security") && (
          <TabsContent value="security" className="space-y-6">
            <SecurityTab email={formData.email} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}

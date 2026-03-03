"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { UpgradeModal } from "@/components/campus-partner/upgrade-modal"
import {
  Pencil,
  Calendar,
  Lock,
  Award,
  Mail,
  Phone,
  Globe,
  MapPin,
  ExternalLink,
  Download,
  Users,
  BookOpen,
  GraduationCap,
  FileText,
} from "lucide-react"

// Mock data for the campus partner profile
const mockProfileData = {
  institutionName: "University of Technology",
  institutionType: "University",
  address: "123 Education Street",
  city: "Academic City",
  stateProvince: "California",
  postalCode: "12345",
  country: "United States",
  establishedYear: 1985,
  plan: "EXCEL" as const,
  pricingZone: "ZONE_3" as const,
  contactPersonName: "Dr. John Smith",
  contactPersonDesignation: "Dean of Research",
  email: "contact@university.edu",
  phone: "+1 (555) 123-4567",
  website: "https://www.university.edu",
  description:
    "The University of Technology is a leading institution dedicated to excellence in education, research, and innovation. With over 35 years of experience, we have been at the forefront of technological advancement and academic excellence.",
  // Subscription details
  isTrial: false,
  isComplimentary: true,
  subscriptionEndDate: new Date("2026-01-15"),
  subscriptionStartDate: new Date("2025-01-15"),
  // Stats
  totalFaculty: 156,
  activeMembers: 24,
  publications: 12,
  conferencesAttended: 8,
}

const planDisplayNames: Record<string, string> = {
  SPARK: "Campus Spark",
  RISE: "Campus Rise",
  EXCEL: "Campus Excel",
  GLOBAL: "Campus Global",
}

const planColors: Record<string, string> = {
  SPARK: "bg-blue-500",
  RISE: "bg-emerald-500",
  EXCEL: "bg-amber-500",
  GLOBAL: "bg-purple-500",
}

export default function ProfilePage() {
  const [isEditMode, setIsEditMode] = useState(false)
  const [formData, setFormData] = useState(mockProfileData)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)

  // Calculate days remaining
  const today = new Date()
  const endDate = new Date(formData.subscriptionEndDate)
  const startDate = new Date(formData.subscriptionStartDate)
  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
  const progressPercentage = Math.min(100, ((totalDays - daysRemaining) / totalDays) * 100)

  // Check if user can access certificate (paid partners only)
  const canAccessCertificate = !formData.isTrial && !formData.isComplimentary

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    // Save logic here
    setIsEditMode(false)
  }

  const handleCancel = () => {
    setFormData(mockProfileData)
    setIsEditMode(false)
  }

  const handleUpgrade = (plan: "SPARK" | "RISE" | "EXCEL" | "GLOBAL") => {
    // In production, this would trigger the payment flow
    console.log("Upgrading to plan:", plan)
  }

  return (
    <div className="space-y-6">
      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={formData.plan}
        pricingZone={formData.pricingZone}
        onUpgrade={handleUpgrade}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Institution Profile</h1>
          <p className="text-muted-foreground mt-1">Manage your institution's information and settings</p>
        </div>
        {!isEditMode ? (
          <Button onClick={() => setIsEditMode(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content - Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Your institution's primary details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="institution-name">Institution Name</Label>
                  {isEditMode ? (
                    <Input
                      id="institution-name"
                      value={formData.institutionName}
                      onChange={(e) => handleInputChange("institutionName", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.institutionName}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="institution-type">Institution Type</Label>
                  {isEditMode ? (
                    <Input
                      id="institution-type"
                      value={formData.institutionType}
                      onChange={(e) => handleInputChange("institutionType", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.institutionType}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                {isEditMode ? (
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange("address", e.target.value)}
                  />
                ) : (
                  <p className="text-sm py-2">{formData.address}</p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  {isEditMode ? (
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.city}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state-province">State / Province</Label>
                  {isEditMode ? (
                    <Input
                      id="state-province"
                      value={formData.stateProvince}
                      onChange={(e) => handleInputChange("stateProvince", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.stateProvince}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  {isEditMode ? (
                    <Input
                      id="country"
                      value={formData.country}
                      onChange={(e) => handleInputChange("country", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.country}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postal-code">Postal Code</Label>
                  {isEditMode ? (
                    <Input
                      id="postal-code"
                      value={formData.postalCode}
                      onChange={(e) => handleInputChange("postalCode", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.postalCode}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="established-year">Established Year</Label>
                  {isEditMode ? (
                    <Input
                      id="established-year"
                      type="number"
                      value={formData.establishedYear}
                      onChange={(e) => handleInputChange("establishedYear", Number.parseInt(e.target.value))}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.establishedYear}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Campus Partner Plan</Label>
                  <div className="py-2">
                    <Badge className={`${planColors[formData.plan]} text-white`}>
                      {planDisplayNames[formData.plan]}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>How we can reach your institution</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="contact-name">Contact Person's Name</Label>
                  {isEditMode ? (
                    <Input
                      id="contact-name"
                      value={formData.contactPersonName}
                      onChange={(e) => handleInputChange("contactPersonName", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.contactPersonName}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation</Label>
                  {isEditMode ? (
                    <Input
                      id="designation"
                      value={formData.contactPersonDesignation}
                      onChange={(e) => handleInputChange("contactPersonDesignation", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.contactPersonDesignation}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email">Official Email</Label>
                  {isEditMode ? (
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.email}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  {isEditMode ? (
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                    />
                  ) : (
                    <p className="text-sm py-2">{formData.phone}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                {isEditMode ? (
                  <Input
                    id="website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => handleInputChange("website", e.target.value)}
                  />
                ) : (
                  <a
                    href={formData.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm py-2 text-primary hover:underline flex items-center gap-1"
                  >
                    {formData.website}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          {/* About Institution */}
          <Card>
            <CardHeader>
              <CardTitle>About Institution</CardTitle>
              <CardDescription>Brief description of your institution</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {isEditMode ? (
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    rows={5}
                    className="resize-none"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground leading-relaxed">{formData.description}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Partnership Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Partnership Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`${planColors[formData.plan]} text-white`}>{planDisplayNames[formData.plan]}</Badge>
                {formData.isComplimentary && (
                  <Badge variant="outline" className="gap-1">
                    <Award className="h-3 w-3" />
                    Complimentary
                  </Badge>
                )}
                {formData.isTrial && <Badge variant="secondary">Trial</Badge>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Expires: {endDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                </div>
                <Progress value={progressPercentage} className="h-2" />
                <p className="text-xs text-muted-foreground">{daysRemaining} days remaining</p>
              </div>

              <Button variant="outline" className="w-full bg-transparent" onClick={() => setShowUpgradeModal(true)}>
                View Plan Details
              </Button>
            </CardContent>
          </Card>

          {/* Partner Certificate & Badge */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className={`p-3 rounded-full ${canAccessCertificate ? "bg-primary/10" : "bg-muted"}`}>
                  {canAccessCertificate ? (
                    <Award className="h-6 w-6 text-primary" />
                  ) : (
                    <Lock className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">Partner Certificate & Badge</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {canAccessCertificate
                      ? "Download your partnership certificate"
                      : "Available for paid partners only"}
                  </p>
                </div>
                {canAccessCertificate ? (
                  <Button size="sm" className="w-full">
                    <Download className="mr-2 h-4 w-4" />
                    Download Certificate
                  </Button>
                ) : (
                  <Button size="sm" className="w-full" onClick={() => setShowUpgradeModal(true)}>
                    Upgrade to Unlock
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>Total Faculty</span>
                </div>
                <span className="font-semibold">{formData.totalFaculty}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <GraduationCap className="h-4 w-4" />
                  <span>Active Members</span>
                </div>
                <span className="font-semibold">{formData.activeMembers}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  <span>Publications</span>
                </div>
                <span className="font-semibold">{formData.publications}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <BookOpen className="h-4 w-4" />
                  <span>Conferences Attended</span>
                </div>
                <span className="font-semibold">{formData.conferencesAttended}</span>
              </div>
            </CardContent>
          </Card>

          {/* Contact Details Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Contact Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <a
                href={`mailto:${formData.email}`}
                className="flex items-start gap-3 text-sm hover:text-primary transition-colors"
              >
                <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{formData.email}</p>
                </div>
              </a>
              <a
                href={`tel:${formData.phone}`}
                className="flex items-start gap-3 text-sm hover:text-primary transition-colors"
              >
                <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium">{formData.phone}</p>
                </div>
              </a>
              <a
                href={formData.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 text-sm hover:text-primary transition-colors"
              >
                <Globe className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Website</p>
                  <p className="font-medium">{formData.website.replace("https://www.", "")}</p>
                </div>
              </a>
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="font-medium">
                    {formData.city}, {formData.country}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

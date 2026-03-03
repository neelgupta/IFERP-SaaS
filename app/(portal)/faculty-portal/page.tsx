"use client"

import { useState } from "react"
import Link from "next/link"
import type { CampusPlan, PricingZone, BenefitType } from "@/lib/campus-partner/types"
import {
  GraduationCap,
  BookOpen,
  FileText,
  Award,
  Calendar,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  Send,
  FileSearch,
  ExternalLink,
  Clock,
  CheckCircle,
  Star,
  Building,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BenefitsDashboard } from "@/components/campus-partner/benefits-dashboard"
import { UpgradeModal } from "@/components/campus-partner/upgrade-modal"
import { useFeatureAccess } from "@/hooks/use-campus-partner-benefits"

// Mock data - in production, this would come from API/database
const mockFaculty = {
  id: "faculty-1",
  name: "Dr. Sarah Johnson",
  email: "sarah.johnson@university.edu",
  department: "Computer Science",
  designation: "Associate Professor",
  avatar: "/female-professor.png",
  isActivated: true,
  joinedAt: "2024-06-15",
}

const mockCampusPartner = {
  id: "cp-1",
  institutionName: "University of Technology",
  plan: "EXCEL" as CampusPlan,
  pricingZone: "ZONE_1" as PricingZone,
  status: "ACTIVE",
  country: "India",
}

const mockBenefitUsage = [
  { benefitType: "PRIME_MEMBERSHIPS" as BenefitType, allocated: 20, used: 12, remaining: 8 },
  { benefitType: "IFDP_SEATS" as BenefitType, allocated: 50, used: 35, remaining: 15 },
  { benefitType: "PLAGIARISM_CHECKS" as BenefitType, allocated: 20, used: 8, remaining: 12 },
  { benefitType: "PAPER_SUBMISSIONS" as BenefitType, allocated: 10, used: 4, remaining: 6 },
  { benefitType: "CONFERENCE_DISCOUNTS" as BenefitType, allocated: 10, used: 0, remaining: 10 },
]

const mockPublications = [
  {
    id: "pub-1",
    title: "Machine Learning in Healthcare: A Comprehensive Review",
    journal: "International Journal of AI Research",
    status: "PUBLISHED",
    date: "2024-10-15",
  },
  {
    id: "pub-2",
    title: "Deep Learning Approaches for Natural Language Processing",
    journal: "IFERP Conference Proceedings",
    status: "UNDER_REVIEW",
    date: "2024-11-20",
  },
  {
    id: "pub-3",
    title: "Blockchain Technology in Academic Credentialing",
    conference: "IFERP International Conference 2024",
    status: "ACCEPTED",
    date: "2024-12-01",
  },
]

const mockUpcomingEvents = [
  {
    id: "event-1",
    title: "IFERP International Conference on AI 2025",
    date: "2025-02-15",
    location: "Singapore",
    discount: 10,
  },
  {
    id: "event-2",
    title: "Faculty Development Program - Research Methodology",
    date: "2025-01-20",
    location: "Online",
    type: "IFDP",
  },
  {
    id: "event-3",
    title: "Book Chapter Writing Workshop",
    date: "2025-01-28",
    location: "Online",
    discount: 10,
  },
]

const mockCertifications = [
  {
    id: "cert-1",
    name: "IFDP - Research Methodology",
    issueDate: "2024-08-10",
    validUntil: "2026-08-10",
    status: "ACTIVE",
  },
  {
    id: "cert-2",
    name: "IFDP - Pedagogy Excellence",
    issueDate: "2024-05-15",
    validUntil: "2026-05-15",
    status: "ACTIVE",
  },
]

export default function FacultyPortalPage() {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const { hasFeature, getFeatureValue } = useFeatureAccess(mockCampusPartner.plan)

  const bookChapterDiscount = (getFeatureValue("facultyBookChapterDiscount") as number) || 0
  const authorServicesDiscount = (getFeatureValue("facultyAuthorServicesDiscount") as number) || 0
  const conferenceDiscount = mockBenefitUsage.find((b) => b.benefitType === "CONFERENCE_DISCOUNTS")?.allocated || 0

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/faculty-portal" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-lg font-semibold">IFERP Faculty Portal</span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon">
              <Bell className="h-5 w-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={mockFaculty.avatar || "/placeholder.svg"} />
                    <AvatarFallback>SJ</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline">{mockFaculty.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem className="text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container px-4 py-6">
        {/* Welcome Section */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Welcome, {mockFaculty.name.split(" ")[0]}!</h1>
            <p className="text-muted-foreground">
              {mockFaculty.department} • {mockCampusPartner.institutionName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="flex items-center gap-1">
              <Building className="h-3 w-3" />
              Campus {mockCampusPartner.plan.charAt(0) + mockCampusPartner.plan.slice(1).toLowerCase()}
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setShowUpgradeModal(true)}>
              View Plan Benefits
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mb-6 grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-blue-100 p-3">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockPublications.length}</p>
                <p className="text-sm text-muted-foreground">Publications</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-green-100 p-3">
                <Award className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockCertifications.length}</p>
                <p className="text-sm text-muted-foreground">Certifications</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-orange-100 p-3">
                <Calendar className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockUpcomingEvents.length}</p>
                <p className="text-sm text-muted-foreground">Upcoming Events</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-purple-100 p-3">
                <Star className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{conferenceDiscount}%</p>
                <p className="text-sm text-muted-foreground">Conference Discount</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-none">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="benefits">My Benefits</TabsTrigger>
            <TabsTrigger value="publications">Publications</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="certifications">Certifications</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* My Discounts */}
              <Card>
                <CardHeader>
                  <CardTitle>Your Active Discounts</CardTitle>
                  <CardDescription>Discounts available through your Campus Partner plan</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <BookOpen className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Book Chapter Publication</p>
                        <p className="text-sm text-muted-foreground">Discount on book chapters</p>
                      </div>
                    </div>
                    <Badge className="bg-green-500">{bookChapterDiscount}% OFF</Badge>
                  </div>

                  {authorServicesDiscount > 0 && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Author Services</p>
                          <p className="text-sm text-muted-foreground">Editing and proofreading</p>
                        </div>
                      </div>
                      <Badge className="bg-green-500">{authorServicesDiscount}% OFF</Badge>
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Conference Registration</p>
                        <p className="text-sm text-muted-foreground">All IFERP conferences</p>
                      </div>
                    </div>
                    <Badge className="bg-green-500">{conferenceDiscount}% OFF</Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Upcoming Events */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Upcoming Events</CardTitle>
                    <CardDescription>Events you can participate in</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm">
                    View All <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {mockUpcomingEvents.map((event) => (
                    <div key={event.id} className="flex items-start justify-between rounded-lg border p-3">
                      <div className="space-y-1">
                        <p className="font-medium">{event.title}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(event.date).toLocaleDateString()}
                          <span>•</span>
                          {event.location}
                        </div>
                      </div>
                      {event.discount && (
                        <Badge variant="outline" className="shrink-0 text-green-600">
                          {event.discount}% OFF
                        </Badge>
                      )}
                      {event.type === "IFDP" && (
                        <Badge variant="secondary" className="shrink-0">
                          IFDP
                        </Badge>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Available Features */}
              <Card>
                <CardHeader>
                  <CardTitle>Faculty Opportunities</CardTitle>
                  <CardDescription>Features available in your plan</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {hasFeature("journalEditorOpportunities") && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span>Journal Editor Opportunities</span>
                      </div>
                      <Button variant="ghost" size="sm">
                        Apply <ExternalLink className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {hasFeature("conferenceTrackChair") && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span>Conference Track Chair</span>
                      </div>
                      <Button variant="ghost" size="sm">
                        Apply <ExternalLink className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {hasFeature("publicationFastTrack") && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span>Publication Fast Track</span>
                      </div>
                      <Badge variant="secondary">Available</Badge>
                    </div>
                  )}

                  {!hasFeature("keynoteSpeakerPriority") && (
                    <div className="flex items-center justify-between rounded-lg border border-dashed p-3 opacity-60">
                      <div className="flex items-center gap-3">
                        <Star className="h-5 w-5 text-muted-foreground" />
                        <span>Keynote Speaker Priority</span>
                      </div>
                      <Badge variant="outline">GLOBAL Plan</Badge>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Common tasks and submissions</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <Send className="h-5 w-5" />
                    <span>Submit Paper</span>
                  </Button>
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <FileSearch className="h-5 w-5" />
                    <span>Plagiarism Check</span>
                  </Button>
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <Calendar className="h-5 w-5" />
                    <span>Register for Event</span>
                  </Button>
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <GraduationCap className="h-5 w-5" />
                    <span>Enroll in IFDP</span>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Benefits Tab */}
          <TabsContent value="benefits">
            <BenefitsDashboard
              plan={mockCampusPartner.plan}
              pricingZone={mockCampusPartner.pricingZone}
              benefitUsage={mockBenefitUsage}
              userRole="faculty"
            />
          </TabsContent>

          {/* Publications Tab */}
          <TabsContent value="publications" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>My Publications</CardTitle>
                  <CardDescription>Track your research publications and submissions</CardDescription>
                </div>
                <Button>
                  <Send className="mr-2 h-4 w-4" />
                  Submit New Paper
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockPublications.map((pub) => (
                    <div key={pub.id} className="flex items-start justify-between rounded-lg border p-4">
                      <div className="space-y-1">
                        <h4 className="font-medium">{pub.title}</h4>
                        <p className="text-sm text-muted-foreground">{pub.journal || pub.conference}</p>
                        <p className="text-xs text-muted-foreground">
                          Submitted: {new Date(pub.date).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge
                        variant={
                          pub.status === "PUBLISHED" ? "default" : pub.status === "ACCEPTED" ? "secondary" : "outline"
                        }
                      >
                        {pub.status.replace("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Available Events</CardTitle>
                <CardDescription>Conferences and programs you can register for</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockUpcomingEvents.map((event) => (
                    <div key={event.id} className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-1">
                        <h4 className="font-medium">{event.title}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {new Date(event.date).toLocaleDateString()}
                          <span>•</span>
                          {event.location}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {event.discount && <Badge className="bg-green-500">{event.discount}% OFF</Badge>}
                        <Button size="sm">Register</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Certifications Tab */}
          <TabsContent value="certifications" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Certifications</CardTitle>
                <CardDescription>Certifications earned through IFERP programs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockCertifications.map((cert) => (
                    <div key={cert.id} className="flex items-center justify-between rounded-lg border p-4">
                      <div className="flex items-center gap-4">
                        <div className="rounded-full bg-green-100 p-3">
                          <Award className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <h4 className="font-medium">{cert.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            Issued: {new Date(cert.issueDate).toLocaleDateString()} • Valid until:{" "}
                            {new Date(cert.validUntil).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{cert.status}</Badge>
                        <Button variant="outline" size="sm">
                          Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={mockCampusPartner.plan}
        pricingZone={mockCampusPartner.pricingZone}
      />
    </div>
  )
}

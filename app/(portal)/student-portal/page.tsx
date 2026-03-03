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
  Briefcase,
  Star,
  Building,
  Clock,
  CheckCircle,
  ExternalLink,
  Rocket,
  TrendingUp,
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
const mockStudent = {
  id: "student-1",
  name: "Alex Chen",
  email: "alex.chen@university.edu",
  program: "B.Tech Computer Science",
  yearOfStudy: 3,
  studentId: "2022CSE001",
  avatar: "/male-student-studying.png",
  isActivated: true,
  joinedAt: "2024-08-15",
}

const mockCampusPartner = {
  id: "cp-1",
  institutionName: "University of Technology",
  plan: "RISE" as CampusPlan,
  pricingZone: "ZONE_1" as PricingZone,
  status: "ACTIVE",
  country: "India",
}

const mockBenefitUsage = [
  { benefitType: "PRIME_MEMBERSHIPS" as BenefitType, allocated: 10, used: 6, remaining: 4 },
  { benefitType: "IFDP_SEATS" as BenefitType, allocated: 25, used: 15, remaining: 10 },
  { benefitType: "PLAGIARISM_CHECKS" as BenefitType, allocated: 10, used: 3, remaining: 7 },
  { benefitType: "PAPER_SUBMISSIONS" as BenefitType, allocated: 5, used: 2, remaining: 3 },
  { benefitType: "RESUME_BUILDER_ACCOUNTS" as BenefitType, allocated: 10, used: 1, remaining: 9 },
  { benefitType: "CONFERENCE_DISCOUNTS" as BenefitType, allocated: 5, used: 0, remaining: 5 },
]

const mockAchievements = [
  {
    id: "ach-1",
    title: "Best Paper Award",
    event: "IFERP International Conference 2024",
    date: "2024-10-20",
    type: "PAPER_AWARD",
  },
  {
    id: "ach-2",
    title: "Course Completion - AI Fundamentals",
    event: "IFERP Online Learning",
    date: "2024-09-15",
    type: "COURSE_COMPLETION",
  },
  {
    id: "ach-3",
    title: "Research Contributor Badge",
    event: "Campus Partner Program",
    date: "2024-08-01",
    type: "RESEARCH_CONTRIBUTOR",
  },
]

const mockCourses = [
  {
    id: "course-1",
    title: "Machine Learning Fundamentals",
    progress: 75,
    status: "IN_PROGRESS",
    originalPrice: 99,
    discount: 25,
  },
  {
    id: "course-2",
    title: "Research Paper Writing",
    progress: 100,
    status: "COMPLETED",
    originalPrice: 49,
    discount: 25,
  },
  {
    id: "course-3",
    title: "Data Science with Python",
    progress: 0,
    status: "NOT_STARTED",
    originalPrice: 129,
    discount: 25,
  },
]

const mockUpcomingEvents = [
  {
    id: "event-1",
    title: "IFERP Student Research Symposium",
    date: "2025-01-25",
    location: "Online",
    discount: 5,
  },
  {
    id: "event-2",
    title: "Career Fair - Tech Companies",
    date: "2025-02-10",
    location: "Campus",
    type: "CAREER",
  },
  {
    id: "event-3",
    title: "International Conference on Emerging Tech",
    date: "2025-03-15",
    location: "Singapore",
    discount: 5,
  },
]

const mockPaperSubmissions = [
  {
    id: "paper-1",
    title: "IoT-based Smart Campus Solutions",
    conference: "IFERP Tech Conference 2024",
    status: "ACCEPTED",
    date: "2024-11-10",
  },
  {
    id: "paper-2",
    title: "Blockchain for Academic Credentials",
    conference: "IFERP Innovation Summit 2025",
    status: "UNDER_REVIEW",
    date: "2024-12-05",
  },
]

export default function StudentPortalPage() {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const { hasFeature, getFeatureValue } = useFeatureAccess(mockCampusPartner.plan)

  const courseDiscount = (getFeatureValue("studentCourseDiscount") as number) || 0
  const conferenceDiscount = mockBenefitUsage.find((b) => b.benefitType === "CONFERENCE_DISCOUNTS")?.allocated || 0

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/student-portal" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-lg font-semibold">IFERP Student Portal</span>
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
                    <AvatarImage src={mockStudent.avatar || "/placeholder.svg"} />
                    <AvatarFallback>AC</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline">{mockStudent.name}</span>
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
            <h1 className="text-2xl font-bold">Welcome, {mockStudent.name.split(" ")[0]}!</h1>
            <p className="text-muted-foreground">
              {mockStudent.program} • Year {mockStudent.yearOfStudy} • {mockCampusPartner.institutionName}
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
                <Award className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockAchievements.length}</p>
                <p className="text-sm text-muted-foreground">Achievements</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-green-100 p-3">
                <BookOpen className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockCourses.filter((c) => c.status === "IN_PROGRESS").length}</p>
                <p className="text-sm text-muted-foreground">Active Courses</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-orange-100 p-3">
                <FileText className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockPaperSubmissions.length}</p>
                <p className="text-sm text-muted-foreground">Papers Submitted</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="rounded-full bg-purple-100 p-3">
                <Star className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{courseDiscount}%</p>
                <p className="text-sm text-muted-foreground">Course Discount</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-none">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="benefits">My Benefits</TabsTrigger>
            <TabsTrigger value="courses">Courses</TabsTrigger>
            <TabsTrigger value="papers">Papers</TabsTrigger>
            <TabsTrigger value="achievements">Achievements</TabsTrigger>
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
                        <p className="font-medium">Course Discount</p>
                        <p className="text-sm text-muted-foreground">All IFERP courses</p>
                      </div>
                    </div>
                    <Badge className="bg-green-500">{courseDiscount}% OFF</Badge>
                  </div>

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
                      {event.type === "CAREER" && (
                        <Badge variant="secondary" className="shrink-0">
                          Career
                        </Badge>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Student Opportunities */}
              <Card>
                <CardHeader>
                  <CardTitle>Student Opportunities</CardTitle>
                  <CardDescription>Features available in your plan</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {hasFeature("studentPaperAwards") && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span>Paper Awards Eligibility</span>
                      </div>
                      <Badge variant="secondary">Eligible</Badge>
                    </div>
                  )}

                  {hasFeature("careerCounseling") && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span>Career Counseling</span>
                      </div>
                      <Button variant="ghost" size="sm">
                        Book Session <ExternalLink className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {hasFeature("internshipOpportunities") && (
                    <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span>Internship Opportunities</span>
                      </div>
                      <Button variant="ghost" size="sm">
                        Browse <ExternalLink className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {!hasFeature("conferenceTravelGrants") && (
                    <div className="flex items-center justify-between rounded-lg border border-dashed p-3 opacity-60">
                      <div className="flex items-center gap-3">
                        <Rocket className="h-5 w-5 text-muted-foreground" />
                        <span>Conference Travel Grants</span>
                      </div>
                      <Badge variant="outline">GLOBAL Plan</Badge>
                    </div>
                  )}

                  {!hasFeature("entrepreneurshipFund") && (
                    <div className="flex items-center justify-between rounded-lg border border-dashed p-3 opacity-60">
                      <div className="flex items-center gap-3">
                        <TrendingUp className="h-5 w-5 text-muted-foreground" />
                        <span>Entrepreneurship Fund</span>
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
                  <CardDescription>Common tasks and resources</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <Send className="h-5 w-5" />
                    <span>Submit Paper</span>
                  </Button>
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <FileText className="h-5 w-5" />
                    <span>AI Resume Builder</span>
                  </Button>
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <Calendar className="h-5 w-5" />
                    <span>Register for Event</span>
                  </Button>
                  <Button variant="outline" className="h-auto flex-col gap-2 p-4 bg-transparent">
                    <Briefcase className="h-5 w-5" />
                    <span>View Internships</span>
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
              userRole="student"
            />
          </TabsContent>

          {/* Courses Tab */}
          <TabsContent value="courses" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>My Courses</CardTitle>
                  <CardDescription>Courses you&apos;re enrolled in with {courseDiscount}% discount</CardDescription>
                </div>
                <Button>
                  <BookOpen className="mr-2 h-4 w-4" />
                  Browse Courses
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockCourses.map((course) => (
                    <div key={course.id} className="rounded-lg border p-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h4 className="font-medium">{course.title}</h4>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground line-through">${course.originalPrice}</span>
                            <span className="font-medium text-green-600">
                              ${Math.round(course.originalPrice * (1 - course.discount / 100))}
                            </span>
                            <Badge variant="outline" className="text-xs text-green-600">
                              {course.discount}% OFF
                            </Badge>
                          </div>
                        </div>
                        <Badge
                          variant={
                            course.status === "COMPLETED"
                              ? "default"
                              : course.status === "IN_PROGRESS"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {course.status.replace("_", " ")}
                        </Badge>
                      </div>
                      {course.status !== "NOT_STARTED" && (
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Progress</span>
                            <span>{course.progress}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${course.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Papers Tab */}
          <TabsContent value="papers" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>My Paper Submissions</CardTitle>
                  <CardDescription>Track your research paper submissions</CardDescription>
                </div>
                <Button>
                  <Send className="mr-2 h-4 w-4" />
                  Submit New Paper
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockPaperSubmissions.map((paper) => (
                    <div key={paper.id} className="flex items-start justify-between rounded-lg border p-4">
                      <div className="space-y-1">
                        <h4 className="font-medium">{paper.title}</h4>
                        <p className="text-sm text-muted-foreground">{paper.conference}</p>
                        <p className="text-xs text-muted-foreground">
                          Submitted: {new Date(paper.date).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge
                        variant={
                          paper.status === "ACCEPTED"
                            ? "default"
                            : paper.status === "UNDER_REVIEW"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {paper.status.replace("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Achievements Tab */}
          <TabsContent value="achievements" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Achievements</CardTitle>
                <CardDescription>Awards and recognitions you&apos;ve earned</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockAchievements.map((achievement) => (
                    <div key={achievement.id} className="flex items-center justify-between rounded-lg border p-4">
                      <div className="flex items-center gap-4">
                        <div className="rounded-full bg-yellow-100 p-3">
                          <Award className="h-5 w-5 text-yellow-600" />
                        </div>
                        <div>
                          <h4 className="font-medium">{achievement.title}</h4>
                          <p className="text-sm text-muted-foreground">{achievement.event}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(achievement.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary">{achievement.type.replace("_", " ")}</Badge>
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

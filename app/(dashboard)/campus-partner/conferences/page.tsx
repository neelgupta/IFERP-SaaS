"use client"

import { useState, useEffect } from "react"
import type { CampusPlan, PricingZone, BenefitType } from "@/lib/prisma-types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/components/icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ConferenceRegistrationModal } from "@/components/campus-partner/conference-registration-modal"
import { UpgradeModal } from "@/components/campus-partner/upgrade-modal"
import { useBenefitAllocation, type BenefitUsage } from "@/hooks/use-campus-partner-benefits"
import { toast } from "sonner"

interface Conference {
  id: string
  name: string
  shortName: string
  description: string
  startDate: string
  endDate: string
  location: string
  submissionDeadline: string
  registrationDeadline: string
  status: string
  campusPartnerDiscount?: number
  registeredCount?: number
  submissionsCount?: number
  tracks: Array<{
    id: string
    name: string
  }>
  pricing?: {
    earlyBird: { INR: number; USD: number }
    regular: { INR: number; USD: number }
    late: { INR: number; USD: number }
  }
}

interface Registration {
  id: string
  registrationType: string
  status: string
  registeredAt: string
  discountApplied?: number
  amountPaid?: number
  conference: {
    name: string
    startDate: string
    location: string
  }
  faculty?: {
    name: string
    email: string
  }
  student?: {
    name: string
    email: string
  }
}

const mockCampusPartner = {
  id: "cp-1",
  institutionName: "University of Technology",
  plan: "EXCEL" as CampusPlan,
  pricingZone: "ZONE_1" as PricingZone,
  status: "ACTIVE",
}

const mockBenefitUsage: BenefitUsage[] = [
  { benefitType: "CONFERENCE_DISCOUNTS" as BenefitType, allocated: 10, used: 3, remaining: 7 },
  { benefitType: "PAPER_SUBMISSIONS" as BenefitType, allocated: 10, used: 4, remaining: 6 },
]

const mockFaculty = [
  { id: "f1", name: "Dr. Sarah Johnson", email: "sarah@univ.edu", department: "Computer Science" },
  { id: "f2", name: "Dr. Michael Chen", email: "michael@univ.edu", department: "Electronics" },
  { id: "f3", name: "Dr. Emily Davis", email: "emily@univ.edu", department: "Mathematics" },
]

const mockStudents = [
  { id: "s1", name: "Alex Chen", email: "alex@univ.edu", program: "B.Tech CS" },
  { id: "s2", name: "Priya Sharma", email: "priya@univ.edu", program: "M.Tech AI" },
  { id: "s3", name: "James Wilson", email: "james@univ.edu", program: "PhD Research" },
]

export default function ConferencesPage() {
  const [conferences, setConferences] = useState<Conference[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  const [selectedConference, setSelectedConference] = useState<Conference | null>(null)
  const [showRegistrationModal, setShowRegistrationModal] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [benefitUsage, setBenefitUsage] = useState<BenefitUsage[]>(mockBenefitUsage)

  const { getAllocation } = useBenefitAllocation(mockCampusPartner.plan)
  const conferenceDiscount = getAllocation("CONFERENCE_DISCOUNTS" as BenefitType)

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true)

        // Fetch conferences
        const conferencesRes = await fetch("/api/campus-partner/conferences/discover")
        if (conferencesRes.ok) {
          const data = await conferencesRes.json()
          setConferences(data.conferences || [])
        }
      } catch (error) {
        console.error("Failed to fetch conferences:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const filteredConferences = conferences.filter(
    (conf) =>
      conf.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conf.location.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleRegister = async (data: {
    conferenceId: string
    participantType: "faculty" | "student"
    participantId: string
    originalPrice: number
    discountedPrice: number
    discountApplied: number
  }) => {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Update benefit usage if discount was applied
    if (data.discountApplied > 0) {
      setBenefitUsage((prev) =>
        prev.map((b) =>
          b.benefitType === "CONFERENCE_DISCOUNTS" ? { ...b, used: b.used + 1, remaining: b.remaining - 1 } : b,
        ),
      )
    }

    // Add to registrations
    const participant =
      data.participantType === "faculty"
        ? mockFaculty.find((f) => f.id === data.participantId)
        : mockStudents.find((s) => s.id === data.participantId)

    const conf = conferences.find((c) => c.id === data.conferenceId)

    if (conf && participant) {
      const newRegistration: Registration = {
        id: `reg-${Date.now()}`,
        registrationType: data.participantType.toUpperCase(),
        status: "REGISTERED",
        registeredAt: new Date().toISOString(),
        discountApplied: data.discountApplied,
        amountPaid: data.discountedPrice,
        conference: {
          name: conf.name,
          startDate: conf.startDate,
          location: conf.location,
        },
        ...(data.participantType === "faculty"
          ? { faculty: { name: participant.name, email: participant.email } }
          : { student: { name: participant.name, email: participant.email } }),
      }

      setRegistrations((prev) => [newRegistration, ...prev])
      toast.success("Registration successful!", {
        description: `${participant.name} has been registered for ${conf.name}`,
      })
    }
  }

  const openRegistrationModal = (conference: Conference) => {
    setSelectedConference(conference)
    setShowRegistrationModal(true)
  }

  const discountUsage = benefitUsage.find((b) => b.benefitType === "CONFERENCE_DISCOUNTS")

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Conferences</h1>
          <p className="text-muted-foreground mt-1">Browse and register for upcoming conferences and workshops</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Your discount</p>
            <Badge className="bg-green-500">{conferenceDiscount}% OFF</Badge>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Remaining</p>
            <Badge variant="outline">{discountUsage?.remaining || 0} uses</Badge>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search conferences..."
            className="max-w-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="outline" onClick={() => setSearchQuery("")}>
          <Icons.search className="mr-2 h-4 w-4" />
          {searchQuery ? "Clear" : "Search"}
        </Button>
      </div>

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming Conferences</TabsTrigger>
          <TabsTrigger value="registered">
            My Registrations
            {registrations.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {registrations.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="py-10">
                <div className="flex items-center justify-center">
                  <LoadingSpinner className="h-6 w-6 text-muted-foreground" />
                  <span className="ml-2 text-muted-foreground">Loading conferences...</span>
                </div>
              </CardContent>
            </Card>
          ) : filteredConferences.length === 0 ? (
            <Card>
              <CardContent className="py-10">
                <div className="text-center text-muted-foreground">
                  <Icons.search className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No conferences found</p>
                  {searchQuery && (
                    <Button variant="link" onClick={() => setSearchQuery("")}>
                      Clear search
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            filteredConferences.map((conference) => {
              const submissionDeadline = new Date(conference.submissionDeadline)
              const isEarlyBird = submissionDeadline > new Date()
              const daysUntilDeadline = Math.ceil(
                (submissionDeadline.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24),
              )

              const effectiveDiscount = conference.campusPartnerDiscount || conferenceDiscount

              return (
                <Card key={conference.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CardTitle>{conference.name}</CardTitle>
                          {isEarlyBird && daysUntilDeadline <= 30 && (
                            <Badge variant="destructive">Early Bird - {daysUntilDeadline}d left</Badge>
                          )}
                          <Badge variant="outline">{conference.status}</Badge>
                          {effectiveDiscount > 0 && (
                            <Badge variant="secondary" className="bg-green-100 text-green-700">
                              {effectiveDiscount}% Partner Discount
                              {discountUsage && discountUsage.remaining > 0 && (
                                <span className="ml-1 opacity-70">({discountUsage.remaining} left)</span>
                              )}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
                          <div className="flex items-center gap-1">
                            <Icons.calendar className="h-4 w-4" />
                            {format(new Date(conference.startDate), "MMM d")} -{" "}
                            {format(new Date(conference.endDate), "MMM d, yyyy")}
                          </div>
                          <div className="flex items-center gap-1">
                            <Icons.globe className="h-4 w-4" />
                            {conference.location}
                          </div>
                          {conference.registeredCount !== undefined && conference.registeredCount > 0 && (
                            <div className="flex items-center gap-1">
                              <Icons.users className="h-4 w-4" />
                              {conference.registeredCount} registered
                            </div>
                          )}
                          {conference.submissionsCount !== undefined && conference.submissionsCount > 0 && (
                            <div className="flex items-center gap-1">
                              <Icons.fileText className="h-4 w-4" />
                              {conference.submissionsCount} submissions
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Icons.fileText className="mr-2 h-4 w-4" />
                          Submit Paper
                        </Button>
                        <Button size="sm" onClick={() => openRegistrationModal(conference)}>
                          <Icons.calendar className="mr-2 h-4 w-4" />
                          Register
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">{conference.description}</p>
                    {conference.tracks.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-muted-foreground">Tracks:</span>
                        {conference.tracks.map((track) => (
                          <Badge key={track.id} variant="outline" className="text-xs">
                            {track.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })
          )}
        </TabsContent>

        <TabsContent value="registered">
          <Card>
            <CardHeader>
              <CardTitle>Registered Conferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {registrations.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <Icons.calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No conference registrations yet</p>
                  <p className="text-sm mt-1">Register for conferences using your campus partner benefits</p>
                </div>
              ) : (
                registrations.map((registration) => (
                  <div key={registration.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="rounded-lg bg-green-100 p-2">
                        <Icons.fileCheck className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{registration.conference.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(registration.conference.startDate), "MMM d, yyyy")} •{" "}
                          {registration.conference.location}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Registered: {format(new Date(registration.registeredAt), "MMM d, yyyy")}
                          {registration.faculty && ` • Faculty: ${registration.faculty.name}`}
                          {registration.student && ` • Student: ${registration.student.name}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {registration.discountApplied && registration.discountApplied > 0 && (
                        <Badge variant="outline" className="text-green-600">
                          {registration.discountApplied}% saved
                        </Badge>
                      )}
                      {registration.amountPaid !== undefined && (
                        <Badge variant="secondary">${registration.amountPaid.toFixed(2)}</Badge>
                      )}
                      <Badge variant={registration.status === "REGISTERED" ? "default" : "secondary"}>
                        {registration.status}
                      </Badge>
                      <Button variant="ghost" size="sm">
                        <Icons.arrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {selectedConference && (
        <ConferenceRegistrationModal
          open={showRegistrationModal}
          onOpenChange={setShowRegistrationModal}
          conference={selectedConference}
          plan={mockCampusPartner.plan}
          benefitUsage={benefitUsage}
          faculty={mockFaculty}
          students={mockStudents}
          onRegister={handleRegister}
        />
      )}

      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlan={mockCampusPartner.plan}
        pricingZone={mockCampusPartner.pricingZone}
      />
    </div>
  )
}

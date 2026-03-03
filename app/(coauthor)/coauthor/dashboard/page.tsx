"use client"

import React, { Suspense } from "react"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import {
  Loader2,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Download,
  CreditCard,
  Ticket,
  Award,
  MessageSquare,
  User,
  LogOut,
  ChevronRight,
  Calendar,
  MapPin,
} from "lucide-react"

interface Submission {
  id: string
  paperId: string
  title: string
  abstract: string
  status: string
  submissionType: string
  createdAt: string
  conference: {
    id: string
    name: string
    startDate: string
    endDate: string
    venue: string
  }
  track: {
    id: string
    name: string
  }
  authors: Array<{
    id: string
    firstName: string
    lastName: string
    email: string
    role: string
    isCorresponding: boolean
  }>
}

interface AuthorInfo {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  canMakePayment: boolean
  canViewCertificate: boolean
  submissionId: string
}

interface PassInfo {
  id: string
  passNumber: string
  status: string
  issuedAt: string
}

interface CertificateInfo {
  id: string
  type: string
  certificateNumber: string
  issuedAt: string
  downloadUrl: string
}

interface PaymentInfo {
  id: string
  amount: number
  currency: string
  status: string
  paidAt: string
}

interface Branding {
  brandName: string
  logoUrl: string | null
  primaryColor: string
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  DRAFT: { label: "Draft", color: "bg-slate-100 text-slate-700", icon: <FileText className="h-4 w-4" /> },
  SUBMITTED: { label: "Submitted", color: "bg-blue-100 text-blue-700", icon: <Clock className="h-4 w-4" /> },
  UNDER_REVIEW: { label: "Under Review", color: "bg-yellow-100 text-yellow-700", icon: <Clock className="h-4 w-4" /> },
  REVISION_REQUESTED: { label: "Revision Requested", color: "bg-orange-100 text-orange-700", icon: <AlertCircle className="h-4 w-4" /> },
  ACCEPTED: { label: "Accepted", color: "bg-green-100 text-green-700", icon: <CheckCircle className="h-4 w-4" /> },
  REJECTED: { label: "Rejected", color: "bg-red-100 text-red-700", icon: <AlertCircle className="h-4 w-4" /> },
  PUBLISHED: { label: "Published", color: "bg-emerald-100 text-emerald-700", icon: <CheckCircle className="h-4 w-4" /> },
}

function CoAuthorDashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const submissionId = searchParams.get("submission")

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [author, setAuthor] = useState<AuthorInfo | null>(null)
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [pass, setPass] = useState<PassInfo | null>(null)
  const [certificate, setCertificate] = useState<CertificateInfo | null>(null)
  const [payment, setPayment] = useState<PaymentInfo | null>(null)
  const [branding, setBranding] = useState<Branding>({
    brandName: "IFERP",
    logoUrl: null,
    primaryColor: "#16a34a",
  })

  useEffect(() => {
    async function fetchBranding() {
      try {
        const response = await fetch("/api/public/branding")
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.branding) {
            setBranding({
              brandName: data.branding.brandName || "IFERP",
              logoUrl: data.branding.logoUrl,
              primaryColor: data.branding.primaryColor || "#16a34a",
            })
          }
        }
      } catch (err) {
        console.error("Error fetching branding:", err)
      }
    }
    fetchBranding()
  }, [])

  useEffect(() => {
    async function fetchDashboardData() {
      const sessionToken = localStorage.getItem("coauthor_session")

      if (!sessionToken) {
        router.push("/login?message=Please log in to continue")
        return
      }

      try {
        const response = await fetch("/api/coauthor/dashboard", {
          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },
        })

        if (!response.ok) {
          if (response.status === 401) {
            localStorage.removeItem("coauthor_session")
            router.push("/login?message=Session expired. Please log in again")
            return
          }
          throw new Error("Failed to fetch dashboard data")
        }

        const data = await response.json()
        setAuthor(data.author)
        setSubmission(data.submission)
        setPass(data.pass)
        setCertificate(data.certificate)
        setPayment(data.payment)
      } catch (err) {
        setError("Failed to load dashboard data")
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [router, submissionId])

  const handleLogout = () => {
    localStorage.removeItem("coauthor_session")
    router.push("/")
  }

  const handlePayment = async () => {
    // Redirect to payment page
    router.push(`/coauthor/payment?submission=${submission?.id}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <h2 className="text-xl font-semibold">Error</h2>
              <p className="text-muted-foreground">{error}</p>
              <Button onClick={() => window.location.reload()}>Try Again</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const status = statusConfig[submission?.status || "SUBMITTED"] || statusConfig.SUBMITTED

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {branding.logoUrl ? (
              <Image
                src={branding.logoUrl || "/placeholder.svg"}
                alt={branding.brandName}
                width={120}
                height={32}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <span className="font-bold text-xl">{branding.brandName}</span>
            )}
            <Badge variant="secondary" className="hidden sm:inline-flex">
              Co-Author Portal
            </Badge>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span>{author?.firstName} {author?.lastName}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Paper Info Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{submission?.paperId}</Badge>
                  <Badge className={status.color}>
                    {status.icon}
                    <span className="ml-1">{status.label}</span>
                  </Badge>
                </div>
                <CardTitle className="text-xl">{submission?.title}</CardTitle>
                <CardDescription>
                  Your role: <span className="font-medium capitalize">{author?.role?.toLowerCase().replace("_", " ")}</span>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-muted-foreground">Conference</h4>
                <p className="font-medium">{submission?.conference?.name}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {submission?.conference?.startDate ? new Date(submission.conference.startDate).toLocaleDateString() : "TBD"}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {submission?.conference?.venue || "TBD"}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-muted-foreground">Track</h4>
                <p className="font-medium">{submission?.track?.name}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="authors">Authors</TabsTrigger>
            {author?.canMakePayment && <TabsTrigger value="payment">Payment</TabsTrigger>}
            {author?.canViewCertificate && <TabsTrigger value="certificate">Certificate</TabsTrigger>}
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Status Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Submission Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  <TimelineItem
                    title="Paper Submitted"
                    description="Your paper has been submitted for review"
                    date={submission?.createdAt}
                    completed={true}
                  />
                  <TimelineItem
                    title="Under Review"
                    description="Paper is being reviewed by experts"
                    completed={["UNDER_REVIEW", "REVISION_REQUESTED", "ACCEPTED", "PUBLISHED"].includes(submission?.status || "")}
                  />
                  <TimelineItem
                    title="Review Complete"
                    description="Reviews have been submitted"
                    completed={["ACCEPTED", "REJECTED", "PUBLISHED"].includes(submission?.status || "")}
                  />
                  <TimelineItem
                    title="Decision"
                    description={submission?.status === "ACCEPTED" ? "Paper accepted!" : submission?.status === "REJECTED" ? "Paper not accepted" : "Awaiting decision"}
                    completed={["ACCEPTED", "REJECTED", "PUBLISHED"].includes(submission?.status || "")}
                    isLast
                  />
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid gap-4 md:grid-cols-3">
              {submission?.status === "ACCEPTED" && !payment && author?.canMakePayment && (
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className="p-3 bg-green-100 rounded-full">
                        <CreditCard className="h-6 w-6 text-green-600" />
                      </div>
                      <h3 className="font-semibold">Complete Registration</h3>
                      <p className="text-sm text-muted-foreground">Pay registration fee to confirm your participation</p>
                      <Button onClick={handlePayment} className="mt-2">
                        Pay Now
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {pass && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className="p-3 bg-blue-100 rounded-full">
                        <Ticket className="h-6 w-6 text-blue-600" />
                      </div>
                      <h3 className="font-semibold">Conference Pass</h3>
                      <p className="text-sm text-muted-foreground">Pass #{pass.passNumber}</p>
                      <Button variant="outline">
                        <Download className="h-4 w-4 mr-2" />
                        Download Pass
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {certificate && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className="p-3 bg-amber-100 rounded-full">
                        <Award className="h-6 w-6 text-amber-600" />
                      </div>
                      <h3 className="font-semibold">Certificate</h3>
                      <p className="text-sm text-muted-foreground">Certificate #{certificate.certificateNumber}</p>
                      <Button variant="outline" asChild>
                        <a href={certificate.downloadUrl} download>
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Abstract */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Abstract</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">{submission?.abstract}</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="authors" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Authors</CardTitle>
                <CardDescription>All authors listed on this paper</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {submission?.authors?.map((auth, index) => (
                    <div key={auth.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-medium text-primary">
                            {auth.firstName?.[0]}{auth.lastName?.[0]}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">
                            {auth.firstName} {auth.lastName}
                            {auth.isCorresponding && (
                              <Badge variant="outline" className="ml-2 text-xs">Corresponding</Badge>
                            )}
                          </p>
                          <p className="text-sm text-muted-foreground">{auth.email}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="capitalize">
                        {auth.role?.toLowerCase().replace("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {author?.canMakePayment && (
            <TabsContent value="payment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Payment Status</CardTitle>
                </CardHeader>
                <CardContent>
                  {payment ? (
                    <div className="space-y-4">
                      <Alert className="bg-green-50 border-green-200">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-800">
                          Payment completed successfully on {new Date(payment.paidAt).toLocaleDateString()}
                        </AlertDescription>
                      </Alert>
                      <div className="grid gap-2">
                        <div className="flex justify-between py-2 border-b">
                          <span className="text-muted-foreground">Amount Paid</span>
                          <span className="font-medium">{payment.currency} {payment.amount}</span>
                        </div>
                        <div className="flex justify-between py-2 border-b">
                          <span className="text-muted-foreground">Status</span>
                          <Badge className="bg-green-100 text-green-700">{payment.status}</Badge>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="font-semibold mb-2">No Payment Made</h3>
                      <p className="text-muted-foreground mb-4">Complete your registration by making the payment</p>
                      {submission?.status === "ACCEPTED" && (
                        <Button onClick={handlePayment}>
                          <CreditCard className="h-4 w-4 mr-2" />
                          Make Payment
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {author?.canViewCertificate && (
            <TabsContent value="certificate" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Certificate</CardTitle>
                </CardHeader>
                <CardContent>
                  {certificate ? (
                    <div className="text-center py-8">
                      <Award className="h-16 w-16 mx-auto text-amber-500 mb-4" />
                      <h3 className="font-semibold text-lg mb-2">Certificate Available</h3>
                      <p className="text-muted-foreground mb-4">
                        Certificate #{certificate.certificateNumber}<br />
                        Issued on {new Date(certificate.issuedAt).toLocaleDateString()}
                      </p>
                      <Button asChild>
                        <a href={certificate.downloadUrl} download>
                          <Download className="h-4 w-4 mr-2" />
                          Download Certificate
                        </a>
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Award className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="font-semibold mb-2">Certificate Not Available</h3>
                      <p className="text-muted-foreground">
                        Certificates will be available after the conference
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  )
}

function TimelineItem({
  title,
  description,
  date,
  completed,
  isLast = false,
}: {
  title: string
  description: string
  date?: string
  completed: boolean
  isLast?: boolean
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center ${
            completed ? "bg-green-100" : "bg-slate-100"
          }`}
        >
          {completed ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <Clock className="h-5 w-5 text-slate-400" />
          )}
        </div>
        {!isLast && (
          <div className={`w-0.5 h-full min-h-8 ${completed ? "bg-green-200" : "bg-slate-200"}`} />
        )}
      </div>
      <div className="pb-4">
        <p className={`font-medium ${completed ? "text-foreground" : "text-muted-foreground"}`}>
          {title}
        </p>
        <p className="text-sm text-muted-foreground">{description}</p>
        {date && (
          <p className="text-xs text-muted-foreground mt-1">
            {new Date(date).toLocaleDateString()}
          </p>
        )}
      </div>
    </div>
  )
}

export default function CoAuthorDashboardPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <CoAuthorDashboardContent />
    </Suspense>
  )
}

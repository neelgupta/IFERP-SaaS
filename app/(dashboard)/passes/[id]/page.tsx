"use client"

import { useEffect, useState, use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  Download, 
  Mail, 
  MessageCircle, 
  Calendar, 
  MapPin, 
  User, 
  QrCode,
  ArrowLeft,
  CheckCircle2,
  Loader2
} from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

interface ConferencePass {
  id: string
  qrCode: string
  recipientName: string
  recipientEmail: string
  recipientPhone: string | null
  recipientWhatsapp: string | null
  passType: string
  isPaid: boolean
  issuedAt: string
  submissionTitle: string | null
  conferenceName: string
  conferenceStartDate: string | null
  conferenceEndDate: string | null
  conferenceVenue: string | null
  conferenceCity: string | null
  emailSentAt: string | null
  whatsappSentAt: string | null
}

export default function PassViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [pass, setPass] = useState<ConferencePass | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState<"email" | "whatsapp" | null>(null)

  useEffect(() => {
    fetchPass()
  }, [id])

  const fetchPass = async () => {
    try {
      const response = await fetch(`/api/passes/${id}`)
      if (!response.ok) throw new Error("Pass not found")
      const data = await response.json()
      setPass(data.pass)
    } catch (error) {
      console.error("Error fetching pass:", error)
      toast.error("Failed to load pass")
    } finally {
      setLoading(false)
    }
  }

  const handleSendEmail = async () => {
    if (!pass) return
    setSending("email")
    try {
      const response = await fetch(`/api/passes/${id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "email" }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      toast.success(data.message)
      fetchPass() // Refresh to update sent status
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to send email")
    } finally {
      setSending(null)
    }
  }

  const handleSendWhatsApp = async () => {
    if (!pass) return
    
    if (!pass.recipientWhatsapp) {
      toast.error("WhatsApp number not provided")
      return
    }
    
    setSending("whatsapp")
    try {
      const response = await fetch(`/api/passes/${id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "whatsapp" }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      
      // Open WhatsApp link in new tab
      if (data.whatsappLink) {
        window.open(data.whatsappLink, "_blank")
      }
      toast.success("WhatsApp opened")
      fetchPass()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to send via WhatsApp")
    } finally {
      setSending(null)
    }
  }

  const handleDownload = () => {
    // Generate downloadable pass (would typically create a PDF)
    toast.info("Download feature coming soon")
  }

  const formatDate = (date: string | null) => {
    if (!date) return "TBA"
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const getPassTypeBadge = (type: string) => {
    switch (type) {
      case "author":
        return <Badge className="bg-primary">Author</Badge>
      case "coauthor":
        return <Badge variant="secondary">Co-Author</Badge>
      case "attendee":
        return <Badge variant="outline">Attendee</Badge>
      default:
        return <Badge variant="outline">{type}</Badge>
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!pass) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-muted-foreground">Pass not found</p>
        <Button asChild variant="outline">
          <Link href="/submissions">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Submissions
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4">
      <Button asChild variant="ghost" className="mb-6">
        <Link href="/submissions">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Submissions
        </Link>
      </Button>

      <Card className="overflow-hidden">
        {/* Header */}
        <div className="bg-primary text-primary-foreground p-6 text-center">
          <h1 className="text-2xl font-bold mb-2">Conference Pass</h1>
          <p className="opacity-90">{pass.conferenceName}</p>
        </div>

        <CardContent className="p-6 space-y-6">
          {/* QR Code Section */}
          <div className="flex flex-col items-center py-6 bg-muted/30 rounded-lg">
            <div className="w-48 h-48 bg-white border-2 border-dashed border-muted-foreground/30 rounded-lg flex items-center justify-center mb-4">
              <QrCode className="h-32 w-32 text-muted-foreground/50" />
            </div>
            <p className="font-mono text-lg font-semibold tracking-wider">{pass.qrCode}</p>
            <p className="text-sm text-muted-foreground mt-1">Scan at registration desk</p>
          </div>

          <Separator />

          {/* Recipient Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-muted-foreground" />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">Attendee Name</p>
                <p className="font-semibold">{pass.recipientName}</p>
              </div>
              {getPassTypeBadge(pass.passType)}
            </div>

            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{pass.recipientEmail}</p>
              </div>
            </div>

            {pass.submissionTitle && (
              <div className="flex items-start gap-3">
                <QrCode className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Paper Title</p>
                  <p className="font-medium">{pass.submissionTitle}</p>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Conference Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Conference Dates</p>
                <p className="font-medium">
                  {formatDate(pass.conferenceStartDate)}
                  {pass.conferenceEndDate && pass.conferenceEndDate !== pass.conferenceStartDate && (
                    <> - {formatDate(pass.conferenceEndDate)}</>
                  )}
                </p>
              </div>
            </div>

            {(pass.conferenceVenue || pass.conferenceCity) && (
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Venue</p>
                  <p className="font-medium">
                    {[pass.conferenceVenue, pass.conferenceCity].filter(Boolean).join(", ")}
                  </p>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Delivery Status */}
          <div className="flex items-center gap-4 text-sm">
            {pass.emailSentAt && (
              <div className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                <span>Email sent</span>
              </div>
            )}
            {pass.whatsappSentAt && (
              <div className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                <span>WhatsApp sent</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
            <Button onClick={handleDownload} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
            
            <Button 
              onClick={handleSendEmail} 
              variant="outline"
              disabled={sending === "email"}
            >
              {sending === "email" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Mail className="h-4 w-4 mr-2" />
              )}
              Email
            </Button>
            
            <Button 
              onClick={handleSendWhatsApp} 
              variant="outline"
              disabled={sending === "whatsapp" || !pass.recipientWhatsapp}
              title={!pass.recipientWhatsapp ? "WhatsApp number not provided" : ""}
            >
              {sending === "whatsapp" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <MessageCircle className="h-4 w-4 mr-2" />
              )}
              WhatsApp
            </Button>
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground mt-6">
        Issued on {new Date(pass.issuedAt).toLocaleDateString()}
      </p>
    </div>
  )
}

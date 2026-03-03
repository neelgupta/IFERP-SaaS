"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Clock, CheckCircle, XCircle, AlertTriangle, FileText, Calendar, Inbox, Timer } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Invitation {
  id: string
  paperId: string
  paperTitle: string
  paperAbstract: string
  conference: string
  track: string
  type: string
  keywords: string[]
  invitedAt: string
  expiresAt: string
  status: "pending" | "accepted" | "declined" | "expired"
}

// Mock data for invitations
const mockInvitations: Invitation[] = [
  {
    id: "inv-001",
    paperId: "2024-01-15-000010",
    paperTitle: "Deep Learning Approaches for Climate Change Prediction Models",
    paperAbstract:
      "This paper presents novel deep learning architectures specifically designed for climate change prediction, incorporating temporal attention mechanisms and multi-scale feature extraction...",
    conference: "ICML 2024",
    track: "Machine Learning",
    type: "Full Paper",
    keywords: ["deep learning", "climate change", "prediction models", "attention mechanisms"],
    invitedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    expiresAt: new Date(Date.now() + 22 * 60 * 60 * 1000).toISOString(), // 22 hours from now
    status: "pending",
  },
  {
    id: "inv-002",
    paperId: "2024-01-15-000011",
    paperTitle: "Blockchain-Based Academic Credential Verification System",
    paperAbstract:
      "We propose a decentralized system for verifying academic credentials using blockchain technology, ensuring immutability and transparency in the verification process...",
    conference: "IEEE Blockchain 2024",
    track: "Distributed Systems",
    type: "Full Paper",
    keywords: ["blockchain", "credentials", "verification", "decentralized"],
    invitedAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(), // 20 hours ago
    expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
    status: "pending",
  },
  {
    id: "inv-003",
    paperId: "2024-01-15-000012",
    paperTitle: "Natural Language Processing for Medical Diagnosis Support",
    paperAbstract:
      "This research explores the application of transformer-based NLP models in supporting medical diagnosis through analysis of clinical notes and patient records...",
    conference: "ACL 2024",
    track: "NLP Applications",
    type: "Short Paper",
    keywords: ["NLP", "medical diagnosis", "transformers", "clinical notes"],
    invitedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(), // 48 hours ago
    expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // expired 24 hours ago
    status: "expired",
  },
  {
    id: "inv-004",
    paperId: "2024-01-15-000013",
    paperTitle: "Quantum Computing Applications in Cryptography",
    paperAbstract:
      "An exploration of quantum computing applications for next-generation cryptographic systems and their implications for data security...",
    conference: "QIP 2024",
    track: "Quantum Computing",
    type: "Full Paper",
    keywords: ["quantum computing", "cryptography", "security"],
    invitedAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    status: "accepted",
  },
  {
    id: "inv-005",
    paperId: "2024-01-15-000014",
    paperTitle: "Federated Learning for Privacy-Preserving Healthcare Analytics",
    paperAbstract:
      "A comprehensive study on implementing federated learning techniques to enable collaborative healthcare analytics while preserving patient privacy...",
    conference: "MICCAI 2024",
    track: "Healthcare AI",
    type: "Full Paper",
    keywords: ["federated learning", "privacy", "healthcare", "analytics"],
    invitedAt: new Date(Date.now() - 96 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    status: "declined",
  },
]

function CountdownTimer({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState<string>("")
  const [isUrgent, setIsUrgent] = useState(false)

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date().getTime()
      const expiry = new Date(expiresAt).getTime()
      const difference = expiry - now

      if (difference <= 0) {
        setTimeLeft("Expired")
        setIsUrgent(true)
        return
      }

      const hours = Math.floor(difference / (1000 * 60 * 60))
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((difference % (1000 * 60)) / 1000)

      setIsUrgent(hours < 4)
      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`)
    }

    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)

    return () => clearInterval(timer)
  }, [expiresAt])

  return (
    <div className={`flex items-center gap-1.5 text-sm font-medium ${isUrgent ? "text-red-600" : "text-amber-600"}`}>
      <Timer className="h-4 w-4" />
      <span>{timeLeft}</span>
    </div>
  )
}

export function ReviewerInvitations({ userId }: { userId: string }) {
  const [invitations, setInvitations] = useState<Invitation[]>(mockInvitations)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("pending")
  const { toast } = useToast()

  const pendingInvitations = invitations.filter((i) => i.status === "pending")
  const expiredInvitations = invitations.filter((i) => i.status === "expired")
  const acceptedInvitations = invitations.filter((i) => i.status === "accepted")
  const declinedInvitations = invitations.filter((i) => i.status === "declined")

  const handleAccept = async (invitationId: string) => {
    setLoading(true)
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? { ...inv, status: "accepted" as const } : inv)),
      )

      toast({
        title: "Invitation Accepted",
        description: "The paper has been added to your assignments.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to accept invitation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDecline = async (invitationId: string) => {
    if (!confirm("Are you sure you want to decline this review invitation?")) {
      return
    }

    setLoading(true)
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? { ...inv, status: "declined" as const } : inv)),
      )

      toast({
        title: "Invitation Declined",
        description: "You have declined the review invitation.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to decline invitation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: Invitation["status"]) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            Pending
          </Badge>
        )
      case "accepted":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            Accepted
          </Badge>
        )
      case "declined":
        return (
          <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
            Declined
          </Badge>
        )
      case "expired":
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            Expired
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Review Invitations</h1>
        <p className="text-muted-foreground">Manage your pending review invitations. You have 24 hours to respond.</p>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingInvitations.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting response</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Accepted</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{acceptedInvitations.length}</div>
            <p className="text-xs text-muted-foreground">Added to assignments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Declined</CardTitle>
            <XCircle className="h-4 w-4 text-gray-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{declinedInvitations.length}</div>
            <p className="text-xs text-muted-foreground">Not accepted</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Expired</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{expiredInvitations.length}</div>
            <p className="text-xs text-muted-foreground">Timed out</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">Pending ({pendingInvitations.length})</TabsTrigger>
          <TabsTrigger value="accepted">Accepted ({acceptedInvitations.length})</TabsTrigger>
          <TabsTrigger value="declined">Declined ({declinedInvitations.length})</TabsTrigger>
          <TabsTrigger value="expired">Expired ({expiredInvitations.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          {pendingInvitations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Inbox className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium">No Pending Invitations</h3>
                <p className="text-muted-foreground">You don't have any pending review invitations at the moment.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingInvitations.map((invitation) => (
                <Card key={invitation.id} className="border-amber-200">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <CardTitle className="text-lg">{invitation.paperTitle}</CardTitle>
                        </div>
                        <CardDescription>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline">{invitation.conference}</Badge>
                            <Badge variant="secondary">{invitation.track}</Badge>
                            <Badge variant="secondary">{invitation.type}</Badge>
                          </div>
                        </CardDescription>
                      </div>
                      <div className="text-right space-y-1">
                        <CountdownTimer expiresAt={invitation.expiresAt} />
                        <p className="text-xs text-muted-foreground">Time remaining</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium mb-2">Abstract</h4>
                        <p className="text-sm text-muted-foreground line-clamp-3">{invitation.paperAbstract}</p>
                      </div>

                      {invitation.keywords.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Keywords</h4>
                          <div className="flex flex-wrap gap-1">
                            {invitation.keywords.map((keyword, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        Invited: {new Date(invitation.invitedAt).toLocaleString()}
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t">
                        <Button onClick={() => handleAccept(invitation.id)} disabled={loading}>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Accept Invitation
                        </Button>
                        <Button variant="outline" onClick={() => handleDecline(invitation.id)} disabled={loading}>
                          <XCircle className="h-4 w-4 mr-2" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="accepted" className="mt-4">
          {acceptedInvitations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium">No Accepted Invitations</h3>
                <p className="text-muted-foreground">You haven't accepted any invitations yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {acceptedInvitations.map((invitation) => (
                <Card key={invitation.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{invitation.paperTitle}</CardTitle>
                        <CardDescription>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline">{invitation.conference}</Badge>
                            <Badge variant="secondary">{invitation.track}</Badge>
                            {getStatusBadge(invitation.status)}
                          </div>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      This paper has been added to your review assignments.
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="declined" className="mt-4">
          {declinedInvitations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <XCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium">No Declined Invitations</h3>
                <p className="text-muted-foreground">You haven't declined any invitations.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {declinedInvitations.map((invitation) => (
                <Card key={invitation.id} className="opacity-75">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{invitation.paperTitle}</CardTitle>
                        <CardDescription>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline">{invitation.conference}</Badge>
                            <Badge variant="secondary">{invitation.track}</Badge>
                            {getStatusBadge(invitation.status)}
                          </div>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="expired" className="mt-4">
          {expiredInvitations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium">No Expired Invitations</h3>
                <p className="text-muted-foreground">None of your invitations have expired.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {expiredInvitations.map((invitation) => (
                <Card key={invitation.id} className="border-red-200 bg-red-50/30">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">{invitation.paperTitle}</CardTitle>
                        <CardDescription>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline">{invitation.conference}</Badge>
                            <Badge variant="secondary">{invitation.track}</Badge>
                            {getStatusBadge(invitation.status)}
                          </div>
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-red-600">
                      This invitation expired on {new Date(invitation.expiresAt).toLocaleString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

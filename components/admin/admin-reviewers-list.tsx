"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Search, MoreHorizontal, Mail, UserPlus, Star } from "lucide-react"
import { formatDate } from "@/lib/date-utils"
import { mockReviewers, mockInvitations } from "@/lib/data/admin-reviewers-stats"

interface Reviewer {
  id: string
  firstName: string | null
  lastName: string | null
  email: string
  reviewerProfile: {
    expertise: string[]
    currentWorkload: number
    maxAssignments: number
    totalReviews: number
    avgRating: number | null
    isAvailable: boolean
  } | null
  _count: {
    reviews: number
  }
}

interface Invitation {
  id: string
  email: string
  status: string
  expiresAt: string
  createdAt: string
}

export function AdminReviewersList() {
  const router = useRouter()
  const [reviewers, setReviewers] = useState<Reviewer[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteMessage, setInviteMessage] = useState("")
  const [inviting, setInviting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [reviewersRes, invitationsRes] = await Promise.all([
        fetch("/api/admin/reviewers"),
        fetch("/api/admin/reviewers/invitations"),
      ])

      if (reviewersRes.ok) {
        const data = await reviewersRes.json()
        setReviewers(data.reviewers?.length > 0 ? data.reviewers : mockReviewers)
      } else {
        setReviewers(mockReviewers)
      }

      if (invitationsRes.ok) {
        const data = await invitationsRes.json()
        setInvitations(data.invitations?.length > 0 ? data.invitations : mockInvitations)
      } else {
        setInvitations(mockInvitations)
      }
    } catch (error) {
      console.error("Failed to fetch data:", error)
      setReviewers(mockReviewers)
      setInvitations(mockInvitations)
    } finally {
      setLoading(false)
    }
  }

  const filteredReviewers = reviewers.filter((r) => {
    if (!search) return true
    const searchLower = search.toLowerCase()
    return (
      r.firstName?.toLowerCase().includes(searchLower) ||
      r.lastName?.toLowerCase().includes(searchLower) ||
      r.email.toLowerCase().includes(searchLower)
    )
  })

  const handleInvite = async () => {
    if (!inviteEmail) return

    setInviting(true)
    try {
      const response = await fetch("/api/admin/reviewers/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, message: inviteMessage }),
      })

      if (response.ok) {
        setInviteDialogOpen(false)
        setInviteEmail("")
        setInviteMessage("")
        fetchData()
      }
    } catch (error) {
      console.error("Failed to send invitation:", error)
    } finally {
      setInviting(false)
    }
  }

  const stats = {
    total: reviewers.length,
    available: reviewers.filter((r) => r.reviewerProfile?.isAvailable).length,
    overloaded: reviewers.filter(
      (r) => r.reviewerProfile && r.reviewerProfile.currentWorkload >= r.reviewerProfile.maxAssignments,
    ).length,
    avgRating:
      reviewers.reduce((sum, r) => sum + (r.reviewerProfile?.avgRating || 0), 0) /
        reviewers.filter((r) => r.reviewerProfile?.avgRating).length || 0,
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reviewer Management</h1>
          <p className="text-muted-foreground">Manage reviewers and track their workload</p>
        </div>
        <Button onClick={() => setInviteDialogOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Invite Reviewer
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Reviewers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Available</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.available}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">At Capacity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.overloaded}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Rating</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-1">
              {stats.avgRating.toFixed(1)}
              <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="reviewers">
        <TabsList>
          <TabsTrigger value="reviewers">Active Reviewers</TabsTrigger>
          <TabsTrigger value="invitations">Pending Invitations</TabsTrigger>
        </TabsList>

        <TabsContent value="reviewers" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Reviewers</CardTitle>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search reviewers..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reviewer</TableHead>
                    <TableHead>Expertise</TableHead>
                    <TableHead>Workload</TableHead>
                    <TableHead>Total Reviews</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredReviewers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No reviewers found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredReviewers.map((reviewer) => (
                      <TableRow key={reviewer.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              {reviewer.firstName} {reviewer.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">{reviewer.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {reviewer.reviewerProfile?.expertise?.slice(0, 2).map((e, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {e}
                              </Badge>
                            ))}
                            {(reviewer.reviewerProfile?.expertise?.length || 0) > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{(reviewer.reviewerProfile?.expertise?.length || 0) - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="w-24">
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span>
                                {reviewer.reviewerProfile?.currentWorkload || 0}/
                                {reviewer.reviewerProfile?.maxAssignments || 5}
                              </span>
                            </div>
                            <Progress
                              value={
                                ((reviewer.reviewerProfile?.currentWorkload || 0) /
                                  (reviewer.reviewerProfile?.maxAssignments || 5)) *
                                100
                              }
                            />
                          </div>
                        </TableCell>
                        <TableCell>{reviewer.reviewerProfile?.totalReviews || 0}</TableCell>
                        <TableCell>
                          {reviewer.reviewerProfile?.avgRating ? (
                            <div className="flex items-center gap-1">
                              {reviewer.reviewerProfile.avgRating.toFixed(1)}
                              <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            </div>
                          ) : (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={reviewer.reviewerProfile?.isAvailable ? "default" : "secondary"}>
                            {reviewer.reviewerProfile?.isAvailable ? "Available" : "Unavailable"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => router.push(`/admin/reviewers/${reviewer.id}`)}>
                                View Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <a href={`mailto:${reviewer.email}`}>
                                  <Mail className="h-4 w-4 mr-2" />
                                  Send Email
                                </a>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => router.push(`/admin/reviewers/${reviewer.id}/assignments`)}
                              >
                                View Assignments
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invitations" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Invitations</CardTitle>
              <CardDescription>Track reviewer invitation status</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No pending invitations
                      </TableCell>
                    </TableRow>
                  ) : (
                    invitations.map((invitation) => (
                      <TableRow key={invitation.id}>
                        <TableCell>{invitation.email}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              invitation.status === "ACCEPTED"
                                ? "default"
                                : invitation.status === "DECLINED"
                                  ? "destructive"
                                  : invitation.status === "EXPIRED"
                                    ? "secondary"
                                    : "outline"
                            }
                          >
                            {invitation.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(new Date(invitation.createdAt))}</TableCell>
                        <TableCell>{formatDate(new Date(invitation.expiresAt))}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Invite Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Reviewer</DialogTitle>
            <DialogDescription>Send an invitation email to join as a reviewer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Email Address</Label>
              <Input
                type="email"
                placeholder="reviewer@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div>
              <Label>Personal Message (optional)</Label>
              <Textarea
                placeholder="Add a personal message to the invitation..."
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleInvite} disabled={!inviteEmail || inviting}>
              {inviting ? "Sending..." : "Send Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

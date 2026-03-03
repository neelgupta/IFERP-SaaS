"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Search, UserPlus, Mail, Star, CheckCircle, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import useSWR from "swr"

interface Reviewer {
  id: string
  name: string
  email: string
  expertise: string[]
  activeAssignments: number
  maxAssignments: number
  completedReviews: number
  avgRating: number | null
  status: "available" | "busy" | "unavailable"
  lastActive: string
}

interface ReviewerStats {
  total: number
  available: number
  busy: number
  unavailable: number
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function ReviewerManagement() {
  const [search, setSearch] = useState("")
  const [inviteDialog, setInviteDialog] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteMessage, setInviteMessage] = useState("")
  const [isInviting, setIsInviting] = useState(false)
  const { toast } = useToast()

  // Fetch reviewers from API
  const { data, error, isLoading, mutate } = useSWR<{
    reviewers: Reviewer[]
    stats: ReviewerStats
  }>(`/api/editorial/reviewers${search ? `?search=${encodeURIComponent(search)}` : ""}`, fetcher, {
    refreshInterval: 30000,
  })

  const reviewers = data?.reviewers || []
  const stats = data?.stats || { total: 0, available: 0, busy: 0, unavailable: 0 }

  const handleInvite = async () => {
    setIsInviting(true)
    try {
      const response = await fetch("/api/editorial/reviewers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, message: inviteMessage }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to invite reviewer")
      }

      toast({
        title: "Invitation Sent",
        description: `Reviewer invitation sent to ${inviteEmail}`,
      })
      setInviteDialog(false)
      setInviteEmail("")
      setInviteMessage("")
      mutate() // Refresh the reviewers list
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to invite reviewer",
        variant: "destructive",
      })
    } finally {
      setIsInviting(false)
    }
  }

  const getStatusBadge = (status: Reviewer["status"]) => {
    switch (status) {
      case "available":
        return <Badge className="bg-green-100 text-green-700">Available</Badge>
      case "busy":
        return <Badge className="bg-amber-100 text-amber-700">Busy</Badge>
      case "unavailable":
        return <Badge className="bg-gray-100 text-gray-700">Unavailable</Badge>
    }
  }

  const mockReviewers = [
    // Example mock data
    {
      id: "1",
      name: "John Doe",
      email: "john.doe@example.com",
      expertise: ["AI", "Machine Learning"],
      activeAssignments: 2,
      maxAssignments: 5,
      completedReviews: 10,
      avgRating: 4.5,
      status: "available",
      lastActive: "2023-10-01",
    },
    // Add more mock reviewers as needed
  ]

  const filteredReviewers = reviewers.filter((reviewer) =>
    reviewer.name.toLowerCase().includes(search.toLowerCase()) ||
    reviewer.email.toLowerCase().includes(search.toLowerCase()) ||
    reviewer.expertise.some((exp) => exp.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reviewer Management</h1>
          <p className="text-muted-foreground">Manage and invite reviewers for paper submissions</p>
        </div>
        <Dialog open={inviteDialog} onOpenChange={setInviteDialog}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Invite Reviewer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite New Reviewer</DialogTitle>
              <DialogDescription>Send an invitation to join as a reviewer for the conference.</DialogDescription>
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
              <Button variant="outline" onClick={() => setInviteDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleInvite} disabled={!inviteEmail}>
                <Mail className="h-4 w-4 mr-2" />
                Send Invitation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Reviewers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.total}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Available</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.available}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Busy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.busy}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Unavailable</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">
              {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.unavailable}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <Input
              placeholder="Search by name, email, or expertise..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-md"
            />
            <Button variant="secondary">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reviewers Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-600">
              Failed to load reviewers. Please try again.
            </div>
          ) : reviewers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No reviewers found. Invite reviewers to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reviewer</TableHead>
                  <TableHead>Expertise</TableHead>
                  <TableHead>Assignments</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReviewers.map((reviewer) => (
                  <TableRow key={reviewer.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{reviewer.name}</p>
                        <p className="text-xs text-muted-foreground">{reviewer.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {reviewer.expertise.slice(0, 2).map((exp, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {exp}
                          </Badge>
                        ))}
                        {reviewer.expertise.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{reviewer.expertise.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="font-medium">{reviewer.activeAssignments}</span>
                        <span className="text-muted-foreground">/ {reviewer.maxAssignments}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3 text-green-600" />
                        {reviewer.completedReviews}
                      </div>
                    </TableCell>
                    <TableCell>
                      {reviewer.avgRating ? (
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                          {reviewer.avgRating.toFixed(1)}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">N/A</span>
                      )}
                    </TableCell>
                    <TableCell>{getStatusBadge(reviewer.status)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{reviewer.lastActive}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

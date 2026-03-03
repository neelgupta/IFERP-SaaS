"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Icons } from "@/components/icons"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function InvitationsPage() {
  const [emails, setEmails] = useState("")

  const sentInvitations = [
    {
      id: "1",
      name: "Dr. Sarah Johnson",
      email: "sarah.j@example.com",
      type: "Faculty",
      status: "Accepted",
      sentDate: "Jan 15, 2025",
    },
    {
      id: "2",
      name: "Prof. Michael Chen",
      email: "m.chen@example.com",
      type: "Faculty",
      status: "Pending",
      sentDate: "Jan 14, 2025",
    },
    {
      id: "3",
      name: "John Doe",
      email: "john.doe@example.com",
      type: "Student",
      status: "Accepted",
      sentDate: "Jan 12, 2025",
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Invitations</h1>
        <p className="text-muted-foreground mt-1">Invite faculty and students to join your campus partnership</p>
      </div>

      <Tabs defaultValue="send" className="space-y-6">
        <TabsList>
          <TabsTrigger value="send">Send Invitations</TabsTrigger>
          <TabsTrigger value="history">Invitation History</TabsTrigger>
        </TabsList>

        <TabsContent value="send" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Send New Invitations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invitation-type">Invitation Type</Label>
                <Select defaultValue="faculty">
                  <SelectTrigger id="invitation-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="faculty">Faculty Member</SelectItem>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="membership">Prime Membership</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="emails">Email Addresses</Label>
                <textarea
                  id="emails"
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter email addresses (one per line or comma-separated)&#10;example@university.edu&#10;another@university.edu"
                  value={emails}
                  onChange={(e) => setEmails(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  You can enter multiple email addresses separated by commas or new lines
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Personal Message (Optional)</Label>
                <textarea
                  id="message"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Add a personal message to your invitation..."
                />
              </div>

              <Button className="w-full">
                <Icons.send className="mr-2 h-4 w-4" />
                Send Invitations
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Icons.bell className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900">Invitation Guidelines</h4>
                  <ul className="text-sm text-blue-800 mt-2 space-y-1 list-disc list-inside">
                    <li>Faculty invitations provide access to development programs and resources</li>
                    <li>Student invitations enable paper submission and conference participation</li>
                    <li>Prime membership invitations count towards your benefit allocation</li>
                    <li>Invitees will receive an email with instructions to accept</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Sent Invitations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sentInvitations.map((invitation) => (
                  <div
                    key={invitation.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent"
                  >
                    <div className="flex items-start gap-3 flex-1">
                      <div className="rounded-lg bg-primary/10 p-2">
                        <Icons.mail className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{invitation.name}</p>
                        <p className="text-sm text-muted-foreground">{invitation.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {invitation.type}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{invitation.sentDate}</span>
                        </div>
                      </div>
                    </div>
                    <Badge variant={invitation.status === "Accepted" ? "default" : "secondary"}>
                      {invitation.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

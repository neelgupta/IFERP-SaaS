"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function SettingsPage() {
  const { toast } = useToast()
  const [autoApprove, setAutoApprove] = useState(false)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [requireDocuments, setRequireDocuments] = useState(true)

  const handleSaveGeneral = () => {
    toast({ title: "Settings Saved", description: "General settings have been updated successfully." })
  }

  const handleSaveEmail = () => {
    toast({ title: "Email Template Saved", description: "Email template has been updated successfully." })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure Campus Partner Program settings</p>
      </div>

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="email">Email Templates</TabsTrigger>
          <TabsTrigger value="benefits">Benefits</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Program Information</CardTitle>
              <CardDescription>Basic information about your campus partner program</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="program-name">Program Name</Label>
                <Input id="program-name" defaultValue="Campus Partner Program" />
              </div>
              <div>
                <Label htmlFor="program-description">Description</Label>
                <Textarea
                  id="program-description"
                  defaultValue="Connect academic institutions with industry-leading conference management platform"
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="contact-email">Contact Email</Label>
                <Input id="contact-email" type="email" defaultValue="partners@iferp.com" />
              </div>
              <Button onClick={handleSaveGeneral}>Save General Settings</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Configure notification preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <div className="text-sm text-muted-foreground">Receive email updates about new applications</div>
                </div>
                <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
              </div>
              <Button onClick={handleSaveGeneral}>Save Notification Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="applications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Application Settings</CardTitle>
              <CardDescription>Configure how applications are processed</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-Approve Applications</Label>
                  <div className="text-sm text-muted-foreground">
                    Automatically approve applications from verified institutions
                  </div>
                </div>
                <Switch checked={autoApprove} onCheckedChange={setAutoApprove} />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Require Documents</Label>
                  <div className="text-sm text-muted-foreground">Require applicants to submit supporting documents</div>
                </div>
                <Switch checked={requireDocuments} onCheckedChange={setRequireDocuments} />
              </div>
              <div>
                <Label htmlFor="application-validity">Application Validity (days)</Label>
                <Input id="application-validity" type="number" defaultValue="30" />
              </div>
              <Button onClick={handleSaveGeneral}>Save Application Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Faculty Invitation Email</CardTitle>
              <CardDescription>Customize the email sent to faculty members</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="faculty-subject">Email Subject</Label>
                <Input id="faculty-subject" defaultValue="Welcome to Campus Partner Program" />
              </div>
              <div>
                <Label htmlFor="faculty-body">Email Body</Label>
                <Textarea
                  id="faculty-body"
                  defaultValue="Dear {{name}},\n\nYou have been invited to join the Campus Partner Program..."
                  rows={6}
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Available variables: name, email, institution, invitation_link
                </p>
              </div>
              <Button onClick={handleSaveEmail}>Save Faculty Template</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Student Invitation Email</CardTitle>
              <CardDescription>Customize the email sent to students</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="student-subject">Email Subject</Label>
                <Input id="student-subject" defaultValue="Welcome to Campus Partner Program" />
              </div>
              <div>
                <Label htmlFor="student-body">Email Body</Label>
                <Textarea
                  id="student-body"
                  defaultValue="Dear {{name}},\n\nYou have been invited to join the Campus Partner Program..."
                  rows={6}
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Available variables: name, email, institution, invitation_link
                </p>
              </div>
              <Button onClick={handleSaveEmail}>Save Student Template</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="benefits" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Benefit Allocations</CardTitle>
              <CardDescription>Configure benefit allocations by plan tier</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="benefit-plan">Plan Tier</Label>
                <Select defaultValue="SPARK">
                  <SelectTrigger id="benefit-plan">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SPARK">Spark</SelectItem>
                    <SelectItem value="RISE">Rise</SelectItem>
                    <SelectItem value="EXCEL">Excel</SelectItem>
                    <SelectItem value="GLOBAL">Global</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="prime-memberships">Prime Memberships</Label>
                  <Input id="prime-memberships" type="number" defaultValue="5" />
                </div>
                <div>
                  <Label htmlFor="academic-events">Academic Events</Label>
                  <Input id="academic-events" type="number" defaultValue="1" />
                </div>
                <div>
                  <Label htmlFor="ifdp-seats">IFDP Seats</Label>
                  <Input id="ifdp-seats" type="number" defaultValue="10" />
                </div>
                <div>
                  <Label htmlFor="plagiarism-checks">Plagiarism Checks</Label>
                  <Input id="plagiarism-checks" type="number" defaultValue="5" />
                </div>
              </div>
              <Button onClick={handleSaveGeneral}>Save Benefit Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

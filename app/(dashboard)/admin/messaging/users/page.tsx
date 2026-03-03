"use client"

import { useState, useEffect } from "react"
import { Plus, Search, Mail, Trash2, Edit2, Loader2, Power } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

interface SalesUser {
  id: string
  firstName: string | null
  lastName: string | null
  email: string
  role: string
  isActive: boolean
  hasMessagingAccess: boolean
  hasNewsletterAccess: boolean
  hasWhatsAppAccess: boolean
  hasBroadcastAccess: boolean
  invitationAcceptedAt: string | null
  lastLoginAt: string | null
  invitedAt: string | null
}

export default function MessagingUsersPage() {
  const [users, setUsers] = useState<SalesUser[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<SalesUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingForm, setIsSavingForm] = useState(false)

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "SALES_EXECUTIVE",
    hasMessagingAccess: true,
    hasNewsletterAccess: false,
    hasWhatsAppAccess: false,
    hasBroadcastAccess: false,
  })

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      console.log("[v0] Fetching sales team users")
      setIsLoading(true)
      const response = await fetch("/api/admin/users")
      if (!response.ok) throw new Error("Failed to fetch users")
      const data = await response.json()
      setUsers(data.users || [])
    } catch (error) {
      console.error("[v0] Error fetching users:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredUsers = users.filter(
    (user) =>
      (user.firstName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.lastName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to remove this user?")) return

    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "DELETE",
      })
      if (!response.ok) throw new Error("Failed to delete user")
      setUsers((prev) => prev.filter((u) => u.id !== id))
    } catch (error) {
      console.error("[v0] Error deleting user:", error)
    }
  }

  const toggleStatus = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/users/${id}/toggle-status`, {
        method: "POST",
      })
      if (!response.ok) throw new Error("Failed to toggle status")
      const data = await response.json()
      setUsers((prev) => prev.map((u) => (u.id === id ? data.user : u)))
    } catch (error) {
      console.error("[v0] Error toggling status:", error)
    }
  }

  const handleSendEmail = async (user: SalesUser) => {
    try {
      setIsSavingForm(true)
      const response = await fetch(`/api/admin/users/${user.id}/resend-invite`, {
        method: "POST",
      })
      if (!response.ok) throw new Error("Failed to send email")
      console.log("[v0] Onboarding email sent to", user.email)
    } catch (error) {
      console.error("[v0] Error sending email:", error)
    } finally {
      setIsSavingForm(false)
    }
  }

  const handleEditOpen = (user: SalesUser) => {
    setEditingUser(user)
    setFormData({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email,
      role: "SALES_EXECUTIVE",
      hasMessagingAccess: user.hasMessagingAccess,
      hasNewsletterAccess: user.hasNewsletterAccess,
      hasWhatsAppAccess: user.hasWhatsAppAccess,
      hasBroadcastAccess: user.hasBroadcastAccess,
    })
    setIsEditDialogOpen(true)
  }

  const handleEditSave = async () => {
    if (!formData.firstName || !formData.lastName || !formData.email) {
      alert("Please fill in all required fields")
      return
    }

    if (!formData.hasMessagingAccess && !formData.hasNewsletterAccess && !formData.hasWhatsAppAccess && !formData.hasBroadcastAccess) {
      alert("Please select at least one feature access")
      return
    }

    if (!editingUser) return

    try {
      setIsSavingForm(true)
      const response = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          hasMessagingAccess: formData.hasMessagingAccess,
          hasNewsletterAccess: formData.hasNewsletterAccess,
          hasWhatsAppAccess: formData.hasWhatsAppAccess,
          hasBroadcastAccess: formData.hasBroadcastAccess,
        }),
      })
      if (!response.ok) throw new Error("Failed to update user")
      const data = await response.json()
      setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? data.user : u)))
      setIsEditDialogOpen(false)
      setEditingUser(null)
    } catch (error) {
      console.error("[v0] Error updating user:", error)
    } finally {
      setIsSavingForm(false)
    }
  }

  const handleAddMember = async () => {
    if (!formData.firstName || !formData.lastName || !formData.email) {
      alert("Please fill in all required fields")
      return
    }

    if (!formData.hasMessagingAccess && !formData.hasNewsletterAccess && !formData.hasWhatsAppAccess && !formData.hasBroadcastAccess) {
      alert("Please select at least one feature access")
      return
    }

    try {
      setIsSavingForm(true)
      console.log("[v0] Inviting sales team member:", formData)

      const response = await fetch("/api/admin/sales-team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to invite user")
      }

      const data = await response.json()
      setUsers((prev) => [data.user, ...prev])

      alert(
        `Invitation sent! ${formData.firstName} will receive an email with a verification code at ${formData.email}.`,
      )

      // Reset form and close dialog
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        role: "SALES_EXECUTIVE",
        hasMessagingAccess: true,
        hasNewsletterAccess: false,
        hasWhatsAppAccess: false,
        hasBroadcastAccess: false,
      })
      setIsAddDialogOpen(false)
    } catch (error) {
      console.error("[v0] Error adding member:", error)
      alert(error instanceof Error ? error.message : "Failed to add member")
    } finally {
      setIsSavingForm(false)
    }
  }

  const getLastActiveText = (lastLoginAt: string | null, invitedAt: string | null) => {
    if (lastLoginAt) {
      const date = new Date(lastLoginAt)
      return date.toLocaleDateString()
    }
    return "Never"
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales Team</h1>
          <p className="text-muted-foreground">Manage sales team members and their permissions</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add Sales Team Member</DialogTitle>
              <DialogDescription>
                Add a new member to the sales team and assign feature access. An onboarding email will be sent
                automatically.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john@iferp.org"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SALES_EXECUTIVE">Sales Executive</SelectItem>
                    <SelectItem value="SALES_MANAGER">Sales Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3 border-t pt-4">
                <Label className="text-base font-semibold">Feature Access</Label>
                <p className="text-sm text-muted-foreground">Select which features this member can access:</p>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="messaging"
                    checked={formData.hasMessagingAccess}
                    onCheckedChange={(checked) => setFormData({ ...formData, hasMessagingAccess: checked as boolean })}
                  />
                  <Label htmlFor="messaging" className="font-normal cursor-pointer">
                    <span className="font-medium">Messaging App</span>
                    <span className="text-muted-foreground ml-2">- Send and manage messages</span>
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="newsletter"
                    checked={formData.hasNewsletterAccess}
                    onCheckedChange={(checked) => setFormData({ ...formData, hasNewsletterAccess: checked as boolean })}
                  />
                  <Label htmlFor="newsletter" className="font-normal cursor-pointer">
                    <span className="font-medium">Newsletter</span>
                    <span className="text-muted-foreground ml-2">- Create and send email campaigns</span>
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="whatsapp"
                    checked={formData.hasWhatsAppAccess}
                    onCheckedChange={(checked) => setFormData({ ...formData, hasWhatsAppAccess: checked as boolean })}
                  />
                  <Label htmlFor="whatsapp" className="font-normal cursor-pointer">
                    <span className="font-medium">WhatsApp</span>
                    <span className="text-muted-foreground ml-2">- Send 1:1 WhatsApp messages</span>
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="broadcast"
                    checked={formData.hasBroadcastAccess}
                    onCheckedChange={(checked) => setFormData({ ...formData, hasBroadcastAccess: checked as boolean })}
                  />
                  <Label htmlFor="broadcast" className="font-normal cursor-pointer">
                    <span className="font-medium">WhatsApp Broadcast</span>
                    <span className="text-muted-foreground ml-2">- Create and send bulk broadcasts</span>
                  </Label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} disabled={isSavingForm}>
                Cancel
              </Button>
              <Button onClick={handleAddMember} disabled={isSavingForm}>
                {isSavingForm ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Member"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Users Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredUsers.length === 0 ? (
          <Card className="md:col-span-2">
            <CardContent className="pt-6 text-center text-muted-foreground">
              No sales team members yet. Add one to get started.
            </CardContent>
          </Card>
        ) : (
          filteredUsers.map((user) => (
            <Card key={user.id} className="relative">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {((user.firstName?.[0] || "") + (user.lastName?.[0] || "")).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-base">
                        {user.firstName} {user.lastName}
                      </CardTitle>
                      <CardDescription>{user.email}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Edit Member"
                      onClick={() => {
                        console.log("[v0] Edit clicked for:", user.id)
                        handleEditOpen(user)
                      }}
                    >
                      <Edit2 className="h-4 w-4" />
                      <span className="sr-only">Edit</span>
                    </Button>

                    {!user.invitationAcceptedAt && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Resend Invite"
                        onClick={() => {
                          console.log("[v0] Resend invite clicked for:", user.id)
                          handleSendEmail(user)
                        }}
                        disabled={isSavingForm}
                      >
                        <Mail className="h-4 w-4" />
                        <span className="sr-only">Resend Invite</span>
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-8 w-8 ${user.isActive ? "text-amber-600 hover:text-amber-700" : "text-green-600 hover:text-green-700"}`}
                      title={user.isActive ? "Deactivate" : "Activate"}
                      onClick={() => {
                        console.log("[v0] Toggle status clicked for:", user.id)
                        toggleStatus(user.id)
                      }}
                    >
                      <Power className="h-4 w-4" />
                      <span className="sr-only">{user.isActive ? "Deactivate" : "Activate"}</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      title="Remove Member"
                      onClick={() => {
                        console.log("[v0] Delete clicked for:", user.id)
                        handleDelete(user.id)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Remove</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={user.isActive ? "outline" : "secondary"}
                        className={user.isActive ? "text-green-600 border-green-600" : ""}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                      {!user.invitationAcceptedAt && <Badge variant="secondary">Pending</Badge>}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {user.hasMessagingAccess && (
                        <Badge variant="outline" className="text-xs">
                          Messaging
                        </Badge>
                      )}
                      {user.hasNewsletterAccess && (
                        <Badge variant="outline" className="text-xs">
                          Newsletter
                        </Badge>
                      )}
                      {user.hasWhatsAppAccess && (
                        <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                          WhatsApp
                        </Badge>
                      )}
                      {user.hasBroadcastAccess && (
                        <Badge variant="outline" className="text-xs text-blue-600 border-blue-600">
                          Broadcast
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">
                      Last active: {getLastActiveText(user.lastLoginAt, user.invitedAt)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Sales Team Member</DialogTitle>
            <DialogDescription>Update member details and feature access permissions.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-firstName">First Name</Label>
              <Input
                id="edit-firstName"
                placeholder="John"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-lastName">Last Name</Label>
              <Input
                id="edit-lastName"
                placeholder="Doe"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email (Read-only)</Label>
              <Input id="edit-email" type="email" value={formData.email} disabled />
            </div>

            <div className="space-y-3 border-t pt-4">
              <Label className="text-base font-semibold">Feature Access</Label>
              <p className="text-sm text-muted-foreground">Select which features this member can access:</p>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-messaging"
                  checked={formData.hasMessagingAccess}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasMessagingAccess: checked as boolean })}
                />
                <Label htmlFor="edit-messaging" className="font-normal cursor-pointer">
                  <span className="font-medium">Messaging App</span>
                  <span className="text-muted-foreground ml-2">- Send and manage messages</span>
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-newsletter"
                  checked={formData.hasNewsletterAccess}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasNewsletterAccess: checked as boolean })}
                />
                <Label htmlFor="edit-newsletter" className="font-normal cursor-pointer">
                  <span className="font-medium">Newsletter</span>
                  <span className="text-muted-foreground ml-2">- Create and send email campaigns</span>
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-whatsapp"
                  checked={formData.hasWhatsAppAccess}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasWhatsAppAccess: checked as boolean })}
                />
                <Label htmlFor="edit-whatsapp" className="font-normal cursor-pointer">
                  <span className="font-medium">WhatsApp</span>
                  <span className="text-muted-foreground ml-2">- Send 1:1 WhatsApp messages</span>
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="edit-broadcast"
                  checked={formData.hasBroadcastAccess}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasBroadcastAccess: checked as boolean })}
                />
                <Label htmlFor="edit-broadcast" className="font-normal cursor-pointer">
                  <span className="font-medium">WhatsApp Broadcast</span>
                  <span className="text-muted-foreground ml-2">- Create and send bulk broadcasts</span>
                </Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isSavingForm}>
              Cancel
            </Button>
            <Button onClick={handleEditSave} disabled={isSavingForm}>
              {isSavingForm ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

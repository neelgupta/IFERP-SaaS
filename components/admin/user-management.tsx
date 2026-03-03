"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { UserPlus, MoreHorizontal, Shield, Mail, Ban, CheckCircle, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { getRoleDisplayLabel } from "@/lib/role-utils"

interface User {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  role: string // single role from API
  isActive: boolean
  hasMessagingAccess: boolean
  hasNewsletterAccess: boolean
  invitationAcceptedAt: string | null
  lastLoginAt: string | null
  invitedAt: string | null
  createdAt: string
}

export function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [createDialog, setCreateDialog] = useState(false)
  const [roleDialog, setRoleDialog] = useState<{ open: boolean; user: User | null }>({ open: false, user: null })
  const [newUserFirstName, setNewUserFirstName] = useState("")
  const [newUserLastName, setNewUserLastName] = useState("")
  const [newUserEmail, setNewUserEmail] = useState("")
  const [newUserRole, setNewUserRole] = useState("AUTHOR")
  const { toast } = useToast()

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/admin/users")
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users || [])
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch users",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to fetch users:", error)
      toast({
        title: "Error",
        description: "Failed to fetch users",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatus = (user: User): "active" | "suspended" | "pending" | "invited" => {
    if (user.isActive) {
      return user.invitationAcceptedAt ? "active" : "pending"
    }
    // isActive = false
    return user.invitationAcceptedAt ? "suspended" : "invited"
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      `${user.firstName || ""} ${user.lastName || ""}`.toLowerCase().includes(search.toLowerCase())
    const matchesRole = roleFilter === "all" || user.role === roleFilter
    const matchesStatus = statusFilter === "all" || getStatus(user) === statusFilter
    return matchesSearch && matchesRole && matchesStatus
  })

  const handleCreateUser = async () => {
    try {
      const response = await fetch("/api/admin/users/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newUserEmail,
          role: newUserRole,
          firstName: newUserFirstName,
          lastName: newUserLastName,
        }),
      })
      if (response.ok) {
        toast({
          title: "User Created",
          description: `Invitation sent to ${newUserEmail}`,
        })
        setCreateDialog(false)
        setNewUserFirstName("")
        setNewUserLastName("")
        setNewUserEmail("")
        setNewUserRole("AUTHOR")
        fetchUsers()
      } else {
        toast({
          title: "Error",
          description: "Failed to create user",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to create user",
        variant: "destructive",
      })
    }
  }

  const handleSetRole = async (user: User, role: string) => {
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      })
      if (response.ok) {
        toast({
          title: "Role Updated",
          description: `Role changed to ${role} for ${user.firstName} ${user.lastName}`,
        })
        fetchUsers()
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to update role",
        variant: "destructive",
      })
    }
  }

  const handleSuspend = async (user: User) => {
    try {
      const response = await fetch(`/api/admin/users/${user.id}/toggle-status`, {
        method: "POST",
      })
      if (response.ok) {
        const status = getStatus(user)
        toast({
          title: status === "suspended" || status === "invited" ? "User Activated" : "User Suspended",
          description: `${user.firstName} ${user.lastName} has been ${status === "suspended" || status === "invited" ? "activated" : "suspended"}`,
        })
        fetchUsers()
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to update user status",
        variant: "destructive",
      })
    }
  }

  const handleResendVerification = async (user: User) => {
    try {
      const response = await fetch(`/api/admin/users/${user.id}/resend-invite`, {
        method: "POST",
      })
      if (response.ok) {
        toast({
          title: "Invitation Sent",
          description: `Invitation email sent to ${user.email}`,
        })
      } else {
        // Handle API error response
        const errorData = await response.json().catch(() => ({}))
        toast({
          title: "Error",
          description: errorData.error || "Failed to send invitation email",
          variant: "destructive",
        })
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to send invitation email",
        variant: "destructive",
      })
    }
  }

  const getRoleBadge = (role: string) => {
    const upperRole = role?.toUpperCase()
    switch (upperRole) {
      case "ADMIN":
        return <Badge className="bg-purple-100 text-purple-700">Admin</Badge>
      case "REVIEWER":
        return <Badge className="bg-blue-100 text-blue-700">Reviewer</Badge>
      case "EDITORIAL":
        return <Badge className="bg-orange-100 text-orange-700">Editorial</Badge>
      case "SALES_TEAM":
        return <Badge className="bg-green-100 text-green-700">Sales</Badge>
      case "EVENT_OPS":
      case "EVENT_MANAGER":
        return <Badge className="bg-pink-100 text-pink-700">Event Ops</Badge>
      case "AUTHOR":
        return <Badge variant="secondary">Author</Badge>
      default:
        return <Badge variant="secondary">{getRoleDisplayLabel(role)}</Badge>
    }
  }

  const getStatusBadge = (status: "active" | "suspended" | "pending" | "invited") => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-700">Active</Badge>
      case "suspended":
        return <Badge className="bg-red-100 text-red-700">Suspended</Badge>
      case "pending":
        return <Badge className="bg-amber-100 text-amber-700">Pending</Badge>
      case "invited":
        return <Badge className="bg-yellow-100 text-yellow-700">Invited</Badge>
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Manage users, roles, and permissions</p>
        </div>
        <Dialog open={createDialog} onOpenChange={setCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Create User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
              <DialogDescription>Send an invitation to create a new user account.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>First Name</Label>
                  <Input
                    type="text"
                    placeholder="John"
                    value={newUserFirstName}
                    onChange={(e) => setNewUserFirstName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input
                    type="text"
                    placeholder="Doe"
                    value={newUserLastName}
                    onChange={(e) => setNewUserLastName(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Email Address</Label>
                <Input
                  type="email"
                  placeholder="user@example.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                />
              </div>
              <div>
                <Label>Initial Role</Label>
                <Select value={newUserRole} onValueChange={setNewUserRole}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AUTHOR">Author</SelectItem>
                    <SelectItem value="REVIEWER">Reviewer</SelectItem>
                    <SelectItem value="EDITORIAL">Editorial</SelectItem>
                    <SelectItem value="EVENT_OPS">Event Ops</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                    <SelectItem value="SALES_TEAM">Sales</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateUser} disabled={!newUserEmail}>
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
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {users.filter((u) => getStatus(u) === "active").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Reviewers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.filter((u) => u.role === "REVIEWER").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Admins</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{users.filter((u) => u.role === "ADMIN").length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="flex-1">
              <Input
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="REVIEWER">Reviewer</SelectItem>
                <SelectItem value="EDITORIAL">Editorial</SelectItem>
                <SelectItem value="AUTHOR">Author</SelectItem>
                <SelectItem value="SALES_TEAM">Sales</SelectItem>
                <SelectItem value="EVENT_MANAGER">Event Ops</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="invited">Invited</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                    onCheckedChange={(checked) => {
                      setSelectedUsers(checked ? filteredUsers.map((u) => u.id) : [])
                    }}
                  />
                </TableHead>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedUsers.includes(user.id)}
                        onCheckedChange={(checked) => {
                          setSelectedUsers(
                            checked ? [...selectedUsers, user.id] : selectedUsers.filter((id) => id !== user.id),
                          )
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {user.firstName || ""} {user.lastName || ""}
                        </p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell>{getStatusBadge(getStatus(user))}</TableCell>
                    <TableCell>
                      {user.invitationAcceptedAt ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <span className="text-xs text-muted-foreground">No</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : "Never"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={8}>
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              console.log("[v0] Change Role clicked for user:", user.email)
                              setRoleDialog({ open: true, user })
                            }}
                          >
                            <Shield className="h-4 w-4 mr-2" />
                            Change Role
                          </DropdownMenuItem>
                          {!user.invitationAcceptedAt && (
                            <DropdownMenuItem
                              onClick={() => {
                                console.log("[v0] Resend Invitation clicked for user:", user.email)
                                handleResendVerification(user)
                              }}
                            >
                              <Mail className="h-4 w-4 mr-2" />
                              Resend Invitation
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              console.log("[v0] Activate/Suspend clicked for user:", user.email)
                              handleSuspend(user)
                            }}
                            className={
                              getStatus(user) === "suspended" || getStatus(user) === "invited"
                                ? "text-green-600"
                                : "text-red-600"
                            }
                          >
                            <Ban className="h-4 w-4 mr-2" />
                            {getStatus(user) === "suspended" || getStatus(user) === "invited"
                              ? "Activate User"
                              : "Suspend User"}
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

      {/* Role Management Dialog - Updated to set single role */}
      <Dialog open={roleDialog.open} onOpenChange={(open) => setRoleDialog({ ...roleDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Role</DialogTitle>
            <DialogDescription>
              {roleDialog.user?.firstName} {roleDialog.user?.lastName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {["AUTHOR", "REVIEWER", "EDITORIAL", "ADMIN", "SALES_TEAM", "EVENT_MANAGER"].map((role) => (
              <div
                key={role}
                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer hover:bg-accent ${roleDialog.user?.role === role ? "border-primary bg-accent" : ""}`}
                onClick={() => roleDialog.user && handleSetRole(roleDialog.user, role)}
              >
                <div className="flex items-center gap-3">
                  <Badge>{getRoleDisplayLabel(role)}</Badge>
                </div>
                {roleDialog.user?.role === role && <CheckCircle className="h-4 w-4 text-primary" />}
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setRoleDialog({ open: false, user: null })}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

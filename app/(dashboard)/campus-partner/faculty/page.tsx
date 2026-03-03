"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Search,
  UserPlus,
  Mail,
  CheckCircle,
  XCircle,
  Users,
  Eye,
  Award,
  Upload,
  Download,
  Clock,
  Send,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import Link from "next/link"

interface Faculty {
  id: string
  name: string
  email: string
  department: string
  isActivated: boolean
  isPrimeMember: boolean
  publicationsCount: number
  coursesCount: number
  joinedDate: string
  lastActiveDate: string | null
}

export default function FacultyPage() {
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [showInviteDialog, setShowInviteDialog] = useState(false)
  const [showBulkImportDialog, setShowBulkImportDialog] = useState(false)
  const [departmentFilter, setDepartmentFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const [faculty, setFaculty] = useState<Faculty[]>([
    {
      id: "1",
      name: "Dr. Sarah Johnson",
      email: "sarah.johnson@university.edu",
      department: "Computer Science",
      isActivated: true,
      isPrimeMember: true,
      publicationsCount: 15,
      coursesCount: 3,
      joinedDate: "2024-06-15",
      lastActiveDate: "2025-01-15",
    },
    {
      id: "2",
      name: "Dr. Michael Chen",
      email: "m.chen@institute.edu",
      department: "Engineering",
      isActivated: true,
      isPrimeMember: true,
      publicationsCount: 22,
      coursesCount: 2,
      joinedDate: "2024-05-10",
      lastActiveDate: "2025-01-14",
    },
    {
      id: "3",
      name: "Prof. Emily Rodriguez",
      email: "e.rodriguez@college.edu",
      department: "Mathematics",
      isActivated: false,
      isPrimeMember: false,
      publicationsCount: 0,
      coursesCount: 0,
      joinedDate: "2025-01-08",
      lastActiveDate: null,
    },
    {
      id: "4",
      name: "Dr. James Wilson",
      email: "j.wilson@university.edu",
      department: "Physics",
      isActivated: true,
      isPrimeMember: false,
      publicationsCount: 18,
      coursesCount: 4,
      joinedDate: "2024-07-20",
      lastActiveDate: "2025-01-10",
    },
    {
      id: "5",
      name: "Prof. Lisa Park",
      email: "l.park@institute.edu",
      department: "Computer Science",
      isActivated: true,
      isPrimeMember: true,
      publicationsCount: 28,
      coursesCount: 5,
      joinedDate: "2024-04-12",
      lastActiveDate: "2025-01-16",
    },
    {
      id: "6",
      name: "Dr. Robert Brown",
      email: "r.brown@college.edu",
      department: "Engineering",
      isActivated: true,
      isPrimeMember: false,
      publicationsCount: 12,
      coursesCount: 2,
      joinedDate: "2024-08-05",
      lastActiveDate: "2025-01-12",
    },
    {
      id: "7",
      name: "Dr. Amanda Lee",
      email: "a.lee@university.edu",
      department: "Mathematics",
      isActivated: true,
      isPrimeMember: true,
      publicationsCount: 14,
      coursesCount: 3,
      joinedDate: "2024-09-18",
      lastActiveDate: "2025-01-13",
    },
  ])

  const departments = [...new Set(faculty.map((f) => f.department))]

  const filteredFaculty = faculty.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.department.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesDepartment = departmentFilter === "all" || f.department === departmentFilter

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && f.isActivated) ||
      (statusFilter === "pending" && !f.isActivated) ||
      (statusFilter === "prime" && f.isPrimeMember)

    return matchesSearch && matchesDepartment && matchesStatus
  })

  const stats = {
    total: faculty.length,
    activated: faculty.filter((f) => f.isActivated).length,
    pending: faculty.filter((f) => !f.isActivated).length,
    primeMembers: faculty.filter((f) => f.isPrimeMember).length,
    totalPublications: faculty.reduce((sum, f) => sum + f.publicationsCount, 0),
  }

  const formatLastActive = (dateStr: string | null) => {
    if (!dateStr) return "Never"
    const date = new Date(dateStr)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays === 0) return "Today"
    if (diffDays === 1) return "Yesterday"
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return `${Math.floor(diffDays / 30)} months ago`
  }

  const handleInvite = () => {
    toast({
      title: "Invitation Sent",
      description: "Faculty member invitation email has been sent successfully.",
    })
    setShowInviteDialog(false)
  }

  const handleBulkImport = () => {
    toast({
      title: "Import Started",
      description: "Faculty data is being imported. You'll be notified when complete.",
    })
    setShowBulkImportDialog(false)
  }

  const handleResendInvite = (facultyId: string) => {
    toast({
      title: "Invitation Resent",
      description: "Invitation email has been resent to the faculty member.",
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Faculty Members</h1>
          <p className="text-muted-foreground">Manage faculty across partner institutions</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showBulkImportDialog} onOpenChange={setShowBulkImportDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2 bg-transparent">
                <Upload className="h-4 w-4" />
                Bulk Import
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Bulk Import Faculty</DialogTitle>
                <DialogDescription>Upload a CSV file with faculty data</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="csv-file">CSV File</Label>
                  <Input id="csv-file" type="file" accept=".csv" className="cursor-pointer" />
                  <p className="text-sm text-muted-foreground mt-2">
                    Required columns: Name, Email, Institution, Department
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 bg-transparent"
                    onClick={() => {
                      toast({ title: "Template Downloaded", description: "CSV template has been downloaded." })
                    }}
                  >
                    <Download className="h-4 w-4" />
                    Download Template
                  </Button>
                  <Button className="flex-1 gap-2" onClick={handleBulkImport}>
                    <Upload className="h-4 w-4" />
                    Import Faculty
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <UserPlus className="h-4 w-4" />
                Invite Faculty
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Faculty Member</DialogTitle>
                <DialogDescription>Send an invitation to a new faculty member</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="faculty-name">Full Name</Label>
                  <Input id="faculty-name" placeholder="e.g., Dr. John Smith" />
                </div>
                <div>
                  <Label htmlFor="faculty-email">Email Address</Label>
                  <Input id="faculty-email" type="email" placeholder="john.smith@university.edu" />
                </div>
                <div>
                  <Label htmlFor="faculty-department">Department</Label>
                  <Input id="faculty-department" placeholder="e.g., Computer Science" />
                </div>
                <Button className="w-full gap-2" onClick={handleInvite}>
                  <Mail className="h-4 w-4" />
                  Send Invitation
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Faculty</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Across all departments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold text-green-600">{stats.activated}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Participating in programs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-orange-600" />
              <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting activation</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Prime Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600" />
              <div className="text-2xl font-bold text-amber-600">{stats.primeMembers}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">With premium access</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Publications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-600" />
              <div className="text-2xl font-bold text-purple-600">{stats.totalPublications}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">This year</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Faculty Directory</CardTitle>
              <CardDescription>All faculty members across partner institutions</CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-48">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search faculty..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="prime">Prime Members</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead className="hidden md:table-cell">Department</TableHead>
                  <TableHead className="hidden lg:table-cell">Publications</TableHead>
                  <TableHead className="hidden lg:table-cell">Last Active</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFaculty.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <span className="truncate max-w-[120px] sm:max-w-none">{f.name}</span>
                        {f.isPrimeMember && (
                          <Badge
                            variant="outline"
                            className="text-amber-600 border-amber-600 text-xs hidden sm:inline-flex"
                          >
                            Prime
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{f.email}</TableCell>
                    <TableCell className="hidden md:table-cell">{f.department}</TableCell>
                    <TableCell className="hidden lg:table-cell">{f.publicationsCount}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className={f.lastActiveDate ? "text-muted-foreground" : "text-orange-600"}>
                        {formatLastActive(f.lastActiveDate)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {f.isActivated ? (
                        <Badge variant="default" className="gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-600">
                          <XCircle className="h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/campus-partner/faculty/${f.id}`} className="gap-1">
                            <Eye className="h-4 w-4" />
                            View
                          </Link>
                        </Button>
                        {!f.isActivated && (
                          <Button variant="ghost" size="sm" onClick={() => handleResendInvite(f.id)} className="gap-1">
                            <Mail className="h-4 w-4" />
                            Resend
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredFaculty.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No faculty members found matching your filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

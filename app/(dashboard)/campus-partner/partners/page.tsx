"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Building2, Users, GraduationCap, TrendingUp, Plus, Eye } from "lucide-react"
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

interface Partner {
  id: string
  name: string
  type: string
  city: string
  state: string
  country: string
  plan: "SPARK" | "RISE" | "EXCEL" | "GLOBAL"
  status: "ACTIVE" | "INACTIVE" | "PENDING"
  facultyCount: number
  studentCount: number
  joinedDate: string
}

export default function PartnersPage() {
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null)

  const [partners, setPartners] = useState<Partner[]>([
    {
      id: "1",
      name: "Tech University",
      type: "University",
      city: "San Francisco",
      state: "California",
      country: "USA",
      plan: "EXCEL",
      status: "ACTIVE",
      facultyCount: 45,
      studentCount: 320,
      joinedDate: "2024-06-15",
    },
    {
      id: "2",
      name: "State College",
      type: "College",
      city: "Austin",
      state: "Texas",
      country: "USA",
      plan: "RISE",
      status: "ACTIVE",
      facultyCount: 28,
      studentCount: 180,
      joinedDate: "2024-08-20",
    },
    {
      id: "3",
      name: "Research Institute",
      type: "Research Institution",
      city: "Boston",
      state: "Massachusetts",
      country: "USA",
      plan: "GLOBAL",
      status: "ACTIVE",
      facultyCount: 62,
      studentCount: 450,
      joinedDate: "2024-05-10",
    },
  ])

  const filteredPartners = partners.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.state.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const stats = {
    total: partners.length,
    active: partners.filter((p) => p.status === "ACTIVE").length,
    totalFaculty: partners.reduce((sum, p) => sum + p.facultyCount, 0),
    totalStudents: partners.reduce((sum, p) => sum + p.studentCount, 0),
  }

  const getPlanColor = (plan: Partner["plan"]) => {
    const colors = {
      SPARK: "bg-blue-100 text-blue-700 border-blue-300",
      RISE: "bg-purple-100 text-purple-700 border-purple-300",
      EXCEL: "bg-orange-100 text-orange-700 border-orange-300",
      GLOBAL: "bg-green-100 text-green-700 border-green-300",
    }
    return colors[plan]
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Partner Institutions</h1>
          <p className="text-muted-foreground">Manage your campus partner network</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Partner
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Partner Institution</DialogTitle>
              <DialogDescription>Enter the details of the new partner institution</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="partner-name">Institution Name</Label>
                <Input id="partner-name" placeholder="e.g., University of Technology" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="partner-type">Type</Label>
                  <Select>
                    <SelectTrigger id="partner-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="university">University</SelectItem>
                      <SelectItem value="college">College</SelectItem>
                      <SelectItem value="institute">Research Institute</SelectItem>
                      <SelectItem value="school">Professional School</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="partner-plan">Plan</Label>
                  <Select>
                    <SelectTrigger id="partner-plan">
                      <SelectValue placeholder="Select plan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SPARK">Spark</SelectItem>
                      <SelectItem value="RISE">Rise</SelectItem>
                      <SelectItem value="EXCEL">Excel</SelectItem>
                      <SelectItem value="GLOBAL">Global</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="partner-city">City</Label>
                  <Input id="partner-city" placeholder="e.g., San Francisco" />
                </div>
                <div>
                  <Label htmlFor="partner-state">State/Province</Label>
                  <Input id="partner-state" placeholder="e.g., California" />
                </div>
              </div>
              <div>
                <Label htmlFor="partner-country">Country</Label>
                <Input id="partner-country" placeholder="e.g., USA" />
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  toast({ title: "Partner Added", description: "New partner institution has been added successfully." })
                  setShowAddDialog(false)
                }}
              >
                Add Partner Institution
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Partners</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Partners</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Faculty</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.totalFaculty}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.totalStudents}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Partner Institutions</CardTitle>
              <CardDescription>Overview of all partner institutions</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search partners..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPartners.map((partner) => (
              <Card key={partner.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{partner.name}</CardTitle>
                      <CardDescription>{partner.type}</CardDescription>
                    </div>
                    <Badge className={getPlanColor(partner.plan)}>{partner.plan}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm text-muted-foreground">
                    {partner.city}, {partner.state}, {partner.country}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{partner.facultyCount} Faculty</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <GraduationCap className="h-4 w-4 text-muted-foreground" />
                      <span>{partner.studentCount} Students</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <Badge variant={partner.status === "ACTIVE" ? "default" : "secondary"}>{partner.status}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedPartner(partner)} className="gap-1">
                      <Eye className="h-4 w-4" />
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Partner Details Dialog */}
      <Dialog open={!!selectedPartner} onOpenChange={() => setSelectedPartner(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedPartner?.name}</DialogTitle>
            <DialogDescription>Partner institution details and statistics</DialogDescription>
          </DialogHeader>
          {selectedPartner && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-muted-foreground">Institution Type</Label>
                  <div className="font-medium">{selectedPartner.type}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Plan</Label>
                  <Badge className={getPlanColor(selectedPartner.plan)}>{selectedPartner.plan}</Badge>
                </div>
                <div>
                  <Label className="text-muted-foreground">Location</Label>
                  <div className="font-medium">
                    {selectedPartner.city}, {selectedPartner.state}
                    <br />
                    {selectedPartner.country}
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge variant={selectedPartner.status === "ACTIVE" ? "default" : "secondary"}>
                    {selectedPartner.status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-muted-foreground">Faculty Members</Label>
                  <div className="text-2xl font-bold">{selectedPartner.facultyCount}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Students</Label>
                  <div className="text-2xl font-bold">{selectedPartner.studentCount}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Joined Date</Label>
                  <div className="font-medium">{new Date(selectedPartner.joinedDate).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

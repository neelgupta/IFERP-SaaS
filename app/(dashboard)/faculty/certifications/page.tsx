"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Award, Plus, Download, Calendar } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Certification {
  id: string
  title: string
  issuer: string
  issueDate: string
  expiryDate?: string
  credentialId: string
  status: "ACTIVE" | "EXPIRED" | "PENDING"
  type: "TEACHING" | "RESEARCH" | "TECHNICAL" | "PROFESSIONAL"
}

export default function CertificationsPage() {
  const { toast } = useToast()
  const [showAddDialog, setShowAddDialog] = useState(false)

  const [certifications, setCertifications] = useState<Certification[]>([
    {
      id: "1",
      title: "Teaching Excellence Certificate",
      issuer: "National Teaching Council",
      issueDate: "2024-01-15",
      credentialId: "TEC-2024-001",
      status: "ACTIVE",
      type: "TEACHING",
    },
    {
      id: "2",
      title: "Advanced Machine Learning Specialization",
      issuer: "Coursera / Stanford University",
      issueDate: "2023-06-20",
      credentialId: "ML-SPEC-2023-456",
      status: "ACTIVE",
      type: "TECHNICAL",
    },
    {
      id: "3",
      title: "Research Methodology Certification",
      issuer: "International Research Association",
      issueDate: "2023-03-10",
      expiryDate: "2026-03-10",
      credentialId: "RMC-2023-789",
      status: "ACTIVE",
      type: "RESEARCH",
    },
    {
      id: "4",
      title: "Educational Leadership Program",
      issuer: "Higher Education Authority",
      issueDate: "2024-09-05",
      credentialId: "ELP-2024-321",
      status: "ACTIVE",
      type: "PROFESSIONAL",
    },
  ])

  const handleAddCertification = () => {
    toast({
      title: "Certification Added",
      description: "Your certification has been added to your profile.",
    })
    setShowAddDialog(false)
  }

  const handleDownload = (certId: string) => {
    toast({
      title: "Download Started",
      description: "Certificate is being downloaded.",
    })
  }

  const stats = {
    total: certifications.length,
    active: certifications.filter((c) => c.status === "ACTIVE").length,
    teaching: certifications.filter((c) => c.type === "TEACHING").length,
    technical: certifications.filter((c) => c.type === "TECHNICAL").length,
  }

  const getStatusColor = (status: Certification["status"]) => {
    const colors = {
      ACTIVE: "bg-green-100 text-green-700 border-green-300",
      EXPIRED: "bg-red-100 text-red-700 border-red-300",
      PENDING: "bg-yellow-100 text-yellow-700 border-yellow-300",
    }
    return colors[status]
  }

  const getTypeColor = (type: Certification["type"]) => {
    const colors = {
      TEACHING: "bg-blue-100 text-blue-700 border-blue-300",
      RESEARCH: "bg-purple-100 text-purple-700 border-purple-300",
      TECHNICAL: "bg-orange-100 text-orange-700 border-orange-300",
      PROFESSIONAL: "bg-green-100 text-green-700 border-green-300",
    }
    return colors[type]
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Certifications</h1>
          <p className="text-muted-foreground">Professional certifications and credentials</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Certification
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Certification</DialogTitle>
              <DialogDescription>Add a new professional certification</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="cert-title">Certification Title</Label>
                <Input id="cert-title" placeholder="e.g., Teaching Excellence Certificate" />
              </div>
              <div>
                <Label htmlFor="cert-issuer">Issuing Organization</Label>
                <Input id="cert-issuer" placeholder="e.g., National Teaching Council" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="cert-issue-date">Issue Date</Label>
                  <Input id="cert-issue-date" type="date" />
                </div>
                <div>
                  <Label htmlFor="cert-expiry-date">Expiry Date (optional)</Label>
                  <Input id="cert-expiry-date" type="date" />
                </div>
              </div>
              <div>
                <Label htmlFor="cert-id">Credential ID</Label>
                <Input id="cert-id" placeholder="e.g., TEC-2024-001" />
              </div>
              <div>
                <Label htmlFor="cert-type">Type</Label>
                <Select>
                  <SelectTrigger id="cert-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TEACHING">Teaching</SelectItem>
                    <SelectItem value="RESEARCH">Research</SelectItem>
                    <SelectItem value="TECHNICAL">Technical</SelectItem>
                    <SelectItem value="PROFESSIONAL">Professional</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleAddCertification}>
                Add Certification
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Certifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-muted-foreground" />
              <div className="text-2xl font-bold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Teaching</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.teaching}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Technical</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.technical}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {certifications.map((cert) => (
          <Card key={cert.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">{cert.title}</CardTitle>
                  <CardDescription className="mt-1">{cert.issuer}</CardDescription>
                </div>
                <div className="flex flex-col gap-2">
                  <Badge className={getStatusColor(cert.status)}>{cert.status}</Badge>
                  <Badge className={getTypeColor(cert.type)}>{cert.type}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Issued: {new Date(cert.issueDate).toLocaleDateString()}</span>
              </div>
              {cert.expiryDate && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Expires: {new Date(cert.expiryDate).toLocaleDateString()}</span>
                </div>
              )}
              <div className="text-sm">
                <span className="text-muted-foreground">Credential ID: </span>
                <span className="font-mono">{cert.credentialId}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 bg-transparent"
                onClick={() => handleDownload(cert.id)}
              >
                <Download className="h-4 w-4" />
                Download Certificate
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
